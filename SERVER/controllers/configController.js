const Config = require('../models/Config');
const fs = require('fs');
const path = require('path');

exports.getConfig = async (req, res) => {
  try {
    let config = await Config.findOne({});

    if (!config) {
      config = new Config();
      await config.save();
    }

    res.json(config);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.updateConfig = async (req, res) => {
  try {
    if (req.userRole !== 'Coordinator') {
      return res.status(403).json({ message: 'Only Coordinator can update config' });
    }

    const { interim1Weight, interim2Weight, finalWeight } = req.body;

    // Validate that weights add up to 100
    const totalWeight = (interim1Weight || 0) + (interim2Weight || 0) + (finalWeight || 0);
    if (totalWeight !== 100) {
      return res.status(400).json({ message: 'Weights must add up to 100' });
    }

    let config = await Config.findOne({});

    if (!config) {
      config = new Config({
        interim1Weight,
        interim2Weight,
        finalWeight,
      });
    } else {
      config.interim1Weight = interim1Weight || config.interim1Weight;
      config.interim2Weight = interim2Weight || config.interim2Weight;
      config.finalWeight = finalWeight || config.finalWeight;
    }

    await config.save();

    res.json({
      message: 'Config updated successfully',
      config,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.uploadRegistrationForm = async (req, res) => {
  try {
    if (req.userRole !== 'Coordinator') {
      return res.status(403).json({ message: 'Only Coordinator can upload form' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    let config = await Config.findOne({});
    if (!config) {
      config = new Config();
    }

    // Delete old form file if exists
    if (config.registrationForm && config.registrationForm.filename) {
      try {
        const oldPath = path.join(process.cwd(), 'uploads', config.registrationForm.filename);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      } catch (e) {
        console.warn('Failed to delete old form file:', e.message);
      }
    }

    // Store new form
    const fileUrl = `/uploads/${req.file.filename}`;
    config.registrationForm = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      uploadedAt: new Date(),
      url: fileUrl,
    };

    await config.save();

    res.json({
      message: 'Registration form uploaded successfully',
      form: config.registrationForm,
    });
  } catch (error) {
    console.error('Error uploading form:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.deleteRegistrationForm = async (req, res) => {
  try {
    if (req.userRole !== 'Coordinator') {
      return res.status(403).json({ message: 'Only Coordinator can delete form' });
    }

    let config = await Config.findOne({});
    if (!config || !config.registrationForm) {
      return res.status(404).json({ message: 'No registration form found' });
    }

    // Delete file from disk
    try {
      const filePath = path.join(process.cwd(), 'uploads', config.registrationForm.filename);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch (e) {
      console.warn('Failed to delete form file from disk:', e.message);
    }

    // Clear from config
    config.registrationForm = undefined;
    await config.save();

    res.json({ message: 'Registration form deleted successfully' });
  } catch (error) {
    console.error('Error deleting form:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.uploadStudentRegistration = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const fileUrl = `/uploads/${req.file.filename}`;

    res.json({
      message: 'Registration form uploaded successfully',
      url: fileUrl,
      filename: req.file.filename,
      originalName: req.file.originalname,
    });
  } catch (error) {
    console.error('Error uploading student registration:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
