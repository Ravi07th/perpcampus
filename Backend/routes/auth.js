import express from 'express';
import User from '../models/User.js';
import { generateToken, generateEmailVerificationToken, generatePasswordResetToken } from '../utils/jwt.js';
import { protect } from '../middleware/auth.js';
import { 
  validateSignup, 
  validateSignin, 
  validatePasswordReset, 
  validateNewPassword 
} from '../middleware/validation.js';
import { sendEmail } from '../utils/email.js';

const router = express.Router();

// @desc    Register user
// @route   POST /api/auth/signup
// @access  Public
router.post('/signup', validateSignup, async (req, res) => {
  try {
    const { firstName, lastName, email, password, phone, gender, dateOfBirth } = req.body;

    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({
        status: 'error',
        message: 'User with this email already exists'
      });
    }

    // Create user
    const user = await User.create({
      firstName,
      lastName,
      email,
      password,
      phone,
      gender,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined
    });

    // Generate token
    const token = generateToken(user._id);

    // Remove password from output
    const userResponse = user.getPublicProfile();

    res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      data: {
        user: userResponse,
        token
      }
    });
  } catch (error) {
    console.error('=== SIGNUP ERROR DEBUG ===');
    console.error('Error type:', error.constructor.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    console.error('Request body:', req.body);
    
    // Check if it's a MongoDB duplicate key error
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        status: 'error',
        message: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`
      });
    }
    
    res.status(500).json({
      status: 'error',
      message: 'Error creating user',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// @desc    Login user
// @route   POST /api/auth/signin
// @access  Public
router.post('/signin', validateSignin, async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if user exists and password is correct
    const user = await User.findByEmail(email).select('+password');
    
    if (!user || !(await user.correctPassword(password, user.password))) {
      return res.status(401).json({
        status: 'error',
        message: 'Incorrect email or password'
      });
    }

    // Check if account is locked
    if (user.isLocked()) {
      return res.status(423).json({
        status: 'error',
        message: 'Account is temporarily locked due to multiple failed login attempts. Please try again later.'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        status: 'error',
        message: 'Your account has been deactivated. Please contact support.'
      });
    }

    // Reset login attempts on successful login
    await user.resetLoginAttempts();

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Fetch fresh user data to ensure we have the latest profile updates
    const freshUser = await User.findById(user._id);
    if (!freshUser) {
      throw new Error('User not found after update');
    }

    // Generate token
    const token = generateToken(user._id);

    // Remove password from output using fresh data
    const userResponse = freshUser.getPublicProfile();

    res.status(200).json({
      status: 'success',
      message: 'Login successful',
      data: {
        user: userResponse,
        token
      }
    });
  } catch (error) {
    console.error('Signin error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error during login',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
router.post('/logout', protect, async (req, res) => {
  try {
    // In a more complex implementation, you might want to blacklist the token
    // For now, we'll just return a success response
    res.status(200).json({
      status: 'success',
      message: 'Logged out successfully'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error during logout'
    });
  }
});

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    // Fetch fresh user data from database to ensure we have latest updates
    const freshUser = await User.findById(req.user._id);
    if (!freshUser) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }
    
    const user = freshUser.getPublicProfile();
    
    res.status(200).json({
      status: 'success',
      data: {
        user
      }
    });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching user data'
    });
  }
});

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
router.post('/forgot-password', validatePasswordReset, async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'No user found with this email address'
      });
    }

    // Generate reset token
    const resetToken = generatePasswordResetToken();
    const resetTokenExpiry = Date.now() + 60 * 60 * 1000; // 1 hour

    // Save reset token to user
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpire = new Date(resetTokenExpiry);
    await user.save();

    // Build reset link (frontend route or backend route)
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:8080';
    const resetLink = `${baseUrl}/reset-password/${resetToken}`;

    // Send email
    const subject = 'Reset your password';
    const html = `
      <p>Hello ${user.firstName},</p>
      <p>You requested to reset your password. Click the link below to set a new password (valid for 1 hour):</p>
      <p><a href="${resetLink}">Reset Password</a></p>
      <p>If you did not request this, you can safely ignore this email.</p>
    `;
    const text = `Hello ${user.firstName},\n\nVisit this link to reset your password (valid for 1 hour): ${resetLink}\n\nIf you did not request this, ignore this email.`;

    const { previewUrl } = await sendEmail({ to: user.email, subject, html, text });

    res.status(200).json({
      status: 'success',
      message: 'Password reset email sent successfully',
      data: {
        resetToken: process.env.NODE_ENV === 'development' ? resetToken : undefined,
        previewUrl: process.env.NODE_ENV === 'development' ? previewUrl : undefined
      }
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error sending password reset email'
    });
  }
});

// @desc    Validate reset token
// @route   GET /api/auth/validate-reset-token/:token
// @access  Public
router.get('/validate-reset-token/:token', async (req, res) => {
  try {
    const { token } = req.params;

    // Find user by reset token
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        status: 'error',
        message: 'Password reset token is invalid or has expired'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Token is valid'
    });
  } catch (error) {
    console.error('Validate reset token error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error validating reset token'
    });
  }
});

// @desc    Reset password
// @route   POST /api/auth/reset-password/:token
// @access  Public
router.post('/reset-password/:token', validateNewPassword, async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    // Find user by reset token
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        status: 'error',
        message: 'Password reset token is invalid or has expired'
      });
    }

    // Set new password
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.status(200).json({
      status: 'success',
      message: 'Password has been reset successfully'
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error resetting password'
    });
  }
});

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
router.put('/change-password', protect, validateNewPassword, async (req, res) => {
  try {
    const { currentPassword, password } = req.body;

    // Get user with password
    const user = await User.findById(req.user._id).select('+password');

    // Check current password
    if (!(await user.correctPassword(currentPassword, user.password))) {
      return res.status(400).json({
        status: 'error',
        message: 'Current password is incorrect'
      });
    }

    // Update password
    user.password = password;
    await user.save();

    res.status(200).json({
      status: 'success',
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error changing password'
    });
  }
});

// @desc    Google OAuth login/register
// @route   POST /api/auth/google
// @access  Public
router.post('/google', async (req, res) => {
  try {
    const { email, firstName, lastName, googleId, profilePicture } = req.body;

    if (!email || !firstName || !lastName || !googleId) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing required Google OAuth data'
      });
    }

    // Check if user already exists
    let user = await User.findOne({ 
      $or: [
        { email: email.toLowerCase() },
        { googleId: googleId }
      ]
    });

    if (user) {
      // Update user with latest Google data
      user.firstName = firstName;
      user.lastName = lastName;
      user.profilePicture = profilePicture || user.profilePicture;
      user.googleId = googleId;
      user.isEmailVerified = true;
      user.lastLogin = new Date();
      
      await user.save();
    } else {
      // Create new user
      user = await User.create({
        firstName,
        lastName,
        email: email.toLowerCase(),
        googleId,
        profilePicture,
        isEmailVerified: true,
        password: Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8), // Random password for Google users
        lastLogin: new Date()
      });
    }

    // Generate token
    const token = generateToken(user._id);

    // Remove password from output
    const userResponse = user.getPublicProfile();

    res.status(200).json({
      status: 'success',
      message: user.googleId ? 'Login successful' : 'Registration successful',
      data: {
        user: userResponse,
        token
      }
    });
  } catch (error) {
    console.error('Google OAuth error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error processing Google OAuth',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// @desc    Refresh token
// @route   POST /api/auth/refresh
// @access  Public
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        status: 'error',
        message: 'Refresh token is required'
      });
    }

    // Verify refresh token
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
    
    if (decoded.type !== 'refresh') {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid refresh token'
      });
    }

    // Check if user exists
    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) {
      return res.status(401).json({
        status: 'error',
        message: 'User not found or inactive'
      });
    }

    // Generate new access token
    const newToken = generateToken(user._id);

    res.status(200).json({
      status: 'success',
      data: {
        token: newToken
      }
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(401).json({
      status: 'error',
      message: 'Invalid refresh token'
    });
  }
});

export default router;
