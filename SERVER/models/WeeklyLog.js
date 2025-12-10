const mongoose = require('mongoose');

const weeklyLogSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
    },
    weekNumber: {
      type: Number,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    accomplishments: {
      type: String,
      required: true,
    },
    challenges: {
      type: String,
      default: '',
    },
    nextSteps: {
      type: String,
      default: '',
    },
    // Who created this log (student or supervisor)
    createdBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      role: { type: String },
    },
    feedback: {
      supervisorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      message: String,
      createdAt: Date,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('WeeklyLog', weeklyLogSchema);
