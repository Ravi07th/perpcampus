import express from 'express';
import User from '../models/User.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { validateProfileUpdate } from '../middleware/validation.js';

const router = express.Router();

// @desc    Get user profile
// @route   GET /api/user/profile
// @access  Private
router.get('/profile', protect, async (req, res) => {
  try {
    const user = req.user.getPublicProfile();
    
    res.status(200).json({
      status: 'success',
      data: {
        user
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching profile'
    });
  }
});

// @desc    Update user profile
// @route   PUT /api/user/profile
// @access  Private
router.put('/profile', protect, validateProfileUpdate, async (req, res) => {
  try {
    console.log('=== BACKEND PROFILE UPDATE DEBUG ===');
    console.log('Request body:', req.body);
    console.log('User ID:', req.user._id);
    
    // Sanitize and selectively build update fields
    const {
      firstName,
      lastName,
      phone,
      gender,
      dateOfBirth,
      college,
      degree
    } = req.body;

    const updateFields = {};
    const addIfPresent = (key, value) => {
      if (value !== undefined && value !== '') {
        updateFields[key] = value;
      }
    };

    addIfPresent('firstName', firstName && String(firstName).trim());
    addIfPresent('lastName', lastName && String(lastName).trim());
    addIfPresent('phone', phone && String(phone).trim());
    addIfPresent('gender', gender && String(gender).trim());
    if (dateOfBirth && dateOfBirth !== '') {
      updateFields.dateOfBirth = new Date(dateOfBirth);
    }
    addIfPresent('college', college && String(college).trim());
    addIfPresent('degree', degree && String(degree).trim());
    
    console.log('=== DATABASE UPDATE DEBUG ===');
    console.log('Fields being updated:', updateFields);
    console.log('User ID:', req.user._id);
    
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      updateFields,
      {
        new: true,
        runValidators: true
      }
    );

    console.log('=== DATABASE UPDATE DEBUG ===');
    console.log('Fields being updated:', { firstName, lastName, phone, gender, dateOfBirth, college, degree });
    console.log('Updated user from database:', updatedUser);

    if (!updatedUser) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    const userResponse = updatedUser.getPublicProfile();
    
    console.log('=== RESPONSE DEBUG ===');
    console.log('Raw updated user:', updatedUser);
    console.log('Public profile response:', userResponse);
    console.log('firstName in response:', userResponse.firstName);
    console.log('lastName in response:', userResponse.lastName);

    res.status(200).json({
      status: 'success',
      message: 'Profile updated successfully',
      data: {
        user: userResponse
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error updating profile'
    });
  }
});

// @desc    Test profile update endpoint
// @route   POST /api/user/test-update
// @access  Private
router.post('/test-update', protect, async (req, res) => {
  try {
    console.log('=== TEST UPDATE DEBUG ===');
    console.log('Request body:', req.body);
    console.log('User ID:', req.user._id);
    
    const testData = {
      firstName: 'Test',
      lastName: 'User',
      phone: '1234567890'
    };

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      testData,
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    const userResponse = updatedUser.getPublicProfile();
    
    console.log('Test updated user:', userResponse);

    res.status(200).json({
      status: 'success',
      message: 'Test update successful',
      data: {
        user: userResponse
      }
    });
  } catch (error) {
    console.error('Test update error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error in test update'
    });
  }
});

// @desc    Upload profile picture
// @route   POST /api/user/profile-picture
// @access  Private
router.post('/profile-picture', protect, async (req, res) => {
  try {
    const { profilePicture } = req.body;

    if (!profilePicture) {
      return res.status(400).json({
        status: 'error',
        message: 'Profile picture is required'
      });
    }

    // In a real application, you would upload the image to a cloud service
    // For now, we'll just save the URL
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { profilePicture },
      { new: true }
    );

    const userResponse = updatedUser.getPublicProfile();

    res.status(200).json({
      status: 'success',
      message: 'Profile picture updated successfully',
      data: {
        user: userResponse
      }
    });
  } catch (error) {
    console.error('Upload profile picture error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error uploading profile picture'
    });
  }
});

// @desc    Delete user account
// @route   DELETE /api/user/account
// @access  Private
router.delete('/account', protect, async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        status: 'error',
        message: 'Password is required to delete account'
      });
    }

    // Get user with password
    const user = await User.findById(req.user._id).select('+password');

    // Check password
    if (!(await user.correctPassword(password, user.password))) {
      return res.status(400).json({
        status: 'error',
        message: 'Password is incorrect'
      });
    }

    // Delete user
    await User.findByIdAndDelete(req.user._id);

    res.status(200).json({
      status: 'success',
      message: 'Account deleted successfully'
    });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error deleting account'
    });
  }
});

// @desc    Check current user data in database
// @route   GET /api/user/check-data
// @access  Private
router.get('/check-data', protect, async (req, res) => {
  try {
    console.log('=== CHECK USER DATA DEBUG ===');
    console.log('User ID:', req.user._id);
    
    // Get fresh data from database
    const freshUser = await User.findById(req.user._id);
    
    if (!freshUser) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    const userResponse = freshUser.getPublicProfile();
    
    console.log('Fresh user data from DB:', userResponse);
    console.log('firstName in DB:', freshUser.firstName);
    console.log('lastName in DB:', freshUser.lastName);
    console.log('college in DB:', freshUser.college);
    console.log('degree in DB:', freshUser.degree);

    res.status(200).json({
      status: 'success',
      message: 'User data retrieved',
      data: {
        user: userResponse
      }
    });
  } catch (error) {
    console.error('Check data error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error checking user data'
    });
  }
});

// @desc    Get all users (Admin only)
// @route   GET /api/user/all
// @access  Private/Admin
router.get('/all', protect, restrictTo('admin'), async (req, res) => {
  try {
    const users = await User.find({}).select('-password');
    
    res.status(200).json({
      status: 'success',
      results: users.length,
      data: {
        users
      }
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching users'
    });
  }
});

// @desc    Get user by ID (Admin only)
// @route   GET /api/user/:id
// @access  Private/Admin
router.get('/:id', protect, restrictTo('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        user
      }
    });
  } catch (error) {
    console.error('Get user by ID error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching user'
    });
  }
});

// @desc    Update user by ID (Admin only)
// @route   PUT /api/user/:id
// @access  Private/Admin
router.put('/:id', protect, restrictTo('admin'), async (req, res) => {
  try {
    const { isActive, role, isEmailVerified, isPhoneVerified } = req.body;

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      {
        isActive,
        role,
        isEmailVerified,
        isPhoneVerified
      },
      {
        new: true,
        runValidators: true
      }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'User updated successfully',
      data: {
        user: updatedUser
      }
    });
  } catch (error) {
    console.error('Update user by ID error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error updating user'
    });
  }
});

// @desc    Delete user by ID (Admin only)
// @route   DELETE /api/user/:id
// @access  Private/Admin
router.delete('/:id', protect, restrictTo('admin'), async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Delete user by ID error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error deleting user'
    });
  }
});

export default router;
