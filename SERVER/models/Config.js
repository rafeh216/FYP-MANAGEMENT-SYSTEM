const mongoose = require('mongoose');

const configSchema = new mongoose.Schema(
  {
    interim1Weight: {
      type: Number,
      default: 20,
      min: 0,
      max: 100,
    },
    interim2Weight: {
      type: Number,
      default: 30,
      min: 0,
      max: 100,
    },
    finalWeight: {
      type: Number,
      default: 50,
      min: 0,
      max: 100,
    },
    registrationForm: {
      filename: String,
      originalName: String,
      uploadedAt: Date,
      url: String,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Config', configSchema);
