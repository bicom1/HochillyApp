const { Resend } = require("resend");
const nodemailer = require("nodemailer");

const resend = process.env.RESEND_API_KEY?.trim()
  ? new Resend(process.env.RESEND_API_KEY.trim())
  : null;

const buildOtpEmailHtml = (otp) => `
<!DOCTYPE html>
<html>
  <body style="font-family: Arial, sans-serif; background:#f7f7f7; padding:24px;">
    <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;border:1px solid #eee;">
      <h2 style="color:#D42129;margin:0 0 8px;">House of Chilly</h2>
      <p style="color:#666;margin:0 0 24px;">Password reset verification code</p>
      <div style="background:#FFF5F5;border:1px dashed #D42129;border-radius:8px;padding:20px;text-align:center;margin-bottom:24px;">
        <span style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#D42129;">${otp}</span>
      </div>
      <p style="color:#666;font-size:14px;line-height:1.6;margin:0;">
        This code expires in <strong>5 minutes</strong>. If you did not request a password reset, you can safely ignore this email.
      </p>
    </div>
  </body>
</html>
`;

const SUBJECT = "Your House of Chilly password reset code";

const sendViaResend = async (email, otp) => {
  const from =
    process.env.RESEND_FROM_EMAIL ||
    "House of Chilly <onboarding@resend.dev>";

  const { error } = await resend.emails.send({
    from,
    to: email,
    subject: SUBJECT,
    html: buildOtpEmailHtml(otp),
    text: `Your House of Chilly password reset code is ${otp}. It expires in 5 minutes.`,
  });

  if (error) {
    throw new Error(error.message || "Resend failed to send email");
  }
};

const sendViaGmail = async (email, otp) => {
  const user = process.env.EMAIL_USER?.trim();
  const pass = process.env.EMAIL_PASS?.trim();

  if (!user || !pass) {
    throw new Error(
      "Email not configured. Set RESEND_API_KEY or EMAIL_USER + EMAIL_PASS in backend/.env"
    );
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: `"House of Chilly" <${user}>`,
    to: email,
    subject: SUBJECT,
    html: buildOtpEmailHtml(otp),
    text: `Your House of Chilly password reset code is ${otp}. It expires in 5 minutes.`,
  });
};

const sendOtpEmail = async (email, otp) => {
  const hasGmail =
    process.env.EMAIL_USER?.trim() && process.env.EMAIL_PASS?.trim();
  const hasResend = !!process.env.RESEND_API_KEY?.trim();

  // Prefer Gmail when configured (no Resend account needed)
  if (hasGmail) {
    await sendViaGmail(email, otp);
    return;
  }

  if (hasResend && resend) {
    await sendViaResend(email, otp);
    return;
  }

  throw new Error(
    "Email not configured. Add EMAIL_USER + EMAIL_PASS (Gmail) or RESEND_API_KEY to backend/.env, then restart the server."
  );
};

/** Log which provider is active — call once at server startup */
const logEmailProvider = () => {
  const hasGmail =
    process.env.EMAIL_USER?.trim() && process.env.EMAIL_PASS?.trim();
  const hasResend = !!process.env.RESEND_API_KEY?.trim();
  if (hasGmail) {
    console.log(`OTP emails via Gmail (${process.env.EMAIL_USER.trim()})`);
  } else if (hasResend) {
    console.log("OTP emails via Resend");
  } else {
    console.warn("WARNING: No email provider configured in .env");
  }
};

module.exports = { sendOtpEmail, logEmailProvider };
