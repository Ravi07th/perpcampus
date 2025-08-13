import express from 'express';
import { body, validationResult } from 'express-validator';
import { sendEmail } from '../utils/email.js';

const router = express.Router();

// @desc    Test email functionality
// @route   GET /api/contact/test
// @access  Public
router.get('/test', async (req, res) => {
  try {
    await sendEmail({
      to: 'prepcampus.info@gmail.com',
      subject: 'Test Email',
      html: '<h1>Test Email</h1><p>This is a test email to verify the email functionality.</p>'
    });
    
    res.status(200).json({
      status: 'success',
      message: 'Test email sent successfully!'
    });
  } catch (error) {
    console.error('Test email error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to send test email',
      error: error.message
    });
  }
});

// @desc    Send contact form message
// @route   POST /api/contact
// @access  Public
router.post('/', [
  body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters long'),
  body('email').isEmail().withMessage('Please provide a valid email address'),
  body('subject').trim().isLength({ min: 5 }).withMessage('Subject must be at least 5 characters long'),
  body('category').notEmpty().withMessage('Please select a category'),
  body('message').trim().isLength({ min: 10 }).withMessage('Message must be at least 10 characters long'),
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { name, email, phone, subject, category, message } = req.body;

    // Email content for admin
    const adminEmailContent = `
      <h2>New Contact Form Submission</h2>
      <p><strong>Name:</strong> ${name}</p>
      <p><strong>Email:</strong> ${email}</p>
      <p><strong>Phone:</strong> ${phone || 'Not provided'}</p>
      <p><strong>Category:</strong> ${category}</p>
      <p><strong>Subject:</strong> ${subject}</p>
      <p><strong>Message:</strong></p>
      <p>${message}</p>
      <hr>
      <p><em>This message was sent from the contact form on your website.</em></p>
    `;

    // Email content for user (confirmation)
    const userEmailContent = `
      <h2>Thank you for contacting us!</h2>
      <p>Dear ${name},</p>
      <p>We have received your message and will get back to you within 24 hours.</p>
      <p><strong>Your message details:</strong></p>
      <p><strong>Subject:</strong> ${subject}</p>
      <p><strong>Category:</strong> ${category}</p>
      <p><strong>Message:</strong> ${message}</p>
      <hr>
      <p>If you have any urgent questions, please feel free to reach out to us at:</p>
      <ul>
        <li>WhatsApp: +91 9477105023</li>
        <li>Email: prepcampus.info@gmail.com</li>
      </ul>
      <p>Best regards,<br>The PrepCampus Team</p>
    `;

    console.log('Attempting to send emails...');
    console.log('Admin email to: prepcampus.info@gmail.com');
    console.log('User email to:', email);

    // Send email to admin
    const adminResult = await sendEmail({
      to: 'prepcampus.info@gmail.com',
      subject: `New Contact Form: ${subject}`,
      html: adminEmailContent
    });
    console.log('Admin email result:', adminResult);

    // Send confirmation email to user
    const userResult = await sendEmail({
      to: email,
      subject: 'Thank you for contacting PrepCampus',
      html: userEmailContent
    });
    console.log('User email result:', userResult);

    res.status(200).json({
      status: 'success',
      message: 'Message sent successfully! We\'ll get back to you soon.'
    });

  } catch (error) {
    console.error('Contact form error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to send message. Please try again later.',
      error: error.message
    });
  }
});

export default router;
