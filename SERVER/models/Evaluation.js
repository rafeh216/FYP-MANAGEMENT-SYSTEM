const mongoose = require('mongoose');

const evaluationSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
    },
    scheduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Schedule',
      required: true,
    },
    submissionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    evaluatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    stage: {
      type: String,
      // Added 'Defense' to allowed values
      enum: ['Defense', 'Interim1', 'Interim2', 'FinalViva'],
      required: true,
    },
    score: {
      type: Number,
      min: 0, // Changed from 1 to 0 to allow zero marks
      // Removed max: 5 to allow scores like 20, 50, 100 based on configuration
      required: true,
    },
    weightedScore: {
      type: Number,
      default: 0,
    },
    comments: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Evaluation', evaluationSchema);