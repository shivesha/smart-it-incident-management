require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Incident = require('../models/Incident');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');
const IncidentHistory = require('../models/IncidentHistory');
const { Counter } = require('../models/Counter');
const { SLA_HOURS } = require('../utils/constants');

const DEFAULT_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || 'ChangeMe@123';
const ENSURE_ONLY = process.argv.includes('--ensure-accounts') || process.argv.includes('--ensure');

const CORE_ACCOUNTS = [
  {
    name: 'Priya Nair',
    email: 'admin@resolvedesk.local',
    role: 'admin',
    department: 'IT Operations',
    jobTitle: 'IT Service Manager',
    phone: '+1 555-0101',
  },
  {
    name: 'Arjun Mehta',
    email: 'arjun.engineer@resolvedesk.local',
    role: 'engineer',
    department: 'IT Support',
    jobTitle: 'Senior Systems Engineer',
    phone: '+1 555-0102',
  },
  {
    name: 'Elena Rostova',
    email: 'elena.engineer@resolvedesk.local',
    role: 'engineer',
    department: 'Network & Security',
    jobTitle: 'Network Security Engineer',
    phone: '+1 555-0103',
  },
  {
    name: 'Marcus Chen',
    email: 'marcus.engineer@resolvedesk.local',
    role: 'engineer',
    department: 'Database & Cloud',
    jobTitle: 'Site Reliability Engineer',
    phone: '+1 555-0104',
  },
  {
    name: 'Ananya Sharma',
    email: 'ananya.employee@resolvedesk.local',
    role: 'employee',
    department: 'Finance',
    jobTitle: 'Financial Analyst',
    phone: '+1 555-0201',
  },
  {
    name: 'David Brooks',
    email: 'david.employee@resolvedesk.local',
    role: 'employee',
    department: 'Sales',
    jobTitle: 'Account Executive',
    phone: '+1 555-0202',
  },
  {
    name: 'Sofia Patel',
    email: 'sofia.employee@resolvedesk.local',
    role: 'employee',
    department: 'Human Resources',
    jobTitle: 'HR Specialist',
    phone: '+1 555-0203',
  },
];

const ensureCoreAccounts = async () => {
  const results = [];
  for (const spec of CORE_ACCOUNTS) {
    const email = spec.email.toLowerCase();
    const role = spec.role.toLowerCase();
    let user = await User.findOne({ email }).select('+password');
    if (user) {
      user.name = spec.name;
      user.role = role;
      user.department = spec.department;
      user.jobTitle = spec.jobTitle;
      user.phone = spec.phone;
      user.isActive = true;
      user.password = DEFAULT_PASSWORD;
      await user.save();
    } else {
      user = await User.create({
        ...spec,
        email,
        role,
        password: DEFAULT_PASSWORD,
        isActive: true,
      });
    }
    results.push(user);
  }
  return results;
};

const daysAgo = (days, extraHours = 0) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000 - extraHours * 60 * 60 * 1000);

const seed = async () => {
  await connectDB();

  if (ENSURE_ONLY) {
    console.log('Ensuring core portal accounts exist with exact lowercase roles (preserving existing data)...');
    const users = await ensureCoreAccounts();
    for (const u of users) {
      console.log(`  OK  ${u.email} -> role: "${u.role}" (active: ${u.isActive})`);
    }
    console.log('Portal accounts verified/updated without modifying existing incidents or other users.');
    await mongoose.disconnect();
    return;
  }

  console.log('Clearing existing collections...');
  await Promise.all([
    User.deleteMany({}),
    Incident.deleteMany({}),
    Comment.deleteMany({}),
    Notification.deleteMany({}),
    IncidentHistory.deleteMany({}),
    Counter.deleteMany({}),
  ]);

  console.log('Creating users...');
  const [admin, eng1, eng2, eng3, emp1, emp2, emp3] = await ensureCoreAccounts();

  const year = new Date().getFullYear();

  const sampleSpecs = [
    {
      title: 'Corporate VPN disconnects every 15 minutes on macOS',
      description:
        'Since the latest VPN client patch, my connection drops repeatedly every 15 minutes during client demos. Reconnecting works briefly before timing out again.',
      category: 'Network Problems',
      priority: 'High',
      status: 'In Progress',
      createdBy: emp2,
      assignedEngineer: eng2,
      createdAt: daysAgo(3, 5),
      assignedAt: daysAgo(3, 2),
      resolutionNotes: '',
    },
    {
      title: 'Production billing database read replica latency spike',
      description:
        'Query latency on the billing reporting replica jumped above 4.2 seconds starting at 09:30 UTC. Finance dashboards are timing out during month-end reconciliation.',
      category: 'Database Issues',
      priority: 'Critical',
      status: 'Assigned',
      createdBy: emp1,
      assignedEngineer: eng3,
      createdAt: daysAgo(1, 2),
      assignedAt: daysAgo(0, 12),
      resolutionNotes: '',
    },
    {
      title: 'Outlook desktop client fails to sync shared HR mailbox',
      description:
        'The shared hr-onboarding mailbox stopped updating in Outlook after password rotation. Webmail shows new messages, but desktop throws sync error 0x80040115.',
      category: 'Email Problems',
      priority: 'Medium',
      status: 'Open',
      createdBy: emp3,
      assignedEngineer: null,
      createdAt: daysAgo(0, 6),
      assignedAt: null,
      resolutionNotes: '',
    },
    {
      title: 'Suspicious phishing email reported from external vendor domain',
      description:
        'Multiple finance team members received an urgent wire-transfer email mimicking a known supplier domain asking to click an external invoice portal.',
      category: 'Security Issues',
      priority: 'Critical',
      status: 'In Progress',
      createdBy: emp1,
      assignedEngineer: eng2,
      createdAt: daysAgo(0, 10),
      assignedAt: daysAgo(0, 9),
      resolutionNotes: '',
    },
    {
      title: 'Dual monitor docking station flickers after sleep mode',
      description:
        'Dell WD19S dock fails to wake the secondary 4K display properly. Monitors flash black every few seconds until unplugged and re-seated.',
      category: 'Hardware Issues',
      priority: 'Low',
      status: 'Resolved',
      createdBy: emp2,
      assignedEngineer: eng1,
      createdAt: daysAgo(8),
      assignedAt: daysAgo(7, 18),
      resolvedAt: daysAgo(6),
      resolutionNotes:
        'Updated docking station firmware to v01.00.36 and installed the latest Intel Thunderbolt graphics driver. Verified stable wake from sleep across 5 cycles.',
    },
    {
      title: 'SSO login loop when accessing Expense Tracker portal',
      description:
        'After entering MFA verification code, the browser redirects back to the SSO login page continuously. Clearing cookies did not resolve the redirect loop.',
      category: 'Account and Login Issues',
      priority: 'High',
      status: 'Resolved',
      createdBy: emp3,
      assignedEngineer: eng1,
      createdAt: daysAgo(12),
      assignedAt: daysAgo(12, -1),
      resolvedAt: daysAgo(11),
      resolutionNotes:
        'Synced SAML assertion clock skew on the Expense Tracker SP node and refreshed expired IdP metadata certificate. Login succeeds cleanly.',
    },
    {
      title: 'CRM desktop export crashes on CSV files over 10k rows',
      description:
        'Exporting quarterly pipeline reports containing more than 10,000 rows terminates the application abruptly without saving the file.',
      category: 'Software Issues',
      priority: 'Medium',
      status: 'Closed',
      createdBy: emp2,
      assignedEngineer: eng1,
      createdAt: daysAgo(28),
      assignedAt: daysAgo(27),
      resolvedAt: daysAgo(25),
      closedAt: daysAgo(24),
      resolutionNotes:
        'Upgraded CRM desktop client from v4.11 to v4.14 which patches the memory leak in streaming CSV exports. Tested with 25k row export.',
    },
    {
      title: 'Conference room projector HDMI port not detected',
      description:
        'Room 4B ceiling projector shows "No Signal" when connecting laptops via the table HDMI wall plate. Needs urgent check before tomorrow morning board call.',
      category: 'Hardware Issues',
      priority: 'Medium',
      status: 'Reopened',
      createdBy: emp3,
      assignedEngineer: eng1,
      createdAt: daysAgo(15),
      assignedAt: daysAgo(14),
      resolutionNotes: 'Initial HDMI cable replacement worked briefly, but issue returned.',
      reopenCount: 1,
    },
    {
      title: 'Unable to reset MFA token on new company smartphone',
      description:
        'Received replacement phone yesterday and cannot enroll Microsoft Authenticator because the old device is already wiped.',
      category: 'Account and Login Issues',
      priority: 'High',
      status: 'Closed',
      createdBy: emp1,
      assignedEngineer: eng2,
      createdAt: daysAgo(45),
      assignedAt: daysAgo(45, -1),
      resolvedAt: daysAgo(44),
      closedAt: daysAgo(43),
      resolutionNotes:
        'Verified identity via manager approval, revoked legacy MFA binding, and issued temporary access pass for fresh enrollment.',
    },
    {
      title: 'Automated nightly backup job failed with storage quota alert',
      description:
        'Alert notification indicates the EU archive backup snapshot stopped at 82% completion due to insufficient bucket lifecycle cleanup.',
      category: 'Database Issues',
      priority: 'High',
      status: 'Closed',
      createdBy: emp1,
      assignedEngineer: eng3,
      createdAt: daysAgo(68),
      assignedAt: daysAgo(68, -2),
      resolvedAt: daysAgo(67),
      closedAt: daysAgo(66),
      resolutionNotes:
        'Applied 90-day archival retention policy to stale snapshots, freed 1.4 TB, and re-ran full backup successfully.',
    },
    {
      title: 'Printer on 3rd floor wing queues jobs without printing',
      description:
        'The Ricoh multifunction printer displays Ready on the screen, yet all submitted PDF print jobs remain stuck in Spooling status.',
      category: 'Hardware Issues',
      priority: 'Low',
      status: 'Open',
      createdBy: emp2,
      assignedEngineer: null,
      createdAt: daysAgo(0, 3),
      assignedAt: null,
      resolutionNotes: '',
    },
    {
      title: 'Internal knowledge base search returns 500 error on filters',
      description:
        'Applying any department tag filter in the internal wiki triggers an HTTP 500 page. Basic keyword search still works.',
      category: 'Other Technical Issues',
      priority: 'Medium',
      status: 'Assigned',
      createdBy: emp3,
      assignedEngineer: eng3,
      createdAt: daysAgo(95),
      assignedAt: daysAgo(94),
      resolutionNotes: '',
    },
  ];

  console.log('Creating incidents, histories, comments, and notifications...');
  for (let idx = 0; idx < sampleSpecs.length; idx += 1) {
    const spec = sampleSpecs[idx];
    const code = `INC-${year}-${String(idx + 1).padStart(4, '0')}`;
    const hours = SLA_HOURS[spec.priority] || 24;
    const dueDate = new Date(spec.createdAt.getTime() + hours * 60 * 60 * 1000);

    const incident = await Incident.create({
      incidentId: code,
      title: spec.title,
      description: spec.description,
      category: spec.category,
      priority: spec.priority,
      status: spec.status,
      createdBy: spec.createdBy._id,
      assignedEngineer: spec.assignedEngineer?._id || null,
      assignedBy: spec.assignedEngineer ? admin._id : null,
      assignedAt: spec.assignedAt || null,
      resolutionNotes: spec.resolutionNotes || '',
      resolvedAt: spec.resolvedAt || null,
      closedAt: spec.closedAt || null,
      dueDate,
      reopenCount: spec.reopenCount || 0,
      createdAt: spec.createdAt,
      updatedAt: spec.closedAt || spec.resolvedAt || spec.assignedAt || spec.createdAt,
    });

    await IncidentHistory.create({
      incident: incident._id,
      previousStatus: null,
      newStatus: 'Open',
      action: 'created',
      note: `Incident submitted with ${spec.priority} priority under ${spec.category}.`,
      updatedBy: spec.createdBy._id,
      timestamp: spec.createdAt,
    });

    if (spec.assignedEngineer) {
      await IncidentHistory.create({
        incident: incident._id,
        previousStatus: 'Open',
        newStatus: 'Assigned',
        action: 'assigned',
        note: `Assigned to ${spec.assignedEngineer.name}.`,
        updatedBy: admin._id,
        timestamp: spec.assignedAt || spec.createdAt,
      });
    }

    if (['In Progress', 'Resolved', 'Closed', 'Reopened'].includes(spec.status)) {
      await IncidentHistory.create({
        incident: incident._id,
        previousStatus: 'Assigned',
        newStatus: 'In Progress',
        action: 'status_change',
        note: 'Engineer started investigation.',
        updatedBy: spec.assignedEngineer?._id || admin._id,
        timestamp: new Date((spec.assignedAt || spec.createdAt).getTime() + 2 * 60 * 60 * 1000),
      });
    }

    if (['Resolved', 'Closed'].includes(spec.status)) {
      await IncidentHistory.create({
        incident: incident._id,
        previousStatus: 'In Progress',
        newStatus: 'Resolved',
        action: 'status_change',
        note: spec.resolutionNotes.slice(0, 180),
        updatedBy: spec.assignedEngineer?._id || admin._id,
        timestamp: spec.resolvedAt || new Date(),
      });
    }

    if (spec.status === 'Closed') {
      await IncidentHistory.create({
        incident: incident._id,
        previousStatus: 'Resolved',
        newStatus: 'Closed',
        action: 'status_change',
        note: 'Employee verified the fix and closed the incident.',
        updatedBy: spec.createdBy._id,
        timestamp: spec.closedAt || new Date(),
      });
    }

    if (spec.status === 'Reopened') {
      await IncidentHistory.create({
        incident: incident._id,
        previousStatus: 'Resolved',
        newStatus: 'Reopened',
        action: 'reopened',
        note: 'Issue reoccurred during the afternoon meeting test.',
        updatedBy: spec.createdBy._id,
        timestamp: daysAgo(1),
      });
    }

    // Add realistic comments to a few active incidents
    if (idx === 0) {
      await Comment.create([
        {
          incident: incident._id,
          user: eng2._id,
          text: 'Could you share the VPN client version installed under Preferences → About?',
          isInternal: false,
        },
        {
          incident: incident._id,
          user: emp2._id,
          text: 'It shows version 5.1.3-macos-arm64. Happening both on office Wi-Fi and home broadband.',
          isInternal: false,
        },
        {
          incident: incident._id,
          user: eng2._id,
          text: 'Checking gateway keepalive timer mismatch in tunnel profile.',
          isInternal: true,
        },
      ]);
    }
    if (idx === 3) {
      await Comment.create([
        {
          incident: incident._id,
          user: eng2._id,
          text: 'Blocked sender domain at the email gateway and purged matching messages from user inboxes. Auditing click logs now.',
          isInternal: false,
        },
      ]);
    }
    if (idx === 4) {
      await Comment.create([
        {
          incident: incident._id,
          user: eng1._id,
          text: 'Firmware update completed. Please test wake-from-sleep over the next day and close if stable.',
          isInternal: false,
        },
      ]);
    }
  }

  await Counter.findByIdAndUpdate(
    `incident-${year}`,
    { seq: sampleSpecs.length },
    { upsert: true }
  );

  // Sample notifications
  const createdIncidents = await Incident.find({}).sort({ incidentId: 1 });
  await Notification.create([
    {
      user: admin._id,
      incident: createdIncidents[2]._id,
      incidentCode: createdIncidents[2].incidentId,
      message: `New Medium incident ${createdIncidents[2].incidentId}: "${createdIncidents[2].title}" needs assignment.`,
      type: 'incident_created',
      isRead: false,
    },
    {
      user: admin._id,
      incident: createdIncidents[10]._id,
      incidentCode: createdIncidents[10].incidentId,
      message: `New Low incident ${createdIncidents[10].incidentId}: "${createdIncidents[10].title}" reported by David Brooks.`,
      type: 'incident_created',
      isRead: false,
    },
    {
      user: eng3._id,
      incident: createdIncidents[1]._id,
      incidentCode: createdIncidents[1].incidentId,
      message: `Critical incident ${createdIncidents[1].incidentId} has been assigned to you.`,
      type: 'incident_assigned',
      isRead: false,
    },
    {
      user: eng2._id,
      incident: createdIncidents[0]._id,
      incidentCode: createdIncidents[0].incidentId,
      message: `David Brooks commented on incident ${createdIncidents[0].incidentId}.`,
      type: 'comment_added',
      isRead: false,
    },
    {
      user: emp2._id,
      incident: createdIncidents[4]._id,
      incidentCode: createdIncidents[4].incidentId,
      message: `Incident ${createdIncidents[4].incidentId} has been marked as Resolved. Please review and close.`,
      type: 'incident_resolved',
      isRead: false,
    },
    {
      user: emp3._id,
      incident: createdIncidents[5]._id,
      incidentCode: createdIncidents[5].incidentId,
      message: `Incident ${createdIncidents[5].incidentId} has been marked as Resolved. Please review and close.`,
      type: 'incident_resolved',
      isRead: false,
    },
  ]);

  console.log('\nSeed completed successfully!');
  console.log('-------------------------------------------');
  console.log('Seeded Accounts (password:', DEFAULT_PASSWORD, ')');
  console.log('Admin   : admin@resolvedesk.local');
  console.log('Engineer: arjun.engineer@resolvedesk.local');
  console.log('Engineer: elena.engineer@resolvedesk.local');
  console.log('Engineer: marcus.engineer@resolvedesk.local');
  console.log('Employee: ananya.employee@resolvedesk.local');
  console.log('Employee: david.employee@resolvedesk.local');
  console.log('Employee: sofia.employee@resolvedesk.local');
  console.log('-------------------------------------------');

  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
