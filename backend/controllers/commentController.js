const Comment = require('../models/Comment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  findIncidentByIdentifier,
  ensureIncidentAccess,
} = require('./incidentController');
const { createNotification, notifyAdmins } = require('../services/notificationService');
const { emitToUser, emitToRole } = require('../config/socket');

// GET /api/incidents/:id/comments
const getComments = asyncHandler(async (req, res) => {
  const incident = await findIncidentByIdentifier(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  ensureIncidentAccess(incident, req.user);

  const query = { incident: incident._id };
  if (req.user.role === 'employee') {
    query.isInternal = false;
  }

  const comments = await Comment.find(query)
    .populate('user', 'name email role department jobTitle')
    .sort({ createdAt: 1 });

  res.status(200).json({
    success: true,
    data: { comments },
  });
});

// POST /api/incidents/:id/comments
const addComment = asyncHandler(async (req, res) => {
  const { text, isInternal = false } = req.body;

  const incident = await findIncidentByIdentifier(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  ensureIncidentAccess(incident, req.user);

  // Only engineers and admins can mark a comment as internal
  const internalFlag = req.user.role === 'employee' ? false : Boolean(isInternal);

  const comment = await Comment.create({
    incident: incident._id,
    user: req.user._id,
    text: text.trim(),
    isInternal: internalFlag,
  });

  const populated = await Comment.findById(comment._id).populate(
    'user',
    'name email role department jobTitle'
  );

  const actorId = req.user._id.toString();
  const creatorId = incident.createdBy?._id?.toString();
  const engineerId = incident.assignedEngineer?._id?.toString();

  // Notify reporter if comment is public and not by reporter
  if (!internalFlag && creatorId && creatorId !== actorId) {
    await createNotification({
      userId: creatorId,
      incident,
      message: `${req.user.name} commented on your incident ${incident.incidentId}.`,
      type: 'comment_added',
    });
  }

  // Notify assigned engineer if not the commenter
  if (engineerId && engineerId !== actorId) {
    await createNotification({
      userId: engineerId,
      incident,
      message: `${req.user.name} added a ${internalFlag ? 'internal note' : 'comment'} on ${incident.incidentId}.`,
      type: 'comment_added',
    });
  }

  // Notify admins when non-admin comments
  if (req.user.role !== 'admin') {
    await notifyAdmins({
      incident,
      message: `${req.user.name} commented on incident ${incident.incidentId}.`,
      type: 'comment_added',
      excludeUserId: req.user._id,
    });
  }

  emitToRole('admin', 'comment:added', {
    incidentId: incident._id.toString(),
    comment: populated.toJSON(),
  });
  if (!internalFlag && creatorId) {
    emitToUser(creatorId, 'comment:added', {
      incidentId: incident._id.toString(),
      comment: populated.toJSON(),
    });
  }
  if (engineerId) {
    emitToUser(engineerId, 'comment:added', {
      incidentId: incident._id.toString(),
      comment: populated.toJSON(),
    });
  }

  res.status(201).json({
    success: true,
    message: 'Comment added successfully.',
    data: { comment: populated },
  });
});

module.exports = { getComments, addComment };
