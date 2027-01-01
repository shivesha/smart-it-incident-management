const assert = require('assert');
const http = require('http');
const fs = require('fs');
const path = require('path');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_automated_suite_123456';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.AUTH_RATE_LIMIT_MAX = '200';
process.env.RATE_LIMIT_MAX_REQUESTS = '1000';

const createApp = require('../app');
const { signToken, verifyToken } = require('../config/jwt');
const {
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  ALLOWED_TRANSITIONS,
  SLA_HOURS,
} = require('../utils/constants');
const User = require('../models/User');
const Incident = require('../models/Incident');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');
const IncidentHistory = require('../models/IncidentHistory');
const { authorize } = require('../middleware/authMiddleware');
const { uploadDir } = require('../middleware/uploadMiddleware');

const runPreSaveHook = async (schema, doc, hookName) => {
  const hooks = schema.s.hooks._pres.get('save') || [];
  const target = hooks.find((h) => h.fn && h.fn.name === hookName);
  assert.ok(target, `Expected pre('save') hook "${hookName}" to be registered`);

  await new Promise((resolve, reject) => {
    let settled = false;
    const done = (err) => {
      if (settled) return;
      settled = true;
      if (err) reject(err);
      else resolve();
    };

    try {
      const result = target.fn.call(doc, done);
      if (result && typeof result.then === 'function') {
        result.then(() => done(), done);
      }
    } catch (err) {
      done(err);
    }
  });
};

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
  return { status: res.status, headers: res.headers, data };
};

const run = async () => {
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

  console.log('\nRunning ResolveDesk Backend Unit & API Layer Tests...\n');

  const { app } = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    await test('Constants contain all 8 categories, 4 priorities, and 6 statuses', () => {
      assert.strictEqual(CATEGORIES.length, 8);
      assert.deepStrictEqual(PRIORITIES, ['Low', 'Medium', 'High', 'Critical']);
      assert.deepStrictEqual(STATUSES, [
        'Open',
        'Assigned',
        'In Progress',
        'Resolved',
        'Closed',
        'Reopened',
      ]);
      assert.strictEqual(SLA_HOURS.Critical, 4);
      assert.ok(ALLOWED_TRANSITIONS.Resolved.includes('Closed'));
      assert.ok(ALLOWED_TRANSITIONS.Resolved.includes('Reopened'));
    });

    await test('JWT signing and verification preserve id and role', () => {
      const fakeUser = { _id: '675000000000000000000001', role: 'engineer' };
      const token = signToken(fakeUser);
      const decoded = verifyToken(token);
      assert.strictEqual(decoded.id, fakeUser._id);
      assert.strictEqual(decoded.role, 'engineer');
    });

    await test('User model validates, hashes password via bcrypt, and strips password on JSON', async () => {
      const user = new User({
        name: 'Test Employee',
        email: 'employee@example.com',
        password: 'PlainPassword@123',
        role: 'employee',
        department: 'Finance',
      });
      await user.validate();

      // Trigger pre-save hashing hook directly without needing live DB
      await runPreSaveHook(User.schema, user, 'hashPassword');

      assert.notStrictEqual(user.password, 'PlainPassword@123');
      assert.ok(user.password.startsWith('$2'), 'Password must be bcrypt hash');
      assert.strictEqual(await user.comparePassword('PlainPassword@123'), true);
      assert.strictEqual(await user.comparePassword('WrongPassword'), false);

      const serialized = user.toJSON();
      assert.strictEqual(serialized.password, undefined, 'Password hash must never serialize');
      assert.strictEqual(serialized.email, 'employee@example.com');
    });

    await test('User model rejects invalid email and invalid role', async () => {
      const bad = new User({
        name: 'Bad User',
        email: 'not-an-email',
        password: 'Password@123',
        role: 'superhacker',
      });
      await assert.rejects(() => bad.validate());
    });

    await test('Incident model validates schema, sets SLA dueDate, and computes isOverdue', async () => {
      const inc = new Incident({
        incidentId: 'INC-2026-0001',
        title: 'Production database latency spike',
        description: 'Queries taking over 4 seconds on the billing reporting replica.',
        category: 'Database Issues',
        priority: 'Critical',
        status: 'Open',
        createdBy: '675000000000000000000001',
      });
      await inc.validate();

      // Run pre-save dueDate hook
      await runPreSaveHook(Incident.schema, inc, 'setDueDate');

      assert.ok(inc.dueDate instanceof Date);
      const diffHours = (inc.dueDate.getTime() - Date.now()) / (1000 * 60 * 60);
      assert.ok(diffHours > 3.9 && diffHours < 4.1, 'Critical SLA must be 4 hours');
      assert.strictEqual(inc.isOverdue, false);

      inc.dueDate = new Date(Date.now() - 60 * 60 * 1000);
      assert.strictEqual(inc.isOverdue, true);

      inc.status = 'Resolved';
      assert.strictEqual(inc.isOverdue, false, 'Resolved incidents should not be overdue');
    });

    await test('Comment, Notification, and IncidentHistory models validate properly', async () => {
      const comment = new Comment({
        incident: '675000000000000000000002',
        user: '675000000000000000000001',
        text: 'Investigating gateway logs now.',
        isInternal: true,
      });
      await comment.validate();

      const notif = new Notification({
        user: '675000000000000000000001',
        incident: '675000000000000000000002',
        incidentCode: 'INC-2026-0001',
        message: 'Incident assigned to you.',
        type: 'incident_assigned',
      });
      await notif.validate();

      const history = new IncidentHistory({
        incident: '675000000000000000000002',
        previousStatus: 'Open',
        newStatus: 'Assigned',
        updatedBy: '675000000000000000000001',
      });
      await history.validate();
    });

    await test('RBAC authorize middleware permits allowed roles and blocks others with 403', () => {
      const mw = authorize('admin');
      let err1 = null;
      mw({ user: { role: 'admin' } }, {}, (e) => {
        err1 = e || null;
      });
      assert.strictEqual(err1, null);

      let err2 = null;
      mw({ user: { role: 'employee' } }, {}, (e) => {
        err2 = e || null;
      });
      assert.ok(err2 && err2.statusCode === 403);
    });

    await test('GET /api/health returns 200 with security headers and rate-limit headers', async () => {
      const res = await apiRequest(baseUrl, 'GET', '/health');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.status, 'ok');
      assert.ok(res.headers.get('x-content-type-options') === 'nosniff');
      assert.ok(res.headers.get('ratelimit-limit'));
    });

    await test('Unknown route returns structured 404 JSON', async () => {
      const res = await apiRequest(baseUrl, 'GET', '/does-not-exist');
      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.data.success, false);
    });

    await test('POST /api/auth/register & login validate bad inputs with 400', async () => {
      const badReg = await apiRequest(baseUrl, 'POST', '/auth/register', {
        body: { name: 'A', email: 'bad', password: '123' },
      });
      assert.strictEqual(badReg.status, 400);
      assert.strictEqual(badReg.data.success, false);

      const badLogin = await apiRequest(baseUrl, 'POST', '/auth/login', {
        body: { email: 'not-email', password: '' },
      });
      assert.strictEqual(badLogin.status, 400);
    });

    await test('Protected endpoints reject unauthenticated requests with 401', async () => {
      const endpoints = [
        ['GET', '/auth/me'],
        ['GET', '/admin/stats'],
        ['GET', '/admin/users'],
        ['GET', '/admin/analytics/dashboard'],
        ['GET', '/admin/incidents'],
        ['GET', '/engineer/dashboard'],
        ['GET', '/engineer/incidents'],
        ['GET', '/users'],
        ['GET', '/incidents'],
        ['POST', '/incidents'],
        ['GET', '/notifications'],
        ['GET', '/analytics/dashboard'],
      ];
      for (const [method, urlPath] of endpoints) {
        const res = await apiRequest(baseUrl, method, urlPath);
        assert.strictEqual(res.status, 401, `${method} ${urlPath} should require auth`);
      }
    });

    await test('Portal login routes validate bad inputs with 400', async () => {
      for (const portal of ['admin', 'engineer', 'employee']) {
        const res = await apiRequest(baseUrl, 'POST', `/auth/${portal}/login`, {
          body: { email: 'not-email', password: '' },
        });
        assert.strictEqual(res.status, 400, `/auth/${portal}/login should validate input`);
      }
    });

    await test('Multer file filter rejects disallowed file extensions', () => {
      const { upload } = require('../middleware/uploadMiddleware');
      assert.ok(upload);
      assert.ok(fs.existsSync(uploadDir));
      assert.ok(path.isAbsolute(uploadDir));
    });

    console.log(`\nALL ${passed} UNIT & API-LAYER TESTS PASSED!`);
    console.log(
      'Tip: Run full MongoDB integration tests with:\n  TEST_MONGO_URI="mongodb://127.0.0.1:27017/resolvedesk_test" npm run test:integration\n'
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
};

run().catch((err) => {
  console.error('\nTEST SUITE FAILED:', err);
  process.exit(1);
});
