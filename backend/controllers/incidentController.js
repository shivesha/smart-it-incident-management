const mongoose = require('mongoose');
const Incident = require('../models/Incident');
const Comment = require('../models/Comment');
const IncidentHistory = require('../models/IncidentHistory');
const User = require('../models/User');
const { getNextIncidentId } = require('../models/Counter');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  ACTIVE_STATUSES,
  ALLOWED_TRANSITIONS,
  CATEGORIES,
  PRIORITIES,
  STATUSES,
} = require('../utils/constants');
const { createNotification, notifyAdmins } = require('../services/notificationService');
const { emitToRole, emitToUser } = require('../config/socket');

const findIncidentByIdentifier = async (identifier) => {
  const populateFields = [
    { path: 'createdBy', select: 'name email role department jobTitle' },
    { path: 'assignedEngineer', select: 'name email role department jobTitle isActive' },
    { path: 'assignedBy', select: 'name email role' },
  ];

  if (mongoose.Types.ObjectId.isValid(identifier)) {
    const byId = await Incident.findById(identifier).populate(populateFields);
    if (byId) return byId;
  }

  return Incident.findOne({ incidentId: identifier.toUpperCase() }).populate(populateFields);
};

const ensureIncidentAccess = (incident, user) => {
  if (user.role === 'admin') return true;
  const userId = user._id.toString();

  if (user.role === 'employee') {
    const creatorId = incident.createdBy?._id?.toString() || incident.createdBy?.toString();
    if (creatorId === userId) return true;
    throw new ApiError(403, 'You can only access incidents that you submitted.');
  }

  if (user.role === 'engineer') {
    const engId =
      incident.assignedEngineer?._id?.toString() || incident.assignedEngineer?.toString();
    if (engId && engId === userId) return true;
    throw new ApiError(403, 'You can only access incidents assigned to you.');
  }

  throw new ApiError(403, 'Access denied.');
};

const mapUploadedFiles = (files = []) =>
  files.map((file) => ({
    originalName: file.originalname,
    filename: file.filename,
    mimeType: file.mimetype,
    size: file.size,
    url: `/uploads/${file.filename}`,
    uploadedAt: new Date(),
  }));

// POST /api/incidents
const createIncident = asyncHandler(async (req, res) => {
  const { title, description, category, priority = 'Medium' } = req.body;

  const incidentId = await getNextIncidentId();
  const attachments = mapUploadedFiles(req.files);

  const incident = await Incident.create({
    incidentId,
    title,
    description,
    category,
    priority,
    status: 'Open',
    createdBy: req.user._id,
    attachments,
  });

  await IncidentHistory.create({
    incident: incident._id,
    previousStatus: null,
    newStatus: 'Open',
    action: 'created',
    note: `Incident submitted with ${priority} priority under ${category}.`,
    updatedBy: req.user._id,
    timestamp: new Date(),
  });

  const populated = await Incident.findById(incident._id)
    .populate('createdBy', 'name email role department jobTitle')
    .populate('assignedEngineer', 'name email role department jobTitle');

  // Notify admins of new incident
  await notifyAdmins({
    incident: populated,
    message: `New ${priority} incident ${incidentId}: "${title}" reported by ${req.user.name}.`,
    type: 'incident_created',
    excludeUserId: req.user._id,
  });

  emitToRole('admin', 'incident:created', { incident: populated.toJSON() });

  res.status(201).json({
    success: true,
    message: `Incident ${incidentId} created successfully.`,
    data: { incident: populated },
  });
});

// GET /api/incidents
const getIncidents = asyncHandler(async (req, res) => {
  const {
    search,
    status,
    priority,
    category,
    assignedEngineer,
    overdue,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    page = 1,
    limit = 10,
  } = req.query;

  const query = {};

  // Strict role-based scoping
  if (req.user.role === 'employee') {
    query.createdBy = req.user._id;
  } else if (req.user.role === 'engineer') {
    query.assignedEngineer = req.user._id;
  } else if (assignedEngineer) {
    if (assignedEngineer === 'unassigned') {
      query.assignedEngineer = null;
    } else if (mongoose.Types.ObjectId.isValid(assignedEngineer)) {
      query.assignedEngineer = assignedEngineer;
    }
  }

  if (status && status !== 'all') {
    const statuses = status.split(',').filter((s) => STATUSES.includes(s));
    if (statuses.length === 1) query.status = statuses[0];
    else if (statuses.length > 1) query.status = { $in: statuses };
  }

  if (priority && priority !== 'all') {
    const priorities = priority.split(',').filter((p) => PRIORITIES.includes(p));
    if (priorities.length === 1) query.priority = priorities[0];
    else if (priorities.length > 1) query.priority = { $in: priorities };
  }

  if (category && category !== 'all' && CATEGORIES.includes(category)) {
    query.category = category;
  }

  if (overdue === 'true') {
    query.dueDate = { $lt: new Date() };
    query.status = query.status
      ? query.status
      : { $in: ACTIVE_STATUSES };
  }

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    query.$or = [
      { incidentId: regex },
      { title: regex },
      { description: regex },
      { category: regex },
    ];
  }

  const allowedSortFields = ['createdAt', 'updatedAt', 'priority', 'status', 'dueDate', 'incidentId'];
  const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
  const order = sortOrder === 'asc' ? 1 : -1;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [incidents, total] = await Promise.all([
    Incident.find(query)
      .populate('createdBy', 'name email role department')
      .populate('assignedEngineer', 'name email role department')
      .sort({ [sortField]: order })
      .skip(skip)
      .limit(limitNum),
    Incident.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: {
      incidents: incidents.map((i) => i.toJSON()),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});

// GET /api/incidents/:id
const getIncidentById = asyncHandler(async (req, res) => {
  const incident = await findIncidentByIdentifier(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  ensureIncidentAccess(incident, req.user);

  const commentQuery = { incident: incident._id };
  if (req.user.role === 'employee') {
    commentQuery.isInternal = false;
  }

  const [comments, history] = await Promise.all([
    Comment.find(commentQuery)
      .populate('user', 'name email role department jobTitle')
      .sort({ createdAt: 1 }),
    IncidentHistory.find({ incident: incident._id })
      .populate('updatedBy', 'name email role')
      .sort({ timestamp: -1 }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      incident: incident.toJSON(),
      comments,
      history,
    },
  });
});

// PATCH /api/incidents/:id
const updateIncident = asyncHandler(async (req, res) => {
  const incident = await findIncidentByIdentifier(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  ensureIncidentAccess(incident, req.user);

  const changes = [];

  if (req.user.role === 'employee') {
    if (incident.status !== 'Open') {
      throw new ApiError(
        400,
        'Employees can only edit incident details while the status is Open.'
      );
    }
    const editable = ['title', 'description', 'category', 'priority'];
    for (const field of editable) {
      if (req.body[field] !== undefined && req.body[field] !== incident[field]) {
        changes.push(`${field} updated`);
        incident[field] = req.body[field];
      }
    }
  } else if (req.user.role === 'engineer') {
    if (req.body.resolutionNotes !== undefined) {
      incident.resolutionNotes = req.body.resolutionNotes;
      changes.push('resolution notes updated');
    } else {
      throw new ApiError(
        403,
        'Engineers can only update resolution notes or status on assigned incidents.'
      );
    }
  } else if (req.user.role === 'admin') {
    const editable = ['title', 'description', 'category', 'priority', 'resolutionNotes'];
    for (const field of editable) {
      if (req.body[field] !== undefined && req.body[field] !== incident[field]) {
        changes.push(`${field} updated`);
        incident[field] = req.body[field];
      }
    }
  }

  if (changes.length > 0) {
    await incident.save();
    await IncidentHistory.create({
      incident: incident._id,
      previousStatus: incident.status,
      newStatus: incident.status,
      action: 'updated',
      note: `Incident details modified: ${changes.join(', ')}.`,
      updatedBy: req.user._id,
      timestamp: new Date(),
    });
  }

  const updated = await findIncidentByIdentifier(incident._id.toString());

  emitToRole('admin', 'incident:updated', { incident: updated.toJSON() });
  emitToUser(updated.createdBy?._id, 'incident:updated', { incident: updated.toJSON() });
  if (updated.assignedEngineer) {
    emitToUser(updated.assignedEngineer._id, 'incident:updated', { incident: updated.toJSON() });
  }

  res.status(200).json({
    success: true,
    message: 'Incident updated successfully.',
    data: { incident: updated.toJSON() },
  });
});

// PATCH /api/incidents/:id/assign (Admin only)
const assignIncident = asyncHandler(async (req, res) => {
  const { engineerId, note } = req.body;

  if (!mongoose.Types.ObjectId.isValid(engineerId)) {
    throw new ApiError(400, 'Please select a valid engineer.');
  }

  const incident = await findIncidentByIdentifier(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  if (incident.status === 'Closed') {
    throw new ApiError(400, 'Cannot assign a closed incident. Reopen it first.');
  }

  const engineer = await User.findById(engineerId).select('name email role isActive');
  if (!engineer || engineer.role !== 'engineer') {
    throw new ApiError(404, 'Selected user is not a valid IT Support Engineer.');
  }
  if (!engineer.isActive) {
    throw new ApiError(400, 'Cannot assign incident to a deactivated engineer account.');
  }

  const previousStatus = incident.status;
  const previousEngineerId = incident.assignedEngineer?._id?.toString() || null;

  incident.assignedEngineer = engineer._id;
  incident.assignedBy = req.user._id;
  incident.assignedAt = new Date();

  if (['Open', 'Reopened'].includes(incident.status)) {
    incident.status = 'Assigned';
  }

  await incident.save();

  const historyNote = note
    ? `Assigned to ${engineer.name}. Note: ${note}`
    : `Assigned to ${engineer.name}${previousEngineerId && previousEngineerId !== engineer._id.toString() ? ' (reassigned)' : ''}.`;

  await IncidentHistory.create({
    incident: incident._id,
    previousStatus,
    newStatus: incident.status,
    action: 'assigned',
    note: historyNote,
    updatedBy: req.user._id,
    timestamp: new Date(),
  });

  const updated = await findIncidentByIdentifier(incident._id.toString());

  // Notify assigned engineer
  await createNotification({
    userId: engineer._id,
    incident: updated,
    message: `Incident ${updated.incidentId} ("${updated.title}") has been assigned to you by ${req.user.name}.`,
    type: 'incident_assigned',
  });

  // Notify reporter
  if (updated.createdBy?._id?.toString() !== req.user._id.toString()) {
    await createNotification({
      userId: updated.createdBy._id,
      incident: updated,
      message: `Your incident ${updated.incidentId} has been assigned to ${engineer.name}.`,
      type: 'incident_assigned',
    });
  }

  emitToRole('admin', 'incident:updated', { incident: updated.toJSON() });
  emitToUser(engineer._id, 'incident:updated', { incident: updated.toJSON() });
  emitToUser(updated.createdBy?._id, 'incident:updated', { incident: updated.toJSON() });

  res.status(200).json({
    success: true,
    message: `Incident ${updated.incidentId} assigned to ${engineer.name}.`,
    data: { incident: updated.toJSON() },
  });
});

// PATCH /api/incidents/:id/status
const updateIncidentStatus = asyncHandler(async (req, res) => {
  const { status: newStatus, resolutionNotes, note } = req.body;

  const incident = await findIncidentByIdentifier(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  ensureIncidentAccess(incident, req.user);

  const previousStatus = incident.status;
  if (previousStatus === newStatus) {
    throw new ApiError(400, `Incident is already marked as ${newStatus}.`);
  }

  const allowedNext = ALLOWED_TRANSITIONS[previousStatus] || [];
  if (!allowedNext.includes(newStatus)) {
    throw new ApiError(
      400,
      `Invalid status transition from "${previousStatus}" to "${newStatus}".`
    );
  }

  // Enforce role-specific transition permissions
  if (req.user.role === 'employee') {
    if (previousStatus !== 'Resolved' || !['Closed', 'Reopened'].includes(newStatus)) {
      throw new ApiError(
        403,
        'Employees can only close or reopen an incident after it has been resolved.'
      );
    }
  }

  if (req.user.role === 'engineer') {
    const engineerAllowed = ['In Progress', 'Resolved'];
    if (!engineerAllowed.includes(newStatus)) {
      throw new ApiError(
        403,
        'Engineers can only move assigned incidents to In Progress or Resolved.'
      );
    }
  }

  if (newStatus === 'Resolved') {
    const finalNotes =
      (resolutionNotes !== undefined ? resolutionNotes : incident.resolutionNotes) || '';
    if (finalNotes.trim().length < 5) {
      throw new ApiError(
        400,
        'Please provide resolution notes (at least 5 characters) when resolving an incident.'
      );
    }
    incident.resolutionNotes = finalNotes.trim();
    incident.resolvedAt = new Date();
  }

  if (newStatus === 'Closed') {
    incident.closedAt = new Date();
  }

  if (newStatus === 'Reopened') {
    incident.reopenCount = (incident.reopenCount || 0) + 1;
    incident.resolvedAt = null;
    incident.closedAt = null;
  }

  incident.status = newStatus;
  await incident.save();

  const historyNote =
    note?.trim() ||
    (newStatus === 'Resolved'
      ? `Resolved: ${incident.resolutionNotes.slice(0, 200)}`
      : `Status changed from ${previousStatus} to ${newStatus}.`);

  await IncidentHistory.create({
    incident: incident._id,
    previousStatus,
    newStatus,
    action: newStatus === 'Reopened' ? 'reopened' : 'status_change',
    note: historyNote,
    updatedBy: req.user._id,
    timestamp: new Date(),
  });

  const updated = await findIncidentByIdentifier(incident._id.toString());

  // Determine notification type and message
  let notifType = 'status_updated';
  if (newStatus === 'Resolved') notifType = 'incident_resolved';
  else if (newStatus === 'Reopened') notifType = 'incident_reopened';
  else if (newStatus === 'Closed') notifType = 'incident_closed';

  const actorId = req.user._id.toString();
  const creatorId = updated.createdBy?._id?.toString();
  const engineerId = updated.assignedEngineer?._id?.toString();

  if (creatorId && creatorId !== actorId) {
    await createNotification({
      userId: creatorId,
      incident: updated,
      message: `Incident ${updated.incidentId} status changed to "${newStatus}" by ${req.user.name}.`,
      type: notifType,
    });
  }

  if (engineerId && engineerId !== actorId) {
    await createNotification({
      userId: engineerId,
      incident: updated,
      message: `Incident ${updated.incidentId} was marked as "${newStatus}" by ${req.user.name}.`,
      type: notifType,
    });
  }

  if (['Resolved', 'Reopened', 'Closed'].includes(newStatus)) {
    await notifyAdmins({
      incident: updated,
      message: `Incident ${updated.incidentId} was marked as "${newStatus}" by ${req.user.name}.`,
      type: notifType,
      excludeUserId: req.user._id,
    });
  }

  emitToRole('admin', 'incident:updated', { incident: updated.toJSON() });
  if (creatorId) emitToUser(creatorId, 'incident:updated', { incident: updated.toJSON() });
  if (engineerId) emitToUser(engineerId, 'incident:updated', { incident: updated.toJSON() });

  res.status(200).json({
    success: true,
    message: `Incident ${updated.incidentId} status updated to ${newStatus}.`,
    data: { incident: updated.toJSON() },
  });
});

// POST /api/incidents/:id/attachments
const addAttachments = asyncHandler(async (req, res) => {
  const incident = await findIncidentByIdentifier(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  ensureIncidentAccess(incident, req.user);

  if (!req.files || req.files.length === 0) {
    throw new ApiError(400, 'Please attach at least one valid file.');
  }

  const newFiles = mapUploadedFiles(req.files);
  incident.attachments.push(...newFiles);
  await incident.save();

  await IncidentHistory.create({
    incident: incident._id,
    previousStatus: incident.status,
    newStatus: incident.status,
    action: 'attachment_added',
    note: `Added ${newFiles.length} attachment(s): ${newFiles.map((f) => f.originalName).join(', ')}`,
    updatedBy: req.user._id,
    timestamp: new Date(),
  });

  const updated = await findIncidentByIdentifier(incident._id.toString());

  res.status(200).json({
    success: true,
    message: 'Attachment(s) uploaded successfully.',
    data: { incident: updated.toJSON() },
  });
});

module.exports = {
  createIncident,
  getIncidents,
  getIncidentById,
  updateIncident,
  assignIncident,
  updateIncidentStatus,
  addAttachments,
  findIncidentByIdentifier,
  ensureIncidentAccess,
};
