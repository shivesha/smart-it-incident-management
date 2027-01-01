const mongoose = require('mongoose');
const User = require('../models/User');
const Incident = require('../models/Incident');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ACTIVE_STATUSES } = require('../utils/constants');

// GET /api/users (Admin only)
const getUsers = asyncHandler(async (req, res) => {
  const { role, isActive, search, page = 1, limit = 50 } = req.query;

  const query = {};
  if (role && ['employee', 'admin', 'engineer'].includes(role)) {
    query.role = role;
  }
  if (isActive === 'true') query.isActive = true;
  if (isActive === 'false') query.isActive = false;

  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ name: regex }, { email: regex }, { department: regex }, { jobTitle: regex }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    User.countDocuments(query),
  ]);

  // Attach active assigned workload for engineers & reported count for employees
  const userIds = users.map((u) => u._id);
  const [engineerLoadAgg, reportedAgg] = await Promise.all([
    Incident.aggregate([
      { $match: { assignedEngineer: { $in: userIds } } },
      {
        $group: {
          _id: '$assignedEngineer',
          totalAssigned: { $sum: 1 },
          activeAssigned: {
            $sum: { $cond: [{ $in: ['$status', ACTIVE_STATUSES] }, 1, 0] },
          },
          resolvedCount: {
            $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0] },
          },
        },
      },
    ]),
    Incident.aggregate([
      { $match: { createdBy: { $in: userIds } } },
      {
        $group: {
          _id: '$createdBy',
          totalSubmitted: { $sum: 1 },
        },
      },
    ]),
  ]);

  const loadMap = new Map(engineerLoadAgg.map((item) => [item._id.toString(), item]));
  const reportedMap = new Map(reportedAgg.map((item) => [item._id.toString(), item]));

  const enrichedUsers = users.map((u) => {
    const load = loadMap.get(u._id.toString()) || {
      totalAssigned: 0,
      activeAssigned: 0,
      resolvedCount: 0,
    };
    const reported = reportedMap.get(u._id.toString()) || { totalSubmitted: 0 };
    return {
      ...u,
      stats: {
        totalAssigned: load.totalAssigned,
        activeAssigned: load.activeAssigned,
        resolvedCount: load.resolvedCount,
        totalSubmitted: reported.totalSubmitted,
      },
    };
  });

  res.status(200).json({
    success: true,
    data: {
      users: enrichedUsers,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});

// GET /api/users/:id (Admin only)
const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid user ID format.');
  }

  const user = await User.findById(id).select('-password').lean();
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const [submittedCount, assignedCount, activeAssignedCount, resolvedCount] = await Promise.all([
    Incident.countDocuments({ createdBy: user._id }),
    Incident.countDocuments({ assignedEngineer: user._id }),
    Incident.countDocuments({ assignedEngineer: user._id, status: { $in: ACTIVE_STATUSES } }),
    Incident.countDocuments({ assignedEngineer: user._id, status: { $in: ['Resolved', 'Closed'] } }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      user: {
        ...user,
        stats: {
          totalSubmitted: submittedCount,
          totalAssigned: assignedCount,
          activeAssigned: activeAssignedCount,
          resolvedCount,
        },
      },
    },
  });
});

// POST /api/users (Admin only — create engineer, admin, or employee account)
const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'engineer', department, jobTitle, phone, isActive = true } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'A user with this email address already exists.');
  }

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
    role,
    department: department || (role === 'engineer' ? 'IT Support' : 'General'),
    jobTitle: jobTitle || '',
    phone: phone || '',
    isActive: Boolean(isActive),
  });

  res.status(201).json({
    success: true,
    message: `${role.charAt(0).toUpperCase() + role.slice(1)} account created successfully.`,
    data: { user: user.toJSON() },
  });
});

// PATCH /api/users/:id (Admin only — update role, active status, profile)
const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid user ID format.');
  }

  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  // Prevent admin from accidentally deactivating or demoting themselves
  if (user._id.toString() === req.user._id.toString()) {
    if (req.body.isActive === false) {
      throw new ApiError(400, 'You cannot deactivate your own administrator account.');
    }
    if (req.body.role && req.body.role !== 'admin') {
      throw new ApiError(400, 'You cannot remove your own administrator role.');
    }
  }

  const updatable = ['name', 'department', 'jobTitle', 'phone', 'role', 'isActive'];
  for (const field of updatable) {
    if (req.body[field] !== undefined) {
      user[field] = req.body[field];
    }
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'User updated successfully.',
    data: { user: user.toJSON() },
  });
});

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
};
