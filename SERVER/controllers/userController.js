const User = require('../models/User');
const Group = require('../models/Group');

exports.createUser = async (req, res) => {
  try {
    // Only Coordinator can create users
    if (req.userRole !== 'Coordinator') {
      return res.status(403).json({ message: 'Only Coordinator can create users' });
    }

    const { name, email, password, role } = req.body;

    // Validate required fields
    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'All fields are required (name, email, password, role)' });
    }

    // Validate role
    const validRoles = ['Coordinator', 'Student', 'Supervisor', 'BoardMember', 'External'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ message: `Invalid role. Must be one of: ${validRoles.join(', ')}` });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    // Generate binding code for students only
    let bindingCode = null;
    if (role === 'Student') {
      // Generate unique binding code
      let isUnique = false;
      while (!isUnique) {
        bindingCode = Math.random().toString(36).substring(2, 11).toUpperCase();
        const existingCode = await User.findOne({ bindingCode });
        if (!existingCode) {
          isUnique = true;
        }
      }
    }

    const newUser = new User({
      name,
      email: email.toLowerCase(),
      password,
      role,
      ...(role === 'Student' && { bindingCode }),
      isPasswordChanged: false,
    });

    await newUser.save();

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        bindingCode: newUser.bindingCode,
      },
    });
  } catch (error) {
    console.error('Error creating user:', error);
    
    // Check for duplicate key error
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({ message: `${field} already exists` });
    }

    res.status(500).json({ 
      message: 'Server error creating user', 
      error: error.message 
    });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    // Only Coordinator can view all users
    if (req.userRole !== 'Coordinator') {
      return res.status(403).json({ message: 'Only Coordinator can view users' });
    }

    const { role } = req.query;
    const query = role ? { role } : {};
    const users = await User.find(query);

    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getAvailableSupervisors = async (req, res) => {
  try {
    // Get all supervisors
    const supervisors = await User.find({ role: 'Supervisor' });

    // For each supervisor, count their bonded groups (excluding only Rejected groups)
    const availableSupervisors = [];

    for (const supervisor of supervisors) {
      // Count all groups except Rejected status - even DefenseRejected groups keep the bond
      const groupCount = await Group.countDocuments({
        supervisor: supervisor._id,
        status: { $in: ['Pending', 'Approved', 'DefenseApproved', 'DefenseRejected', 'Completed'] },
      });

      // Only add if they have less than 2 groups
      if (groupCount < 2) {
        availableSupervisors.push({
          id: supervisor._id,
          name: supervisor.name,
          email: supervisor.email,
          activeGroups: groupCount,
          availableSlots: 2 - groupCount,
        });
      }
    }

    res.json(availableSupervisors);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const bcrypt = require('bcryptjs');

exports.deleteUser = async (req, res) => {
  try {
    if (req.userRole !== 'Coordinator') {
      return res.status(403).json({ message: 'Only Coordinator can delete users' });
    }

    const { userId } = req.params;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const Notification = require('../models/Notification');
    const Schedule = require('../models/Schedule');

    // Remove student from groups or unset supervisor
    if (user.role === 'Student') {
      // Find all groups with this student
      const studentGroups = await Group.find({ students: user._id });
      
      // Delete all schedules associated with these groups
      for (const group of studentGroups) {
        await Schedule.deleteMany({ groupId: group._id });
      }
      
      // Remove student from groups
      await Group.updateMany({ students: user._id }, { $pull: { students: user._id } });
      
      // Remove empty groups created only by that student
      const emptyGroups = await Group.find({ students: { $size: 0 } });
      for (const g of emptyGroups) {
        await Schedule.deleteMany({ groupId: g._id });
        await Group.findByIdAndDelete(g._id);
      }
    } else if (user.role === 'Supervisor') {
      // Find all groups with this supervisor
      const supervisorGroups = await Group.find({ supervisor: user._id });
      
      // Delete all schedules associated with these groups
      for (const group of supervisorGroups) {
        await Schedule.deleteMany({ groupId: group._id });
      }
      
      // Unset supervisor from groups
      await Group.updateMany({ supervisor: user._id }, { $unset: { supervisor: '' } });
    }

    // Remove user's notifications
    await Notification.deleteMany({ userId: user._id });

    // Hard delete: completely remove user from database
    await User.findByIdAndDelete(userId);

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
