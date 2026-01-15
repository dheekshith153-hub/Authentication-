const nodemailer = require('nodemailer');

let transporter = null;
let testAccount = null;

const initTransporter = async () => {
  if (!transporter) {
    // Create a test account automatically
    testAccount = await nodemailer.createTestAccount();
    
    console.log('=================================');
    console.log('📧 Test Email Account Created:');
    console.log('Email:', testAccount.user);
    console.log('View emails at: https://ethereal.email/messages');
    console.log('=================================');

    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  }
  return transporter;
};

const sendOTPEmail = async (email, otp) => {
  const transport = await initTransporter();

  const mailOptions = {
    from: '"Auth App" <noreply@authapp.com>',
    to: email,
    subject: 'Email Verification OTP',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #667eea;">Email Verification</h2>
        <p style="font-size: 16px;">Your OTP code is:</p>
        <div style="background: #f7fafc; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
          <span style="font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 8px;">${otp}</span>
        </div>
        <p style="color: #666;">This code will expire in 10 minutes.</p>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Email sent successfully!');
    console.log('Message ID:', info.messageId);
    
    // Get preview URL for testing
    const previewUrl = nodemailer.getTestMessageUrl(info);
    console.log('📬 Preview URL:', previewUrl);
    console.log('⚠️  Copy this URL to view the OTP email');
    
    return true;
  } catch (error) {
    console.error('❌ Email sending error:', error);
    return false;
  }
};

module.exports = { sendOTPEmail };