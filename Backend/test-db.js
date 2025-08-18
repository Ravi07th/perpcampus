import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';

// Load environment variables
dotenv.config({ path: './config.env' });

const testDatabase = async () => {
  try {
    console.log('=== DATABASE TEST ===');
    
    // Connect to MongoDB
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/prepcampus';
    console.log('Connecting to MongoDB:', mongoURI);
    
    await mongoose.connect(mongoURI);
    console.log('✅ MongoDB connected successfully');
    
    // Test user creation/update
    const testEmail = 'test@example.com';
    
    // Check if test user exists
    let testUser = await User.findOne({ email: testEmail });
    
    if (!testUser) {
      console.log('Creating test user...');
      testUser = await User.create({
        firstName: 'Test',
        lastName: 'User',
        email: testEmail,
        password: 'TestPassword123'
      });
      console.log('✅ Test user created');
    } else {
      console.log('✅ Test user found');
    }
    
    console.log('Current user data:', {
      firstName: testUser.firstName,
      lastName: testUser.lastName,
      email: testUser.email,
      college: testUser.college,
      degree: testUser.degree
    });
    
    // Test update
    console.log('Updating test user...');
    const updatedUser = await User.findByIdAndUpdate(
      testUser._id,
      {
        firstName: 'Updated',
        lastName: 'Name',
        college: 'Test College',
        degree: 'Test Degree'
      },
      { new: true }
    );
    
    console.log('Updated user data:', {
      firstName: updatedUser.firstName,
      lastName: updatedUser.lastName,
      college: updatedUser.college,
      degree: updatedUser.degree
    });
    
    // Test getPublicProfile
    const publicProfile = updatedUser.getPublicProfile();
    console.log('Public profile:', {
      firstName: publicProfile.firstName,
      lastName: publicProfile.lastName,
      college: publicProfile.college,
      degree: publicProfile.degree
    });
    
    console.log('✅ All tests passed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('MongoDB disconnected');
  }
};

testDatabase();
