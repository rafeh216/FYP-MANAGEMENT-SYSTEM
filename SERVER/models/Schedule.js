const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
    },
    stage: {
      type: String,
      enum: ['Interim1', 'Interim2', 'FinalViva', 'Defense'],
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Evaluated'],
      default: 'Pending',
    },
    date: {
      type: Date,
      required: true,
    },
    time: {
      type: String,
      required: true,
    },
    venue: {
      type: String,
      default: '-',
    },
    boardMembers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    assignment: {
      filename: String,
      originalName: String,
      uploader: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      uploadedAt: Date,
      url: String,
    },
    submissions: [
      {
        _id: { type: mongoose.Schema.Types.ObjectId, auto: true },
        filename: String,
        originalName: String,
        uploader: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        uploadedAt: Date,
        url: String,
      },
    ],
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Schedule', scheduleSchema);
