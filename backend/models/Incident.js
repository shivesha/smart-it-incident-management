const mongoose = require('mongoose');
const {
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  SLA_HOURS,
  ACTIVE_STATUSES,
} = require('../utils/constants');

const attachmentSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    filename: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema(
  {
    incidentId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: CATEGORIES,
        message: 'Invalid incident category',
      },
      index: true,
    },
    priority: {
      type: String,
      enum: {
        values: PRIORITIES,
        message: 'Invalid priority level',
      },
      default: 'Medium',
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: 'Invalid incident status',
      },
      default: 'Open',
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignedEngineer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    assignedAt: {
      type: Date,
      default: null,
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    resolutionNotes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [5000, 'Resolution notes cannot exceed 5000 characters'],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    dueDate: {
      type: Date,
      index: true,
    },
    reopenCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

incidentSchema.virtual('isOverdue').get(function computeIsOverdue() {
  if (!this.dueDate) return false;
  if (!ACTIVE_STATUSES.includes(this.status)) return false;
  return new Date() > new Date(this.dueDate);
});

incidentSchema.pre('save', function setDueDate(next) {
  if (this.isNew && !this.dueDate) {
    const hours = SLA_HOURS[this.priority] || 24;
    const base = this.createdAt ? new Date(this.createdAt) : new Date();
    this.dueDate = new Date(base.getTime() + hours * 60 * 60 * 1000);
  } else if (this.isModified('priority') && !this.isNew && ACTIVE_STATUSES.includes(this.status)) {
    const hours = SLA_HOURS[this.priority] || 24;
    const base = this.createdAt ? new Date(this.createdAt) : new Date();
    this.dueDate = new Date(base.getTime() + hours * 60 * 60 * 1000);
  }
  next();
});

incidentSchema.index({ status: 1, priority: 1, createdAt: -1 });
incidentSchema.index({ createdBy: 1, status: 1, createdAt: -1 });
incidentSchema.index({ assignedEngineer: 1, status: 1, createdAt: -1 });
incidentSchema.index({ createdAt: -1 });
incidentSchema.index({ incidentId: 'text', title: 'text', description: 'text' });

module.exports = mongoose.model('Incident', incidentSchema);
