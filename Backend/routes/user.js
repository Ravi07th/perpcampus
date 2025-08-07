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
    const { firstName, lastName, phone, gender, dateOfBirth } = req.body;

    // Update user
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        firstName,
        lastName,
        phone,
        gender,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined
      },
      {
        new: true,
        runValidators: true
      }
    );

    const userResponse = updatedUser.getPublicProfile();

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
