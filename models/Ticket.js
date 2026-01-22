const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema(
  {
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      required: [true, 'Please add a task ID'],
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Please add the user who resolved the task'],
    },
    resolutionNotes: {
      type: String,
      required: [true, 'Please add resolution notes'],
      trim: true,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
    resolvedAt: {
      type: Date,
      default: Date.now,
    },
    verifiedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
ticketSchema.index({ taskId: 1 });
ticketSchema.index({ resolvedBy: 1 });
ticketSchema.index({ verifiedBy: 1 });
ticketSchema.index({ verificationStatus: 1 });
ticketSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Ticket', ticketSchema);

