const mongoose = require('mongoose');

const incidentHistorySchema = new mongoose.Schema(
  {
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: true,
      index: true,
    },
    previousStatus: {
      type: String,
      default: null,
    },
    newStatus: {
      type: String,
      required: true,
    },
    action: {
      type: String,
      default: 'status_change',
    },
    note: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'History note cannot exceed 1000 characters'],
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

incidentHistorySchema.index({ incident: 1, timestamp: -1 });

module.exports = mongoose.model('IncidentHistory', incidentHistorySchema);
