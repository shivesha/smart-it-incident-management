const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test_jwt_secret_key_for_integration_suite_123456';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.AUTH_RATE_LIMIT_MAX = '200';
process.env.RATE_LIMIT_MAX_REQUESTS = '1000';

const createApp = require('../app');
const User = require('../models/User');

const MONGO_URI = process.env.TEST_MONGO_URI || process.env.MONGO_URI;

const apiRequest = async (baseUrl, method, urlPath, { body, token, isFormData = false } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !isFormData) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

const run = async () => {
  if (!MONGO_URI) {
    console.error(
      'Please set TEST_MONGO_URI (or MONGO_URI) to a running MongoDB instance to run integration tests.'
    );
    process.exit(1);
  }

  let passed = 0;
  const test = async (name, fn) => {
    try {
      await fn();
      passed += 1;
      console.log(`  PASS  ${name}`);
    } catch (err) {
      console.error(`  FAIL  ${name}`);
      console.error('       ', err.message);
      throw err;
    }
  };

  console.log('\nConnecting to MongoDB for full integration tests...');
  await mongoose.connect(MONGO_URI);
  await mongoose.connection.dropDatabase();

  const { app } = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  let adminToken;
  let adminUser;
  let empToken;
  let emp2Token;
  let engToken;
  let engUser;
  let eng2User;
  let createdIncidentId;
  let createdIncidentCode;
  let adminNotifId;

  try {
    await test('Seed initial admin account', async () => {
      adminUser = await User.create({
        name: 'System Admin',
        email: 'admin@test.local',
        password: 'Password@123',
        role: 'admin',
        department: 'IT Ops',
      });
      assert.strictEqual(adminUser.role, 'admin');
    });

    await test('GET /api/health reports connected database', async () => {
      const res = await apiRequest(baseUrl, 'GET', '/health');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.database, 'connected');
    });

    await test('Public registration enforces employee role and hashes password', async () => {
      const res = await apiRequest(baseUrl, 'POST', '/auth/register', {
        body: {
          name: 'Alice Employee',
          email: 'alice@test.local',
          password: 'Password@123',
          role: 'admin',
        },
      });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.data.data.user.role, 'employee');
      assert.strictEqual(res.data.data.user.password, undefined);
      empToken = res.data.data.token;

      const r2 = await apiRequest(baseUrl, 'POST', '/auth/register', {
        body: {
          name: 'Bob Employee',
          email: 'bob@test.local',
          password: 'Password@123',
        },
      });
      assert.strictEqual(r2.status, 201);
      emp2Token = r2.data.data.token;
    });

    await test('Admin login works and bad password rejected', async () => {
      const bad = await apiRequest(baseUrl, 'POST', '/auth/login', {
        body: { email: 'admin@test.local', password: 'wrong' },
      });
      assert.strictEqual(bad.status, 401);

      const ok = await apiRequest(baseUrl, 'POST', '/auth/login', {
        body: { email: 'admin@test.local', password: 'Password@123' },
      });
      assert.strictEqual(ok.status, 200);
      adminToken = ok.data.data.token;
    });

    await test('Admin provisions two engineers', async () => {
      const r1 = await apiRequest(baseUrl, 'POST', '/users', {
        token: adminToken,
        body: {
          name: 'Charlie Engineer',
          email: 'charlie@test.local',
          password: 'Password@123',
          role: 'engineer',
          department: 'IT Support',
        },
      });
      assert.strictEqual(r1.status, 201);
      engUser = r1.data.data.user;

      const r2 = await apiRequest(baseUrl, 'POST', '/users', {
        token: adminToken,
        body: {
          name: 'Dana Engineer',
          email: 'dana@test.local',
          password: 'Password@123',
          role: 'engineer',
          department: 'Network Ops',
        },
      });
      assert.strictEqual(r2.status, 201);
      eng2User = r2.data.data.user;

      const loginEng = await apiRequest(baseUrl, 'POST', '/auth/login', {
        body: { email: 'charlie@test.local', password: 'Password@123' },
      });
      engToken = loginEng.data.data.token;
    });

    await test('Employee creates incident with attachment & triggers admin notification', async () => {
      const form = new FormData();
      form.append('title', 'Cannot connect to corporate VPN from home');
      form.append(
        'description',
        'VPN client returns authentication timeout after entering MFA code on Windows 11.'
      );
      form.append('category', 'Network Problems');
      form.append('priority', 'High');
      form.append(
        'attachments',
        new Blob(['VPN error log line 1'], { type: 'text/plain' }),
        'vpn-error.log'
      );

      const res = await apiRequest(baseUrl, 'POST', '/incidents', {
        token: empToken,
        body: form,
        isFormData: true,
      });
      assert.strictEqual(res.status, 201);
      createdIncidentId = res.data.data.incident._id;
      createdIncidentCode = res.data.data.incident.incidentId;

      const notifs = await apiRequest(baseUrl, 'GET', '/notifications', { token: adminToken });
      assert.ok(notifs.data.data.unreadCount >= 1);
      adminNotifId = notifs.data.data.notifications[0]._id;

      const mark = await apiRequest(baseUrl, 'PATCH', `/notifications/${adminNotifId}/read`, {
        token: adminToken,
      });
      assert.strictEqual(mark.data.data.notification.isRead, true);
    });

    await test('Full RBAC isolation & lifecycle workflow Open -> Assigned -> In Progress -> Resolved -> Reopened -> Resolved -> Closed', async () => {
      assert.strictEqual(
        (await apiRequest(baseUrl, 'GET', `/incidents/${createdIncidentId}`, { token: emp2Token }))
          .status,
        403
      );

      const assign = await apiRequest(baseUrl, 'PATCH', `/incidents/${createdIncidentId}/assign`, {
        token: adminToken,
        body: { engineerId: engUser._id },
      });
      assert.strictEqual(assign.data.data.incident.status, 'Assigned');

      await apiRequest(baseUrl, 'POST', `/incidents/${createdIncidentId}/comments`, {
        token: engToken,
        body: { text: 'Public update', isInternal: false },
      });
      await apiRequest(baseUrl, 'POST', `/incidents/${createdIncidentId}/comments`, {
        token: engToken,
        body: { text: 'Internal note', isInternal: true },
      });
      const empComments = await apiRequest(
        baseUrl,
        'GET',
        `/incidents/${createdIncidentId}/comments`,
        { token: empToken }
      );
      assert.strictEqual(empComments.data.data.comments.length, 1);

      const ip = await apiRequest(baseUrl, 'PATCH', `/incidents/${createdIncidentId}/status`, {
        token: engToken,
        body: { status: 'In Progress' },
      });
      assert.strictEqual(ip.data.data.incident.status, 'In Progress');

      const resolved = await apiRequest(baseUrl, 'PATCH', `/incidents/${createdIncidentId}/status`, {
        token: engToken,
        body: { status: 'Resolved', resolutionNotes: 'Updated VPN gateway certificate.' },
      });
      assert.strictEqual(resolved.data.data.incident.status, 'Resolved');

      const reopened = await apiRequest(baseUrl, 'PATCH', `/incidents/${createdIncidentId}/status`, {
        token: empToken,
        body: { status: 'Reopened', note: 'Issue persists.' },
      });
      assert.strictEqual(reopened.data.data.incident.status, 'Reopened');

      await apiRequest(baseUrl, 'PATCH', `/incidents/${createdIncidentId}/status`, {
        token: engToken,
        body: { status: 'Resolved', resolutionNotes: 'Cleared local tunnel cache.' },
      });

      const closed = await apiRequest(baseUrl, 'PATCH', `/incidents/${createdIncidentId}/status`, {
        token: empToken,
        body: { status: 'Closed' },
      });
      assert.strictEqual(closed.data.data.incident.status, 'Closed');

      const detail = await apiRequest(baseUrl, 'GET', `/incidents/${createdIncidentCode}`, {
        token: adminToken,
      });
      assert.ok(detail.data.data.history.length >= 6);
    });

    await test('Analytics and user deactivation work correctly', async () => {
      const stats = await apiRequest(baseUrl, 'GET', '/analytics/dashboard', { token: adminToken });
      assert.strictEqual(stats.data.data.summary.totalIncidents, 1);
      assert.strictEqual(stats.data.data.summary.closedIncidents, 1);

      await apiRequest(baseUrl, 'PATCH', `/users/${eng2User._id}`, {
        token: adminToken,
        body: { isActive: false },
      });
      const blocked = await apiRequest(baseUrl, 'POST', '/auth/login', {
        body: { email: 'dana@test.local', password: 'Password@123' },
      });
      assert.strictEqual(blocked.status, 403);
    });

    console.log(`\nALL ${passed} INTEGRATION TESTS PASSED!\n`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect().catch(() => {});
  }
};

run().catch((err) => {
  console.error('\nINTEGRATION TEST SUITE FAILED:', err);
  process.exit(1);
});
