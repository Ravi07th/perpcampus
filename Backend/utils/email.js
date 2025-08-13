import nodemailer from 'nodemailer';

// Resend API for reliable email delivery
const sendEmailViaResend = async ({ to, subject, html }) => {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY not configured');
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || 'PrepCampus <prepcampus.info@gmail.com>',
      to: [to],
      subject,
      html,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Resend API error: ${error.message}`);
  }

  const result = await response.json();
  return { messageId: result.id, previewUrl: null };
};

// Gmail SMTP as fallback
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER || 'prepcampus.info@gmail.com',
      pass: process.env.SMTP_PASS || 'YOUR_NEW_APP_PASSWORD_HERE'
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

const sendEmail = async ({ to, subject, html }) => {
  const from = process.env.EMAIL_FROM || 'PrepCampus <prepcampus.info@gmail.com>';
  
  // Try Resend first (more reliable)
  if (process.env.RESEND_API_KEY && process.env.RESEND_API_KEY !== 're_1234567890abcdef') {
    try {
      console.log('Attempting to send email via Resend...');
      return await sendEmailViaResend({ to, subject, html });
    } catch (error) {
      console.error('Resend failed, falling back to SMTP:', error.message);
    }
  }

  // Fallback to Gmail SMTP
  try {
    console.log('Attempting to send email via Gmail SMTP...');
    const transporter = createTransporter();
    
    const emailData = {
      from,
      to,
      subject,
      html
    };

    console.log('From:', from);
    console.log('To:', to);
    console.log('Subject:', subject);
    
    const result = await transporter.sendMail(emailData);
    
    console.log('Email sent successfully!');
    console.log('Message ID:', result.messageId);
    
    return {
      success: true,
      messageId: result.messageId,
      message: 'Email sent successfully'
    };
  } catch (error) {
    console.error('Email sending failed:', error);
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

export { sendEmail };


