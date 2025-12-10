const mongoose = require('mongoose');
const User = require('./models/User');
const dotenv = require('dotenv');

dotenv.config();

const seedDatabase = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing users
    await User.deleteMany({});
    console.log('Cleared existing users');

    // Create Coordinator
    const coordinator = new User({
      name: 'FYP Coordinator',
      email: process.env.COORDINATOR_EMAIL,
      password: process.env.COORDINATOR_PASSWORD,
      role: 'Coordinator',
      isPasswordChanged: false,
    });

    await coordinator.save();
    console.log('Coordinator created:', coordinator.email);

    console.log('\n=== Seed Data Summary ===');
    console.log('Coordinator:', process.env.COORDINATOR_EMAIL, '/', process.env.COORDINATOR_PASSWORD);

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();
