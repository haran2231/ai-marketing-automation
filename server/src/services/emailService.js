import nodemailer from "nodemailer";

const port = Number(process.env.EMAIL_PORT) || 465;

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || "smtp.gmail.com",
  port,
  secure: port === 465, // true for 465, false for 587
  family: 4,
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

// Helper: build status-specific subject & HTML body
const buildOrderStatusContent = (order, status) => {
  const shortId = order._id.toString().slice(-6).toUpperCase();
  const baseTotal = `₹${order.totalAmount}`;

  const map = {
    placed: {
      subject: `Order #${shortId} Confirmed — LittleKite Kids`,
      body: `<p>Thank you for your order! We have received your order <strong>#${shortId}</strong> for <strong>${baseTotal}</strong> and will start packing it soon.</p>`,
    },
    packed: {
      subject: `Order #${shortId} is Packed!`,
      body: `<p>Good news! Your order <strong>#${shortId}</strong> is packed and getting ready for dispatch.</p><p><em>Note: Orders can no longer be cancelled once packed.</em></p>`,
    },
    dispatched: {
      subject: `Order #${shortId} Dispatched — Tracking Info`,
      body: `<p>Your order <strong>#${shortId}</strong> has been dispatched!</p>
             <p><strong>Courier:</strong> ${order.dispatchDetails?.courierName || "N/A"}<br/>
             <strong>Tracking No.:</strong> ${order.dispatchDetails?.trackingNumber || "N/A"}
             ${order.dispatchDetails?.receiptUrl ? `<br/><a href="${order.dispatchDetails.receiptUrl}">View Receipt</a>` : ""}</p>`,
    },
    delivered: {
      subject: `Order #${shortId} Delivered`,
      body: `<p>Your order <strong>#${shortId}</strong> has been delivered. We hope your little one loves it!</p><p>Need a return? You can request one from your Orders page.</p>`,
    },
    cancelled: {
      subject: `Order #${shortId} Cancelled`,
      body: `<p>Your order <strong>#${shortId}</strong> (${baseTotal}) has been cancelled as requested.</p>`,
    },
    return_requested: {
      subject: `Return Requested for Order #${shortId}`,
      body: `<p>We received your return request for order <strong>#${shortId}</strong>.</p><p>Please dispatch the parcel and submit the courier receipt details on your Orders page.</p>`,
    },
    return_dispatched: {
      subject: `Return Parcel Noted for Order #${shortId}`,
      body: `<p>Thanks for sharing your return courier details (<strong>${order.returnDetails?.courierName || ""}</strong> / <strong>${order.returnDetails?.trackingNumber || ""}</strong>). We will notify you once we receive it.</p>`,
    },
    return_received: {
      subject: `Return Received for Order #${shortId}`,
      body: `<p>We have received your returned parcel for order <strong>#${shortId}</strong>. Your refund will be processed shortly.</p>`,
    },
    refunded: {
      subject: `Refund Processed for Order #${shortId}`,
      body: `<p>Your refund of <strong>₹${order.refundDetails?.amount || order.totalAmount}</strong> for order <strong>#${shortId}</strong> has been processed!</p>
             <p><strong>Reference ID:</strong> ${order.refundDetails?.referenceId || "N/A"}</p>`,
    },
  };

  return map[status] || null;
};

// Safe fire-and-forget order status email
export const sendOrderStatusEmail = async (userEmail, userName, order, status) => {
  try {
    if (!userEmail) return;
    const content = buildOrderStatusContent(order, status);
    if (!content) return;

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: userEmail,
      subject: content.subject,
      html: `
        <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 560px; margin: auto;">
          <h2 style="color: #0d9488;">LittleKite Kids</h2>
          <p>Hi ${userName || "Customer"},</p>
          ${content.body}
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
          <p style="font-size: 12px; color: #64748b;">Thank you for shopping with LittleKite Kids.</p>
        </div>
      `,
    });
  } catch (err) {
    console.error("Order status email failed:", err.message);
  }
};

// Birthday wish email
export const sendBirthdayWishEmail = async (userEmail, userName) => {
  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: userEmail,
    subject: `Happy Birthday, ${userName}! — LittleKite Kids`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 560px; margin: auto;">
        <h2 style="color: #0d9488;">Happy Birthday, ${userName}! 🎉</h2>
        <p>Wishing you a joyful birthday filled with smiles and laughter from all of us at <strong>LittleKite Kids</strong>!</p>
        <p>Check out our latest festive and casual collections anytime you're ready to celebrate.</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="font-size: 12px; color: #64748b;">Warm wishes, Team LittleKite Kids</p>
      </div>
    `,
  });
};

// Generic email sender (used by Journey Builder & automations)
export const sendEmail = async ({ to, subject, html }) => {
  const isFullHtml =
    html?.trim().startsWith("<!doctype") ||
    html?.trim().startsWith("<html");

  await transporter.sendMail({
    from: `"LittleKite Kids" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html: isFullHtml
      ? html
      : `
        <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 560px; margin: auto;">
          <h2 style="color: #0d9488;">LittleKite Kids</h2>
          ${html}
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
          <p style="font-size: 12px; color: #64748b;">Thank you for shopping with LittleKite Kids.</p>
        </div>
      `,
  });
};