const Incident = require('../models/Incident');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const {
  ACTIVE_STATUSES,
  CATEGORIES,
  PRIORITIES,
  STATUSES,
} = require('../utils/constants');

const buildMonthlyLabels = (months = 6) => {
  const now = new Date();
  const list = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
    list.push({ key, label, created: 0, resolved: 0 });
  }
  return list;
};

// GET /api/analytics/dashboard
const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const role = req.user.role;
  const now = new Date();

  const matchScope =
    role === 'employee'
      ? { createdBy: req.user._id }
      : role === 'engineer'
        ? { assignedEngineer: req.user._id }
        : {};

  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
    statusAgg,
    priorityAgg,
    categoryAgg,
    monthlyCreatedAgg,
    monthlyResolvedAgg,
    overdueCount,
    recentIncidents,
    overdueIncidents,
  ] = await Promise.all([
    Incident.aggregate([
      { $match: matchScope },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Incident.aggregate([
      { $match: matchScope },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Incident.aggregate([
      { $match: matchScope },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Incident.aggregate([
      { $match: { ...matchScope, createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    Incident.aggregate([
      {
        $match: {
          ...matchScope,
          resolvedAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: { year: { $year: '$resolvedAt' }, month: { $month: '$resolvedAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    Incident.countDocuments({
      ...matchScope,
      status: { $in: ACTIVE_STATUSES },
      dueDate: { $lt: now },
    }),
    Incident.find(matchScope)
      .populate('createdBy', 'name email department')
      .populate('assignedEngineer', 'name email department')
      .sort({ createdAt: -1 })
      .limit(6),
    Incident.find({
      ...matchScope,
      status: { $in: ACTIVE_STATUSES },
      dueDate: { $lt: now },
    })
      .populate('createdBy', 'name email')
      .populate('assignedEngineer', 'name email')
      .sort({ dueDate: 1 })
      .limit(5),
  ]);

  const statusMap = Object.fromEntries(statusAgg.map((s) => [s._id, s.count]));
  const priorityMap = Object.fromEntries(priorityAgg.map((p) => [p._id, p.count]));
  const categoryMap = Object.fromEntries(categoryAgg.map((c) => [c._id, c.count]));

  const totalIncidents = STATUSES.reduce((acc, s) => acc + (statusMap[s] || 0), 0);

  const summary = {
    totalIncidents,
    openIncidents: statusMap.Open || 0,
    assignedIncidents: statusMap.Assigned || 0,
    inProgressIncidents: statusMap['In Progress'] || 0,
    resolvedIncidents: (statusMap.Resolved || 0),
    closedIncidents: statusMap.Closed || 0,
    reopenedIncidents: statusMap.Reopened || 0,
    resolvedOrClosed: (statusMap.Resolved || 0) + (statusMap.Closed || 0),
    pendingIncidents: (statusMap.Open || 0) + (statusMap.Assigned || 0) + (statusMap.Reopened || 0),
    criticalIncidents: priorityMap.Critical || 0,
    overdueIncidents: overdueCount,
  };

  const monthly = buildMonthlyLabels(6);
  const monthIndex = new Map(monthly.map((m) => [m.key, m]));

  for (const row of monthlyCreatedAgg) {
    const key = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
    if (monthIndex.has(key)) monthIndex.get(key).created = row.count;
  }
  for (const row of monthlyResolvedAgg) {
    const key = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
    if (monthIndex.has(key)) monthIndex.get(key).resolved = row.count;
  }

  const byStatus = STATUSES.map((name) => ({
    name,
    value: statusMap[name] || 0,
  }));

  const byPriority = PRIORITIES.map((name) => ({
    name,
    value: priorityMap[name] || 0,
  }));

  const byCategory = CATEGORIES.map((name) => ({
    name,
    value: categoryMap[name] || 0,
  })).sort((a, b) => b.value - a.value);

  // Admin-only organization counts & engineer workload
  let userStats = null;
  let engineerWorkload = [];

  if (role === 'admin') {
    const [totalEmployees, totalEngineers, totalAdmins, engineers, workloadAgg] =
      await Promise.all([
        User.countDocuments({ role: 'employee' }),
        User.countDocuments({ role: 'engineer' }),
        User.countDocuments({ role: 'admin' }),
        User.find({ role: 'engineer' })
          .select('name email department isActive')
          .sort({ name: 1 })
          .lean(),
        Incident.aggregate([
          { $match: { assignedEngineer: { $ne: null } } },
          {
            $group: {
              _id: '$assignedEngineer',
              assigned: {
                $sum: { $cond: [{ $in: ['$status', ['Assigned', 'Reopened']] }, 1, 0] },
              },
              inProgress: {
                $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
              },
              resolved: {
                $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0] },
              },
              total: { $sum: 1 },
            },
          },
        ]),
      ]);

    userStats = {
      totalEmployees,
      totalEngineers,
      totalAdmins,
      totalUsers: totalEmployees + totalEngineers + totalAdmins,
    };

    const loadMap = new Map(workloadAgg.map((w) => [w._id.toString(), w]));
    engineerWorkload = engineers.map((eng) => {
      const stats = loadMap.get(eng._id.toString()) || {
        assigned: 0,
        inProgress: 0,
        resolved: 0,
        total: 0,
      };
      return {
        id: eng._id,
        name: eng.name,
        shortName: eng.name.split(' ')[0],
        department: eng.department,
        isActive: eng.isActive,
        assigned: stats.assigned,
        inProgress: stats.inProgress,
        resolved: stats.resolved,
        active: stats.assigned + stats.inProgress,
        total: stats.total,
      };
    });
  }

  // Average resolution time in hours (for resolved/closed incidents with resolvedAt)
  const avgResolutionAgg = await Incident.aggregate([
    {
      $match: {
        ...matchScope,
        resolvedAt: { $ne: null },
      },
    },
    {
      $project: {
        durationHours: {
          $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 1000 * 60 * 60],
        },
      },
    },
    {
      $group: {
        _id: null,
        avgHours: { $avg: '$durationHours' },
      },
    },
  ]);

  const avgResolutionHours = avgResolutionAgg[0]?.avgHours
    ? Number(avgResolutionAgg[0].avgHours.toFixed(1))
    : 0;

  res.status(200).json({
    success: true,
    data: {
      summary: {
        ...summary,
        avgResolutionHours,
        ...(userStats || {}),
      },
      charts: {
        byStatus,
        byPriority,
        byCategory,
        monthlyTrends: monthly,
        engineerWorkload,
      },
      recentIncidents: recentIncidents.map((i) => i.toJSON()),
      overdueIncidents: overdueIncidents.map((i) => i.toJSON()),
    },
  });
});

module.exports = { getDashboardAnalytics };
