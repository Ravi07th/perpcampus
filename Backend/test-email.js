import dotenv from 'dotenv';
import { sendEmail } from './utils/email.js';

// Load environment variables
dotenv.config({ path: './config.env' });

console.log('=== EMAIL CONFIGURATION DEBUG ===');
console.log('SMTP_HOST:', process.env.SMTP_HOST);
console.log('SMTP_PORT:', process.env.SMTP_PORT);
console.log('SMTP_USER:', process.env.SMTP_USER);
console.log('SMTP_PASS set:', !!process.env.SMTP_PASS);
console.log('RESEND_API_KEY set:', !!process.env.RESEND_API_KEY);
console.log('EMAIL_FROM:', process.env.EMAIL_FROM);
console.log('================================');

async function testEmail() {
  try {
    console.log('Sending test email to: prepcampus.info@gmail.com');
    
    const result = await sendEmail({
      to: 'prepcampus.info@gmail.com',
      subject: 'Test Email from PrepCampus',
      html: `
        <h1>Test Email</h1>
        <p>This is a test email to verify the email functionality.</p>
        <p>If you receive this, the email system is working correctly!</p>
        <p>Sent at: ${new Date().toISOString()}</p>
      `
    });
    
    console.log('Email sent successfully!');
    console.log('Result:', result);
  } catch (error) {
    console.error('Email test failed:', error);
  }
}

testEmail(); 