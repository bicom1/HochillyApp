const { Resend } = require("resend");
const nodemailer = require("nodemailer");

const resend = process.env.RESEND_API_KEY?.trim()
  ? new Resend(process.env.RESEND_API_KEY.trim())
  : null;

const BRAND_FROM_NAME = "House of Chilly";
const REPLY_TO =
  process.env.EMAIL_REPLY_TO?.trim() || "info@houseofchilli.pk";

const getResendFrom = () =>
  process.env.RESEND_FROM_EMAIL?.trim() ||
  `${BRAND_FROM_NAME} <${REPLY_TO}>`;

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
      <p style="color:#999;font-size:12px;margin-top:20px;">Questions? Reply to ${REPLY_TO}</p>
    </div>
  </body>
</html>
`;

const buildSimpleEmailHtml = ({ title, body }) => `
<!DOCTYPE html>
<html>
  <body style="font-family: Arial, sans-serif; background:#f7f7f7; padding:24px;">
    <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;border:1px solid #eee;">
      <h2 style="color:#D42129;margin:0 0 8px;">House of Chilly</h2>
      <h3 style="color:#333;margin:0 0 12px;">${title}</h3>
      <p style="color:#666;font-size:14px;line-height:1.6;margin:0;">${body}</p>
      <p style="color:#999;font-size:12px;margin-top:24px;">House of Chilly · ${REPLY_TO}</p>
    </div>
  </body>
</html>
`;

const getTransporter = () => {
  const user = process.env.EMAIL_USER?.trim();
  const pass = process.env.EMAIL_PASS?.trim();
  if (!user || !pass) return null;
  return {
    transporter: nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
    }),
    user,
  };
};

const friendlyResendError = (message) => {
  const msg = String(message || "");
  if (/not verified|only send testing emails|verify a domain/i.test(msg)) {
    return (
      "Cannot email this address yet: verify houseofchilli.pk in Resend " +
      "(https://resend.com/domains → Verify). Until then OTP only works for your Resend account email."
    );
  }
  return msg || "Failed to send email";
};

const sendViaResend = async ({ to, subject, html, text }) => {
  if (!resend) {
    throw new Error("Resend is not configured (missing RESEND_API_KEY)");
  }

  // Verified domain houseofchilli.pk — OTP works for every customer email
  const { data, error } = await resend.emails.send({
    from: getResendFrom(),
    to: Array.isArray(to) ? to : [to],
    reply_to: REPLY_TO,
    subject,
    html,
    text,
  });

  if (error) {
    const err = new Error(friendlyResendError(error.message));
    err.resendError = error;
    throw err;
  }

  return data;
};

const sendViaGmail = async ({ to, subject, html, text }) => {
  const gmail = getTransporter();
  if (!gmail) {
    throw new Error(
      "Email not configured. Set RESEND_API_KEY in backend/.env"
    );
  }

  await gmail.transporter.sendMail({
    from: `"${BRAND_FROM_NAME}" <${gmail.user}>`,
    replyTo: REPLY_TO,
    to,
    subject,
    html,
    text,
  });
};

/**
 * Resend only when API key is set — never fall back to broken Gmail
 * (that caused 535 BadCredentials and hid the real domain issue).
 */
const sendMail = async (payload) => {
  const hasResend = !!process.env.RESEND_API_KEY?.trim() && !!resend;

  if (hasResend) {
    await sendViaResend(payload);
    return { provider: "resend" };
  }

  const hasGmail =
    process.env.EMAIL_USER?.trim() && process.env.EMAIL_PASS?.trim();
  if (hasGmail) {
    await sendViaGmail(payload);
    return { provider: "gmail" };
  }

  throw new Error(
    "Email not configured. Add RESEND_API_KEY to backend/.env and verify houseofchilli.pk in Resend."
  );
};

const sendOtpEmail = async (email, otp) => {
  await sendMail({
    to: email,
    subject: "Your House of Chilly password reset code",
    html: buildOtpEmailHtml(otp),
    text: `Your House of Chilly password reset code is ${otp}. It expires in 5 minutes. Reply to ${REPLY_TO} if you need help.`,
  });
};

const sendProfileEmail = async (email, { type = "welcome", name = "" } = {}) => {
  const templates = {
    welcome: {
      title: "Welcome to House of Chilly!",
      body: `Hi ${name || "there"}, your account is ready. You can order food, track deliveries, and manage your profile in the app. We're glad you're here!`,
      subject: "Welcome to House of Chilly",
    },
    profile_updated: {
      title: "Profile updated",
      body: `Hi ${name || "there"}, your profile details were updated successfully. If you did not make this change, contact us at ${REPLY_TO}.`,
      subject: "Your House of Chilly profile was updated",
    },
    email_enabled: {
      title: "Email notifications enabled",
      body: `Hi ${name || "there"}, you will now receive profile and order-related email updates from House of Chilly.`,
      subject: "Email notifications enabled — House of Chilly",
    },
    password_changed: {
      title: "Password updated",
      body: `Hi ${name || "there"}, your House of Chilly password was changed successfully. If this wasn't you, contact ${REPLY_TO} immediately.`,
      subject: "Your password was changed — House of Chilly",
    },
  };

  const t = templates[type] || templates.welcome;
  await sendMail({
    to: email,
    subject: t.subject,
    html: buildSimpleEmailHtml({ title: t.title, body: t.body }),
    text: `${t.title}\n\n${t.body}`,
  });
};

const sendOrderStatusEmail = async (
  email,
  { title, body, orderRef = "", status = "" } = {}
) => {
  if (!email || !title || !body) {
    throw new Error("email, title, and body are required for order emails");
  }

  const subject = orderRef
    ? `${title} — ${orderRef}`
    : `${title} — House of Chilly`;

  await sendMail({
    to: email,
    subject,
    html: buildSimpleEmailHtml({
      title,
      body: `${body}${status ? `<br/><br/><span style="color:#999;font-size:12px;">Status: ${status}</span>` : ""}`,
    }),
    text: `${title}\n\n${body}${orderRef ? `\nOrder: ${orderRef}` : ""}`,
  });
};

/** Log Resend domain status so it's obvious why other emails fail */
const checkResendDomain = async () => {
  if (!resend) return;
  try {
    const { data, error } = await resend.domains.list();
    if (error) {
      console.warn("[mail] Could not list Resend domains:", error.message);
      return;
    }
    const domains = data?.data || data || [];
    const list = Array.isArray(domains) ? domains : [];
    if (!list.length) {
      console.warn(
        "[mail] No domains in Resend. Add houseofchilli.pk at https://resend.com/domains"
      );
      return;
    }
    for (const d of list) {
      const name = d.name || d.domain || "?";
      const status = d.status || d.region || "unknown";
      console.log(`[mail] Resend domain: ${name} → ${status}`);
      if (String(name).includes("houseofchilli") && status !== "verified") {
        console.warn(
          "[mail] houseofchilli.pk is NOT verified. OTP to other emails will fail until you click Verify in Resend Domains."
        );
      }
    }
  } catch (e) {
    console.warn("[mail] Domain check skipped:", e.message);
  }
};

const logEmailProvider = () => {
  const hasResend = !!process.env.RESEND_API_KEY?.trim();
  const hasGmail =
    process.env.EMAIL_USER?.trim() && process.env.EMAIL_PASS?.trim();

  if (hasResend) {
    console.log(
      `Emails via Resend · from ${getResendFrom()} · reply-to ${REPLY_TO}`
    );
    checkResendDomain();
  } else if (hasGmail) {
    console.log(
      `Emails via Gmail (${process.env.EMAIL_USER.trim()}) · reply-to ${REPLY_TO}`
    );
  } else {
    console.warn("WARNING: No email provider configured in .env");
  }

  if (hasResend && hasGmail) {
    console.warn(
      "[mail] EMAIL_USER/PASS are set but ignored while RESEND_API_KEY is present (avoids Gmail 535 errors)."
    );
  }
};

module.exports = {
  sendOtpEmail,
  sendProfileEmail,
  sendOrderStatusEmail,
  logEmailProvider,
};
