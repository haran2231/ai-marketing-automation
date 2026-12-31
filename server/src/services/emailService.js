import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export const sendOtpEmail = async (toEmail, otp) => {
  await transporter.sendMail({
    from: `"LittleKite Kids" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: "Your Verification OTP - LittleKite Kids",
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Verify your email</h2>
        <p>Use the following 6-digit OTP to complete your registration:</p>
        <h1 style="letter-spacing: 6px; color: #0d9488;">${otp}</h1>
        <p style="color: #64748b; font-size: 12px;">This code expires in 5 minutes.</p>
      </div>
    `,
  });
};