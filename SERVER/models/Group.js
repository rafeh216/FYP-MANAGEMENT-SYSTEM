const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    abstract: {
      type: String,
      required: true,
    },
    students: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    supervisor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'DefenseApproved', 'DefenseRejected', 'Completed'],
      default: 'Pending',
    },
    currentStage: {
      type: String,
      enum: ['Registration', 'Interim1', 'Interim2', 'FinalViva', 'Completed'],
      default: 'Registration',
    },
    proposal: {
      type: String,
      default: null,
    },
    interim1: {
      type: String,
      default: null,
    },
    interim2: {
      type: String,
      default: null,
    },
    final: {
      type: String,
      default: null,
    },
    schedules: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Schedule',
      },
    ],
    publicId: {
      type: String,
      unique: true,
      index: true,
      sparse: true,
    },
    registrationForm: {
      url: String,
      filename: String,
      originalName: String,
      uploadedAt: Date,
    },
    scores: {
      Interim1: {
        score: { type: Number, min: 1, max: 5 },
        weightedScore: Number,
        comments: String,
        evaluatedAt: Date,
        evaluatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      },
      Interim2: {
        score: { type: Number, min: 1, max: 5 },
        weightedScore: Number,
        comments: String,
        evaluatedAt: Date,
        evaluatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      },
      FinalViva: {
        score: { type: Number, min: 1, max: 5 },
        weightedScore: Number,
        comments: String,
        evaluatedAt: Date,
        evaluatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Group', groupSchema);
