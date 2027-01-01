const CATEGORIES = [
  'Hardware Issues',
  'Software Issues',
  'Network Problems',
  'Account and Login Issues',
  'Database Issues',
  'Email Problems',
  'Security Issues',
  'Other Technical Issues',
];

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const STATUSES = [
  'Open',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
  'Reopened',
];

const ROLES = ['employee', 'admin', 'engineer'];

const NOTIFICATION_TYPES = [
  'incident_created',
  'incident_assigned',
  'status_updated',
  'comment_added',
  'incident_resolved',
  'incident_reopened',
  'incident_closed',
];

const SLA_HOURS = {
  Critical: 4,
  High: 8,
  Medium: 24,
  Low: 72,
};

const PRIORITY_WEIGHT = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

const ACTIVE_STATUSES = ['Open', 'Assigned', 'In Progress', 'Reopened'];

const ALLOWED_TRANSITIONS = {
  Open: ['Assigned', 'In Progress', 'Closed'],
  Assigned: ['In Progress', 'Resolved', 'Open'],
  'In Progress': ['Resolved', 'Assigned'],
  Resolved: ['Closed', 'Reopened'],
  Reopened: ['Assigned', 'In Progress', 'Resolved', 'Closed'],
  Closed: ['Reopened'],
};

module.exports = {
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  ROLES,
  NOTIFICATION_TYPES,
  SLA_HOURS,
  PRIORITY_WEIGHT,
  ACTIVE_STATUSES,
  ALLOWED_TRANSITIONS,
};
