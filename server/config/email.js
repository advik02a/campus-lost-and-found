import nodemailer from "nodemailer";

// Logging helper
const logEmail = (action, success, error = null) => {
  const status = success ? "✓" : "✗";
  console.log(`[Email] ${status} ${action}${error ? `: ${error}` : ""}`);
};

// ==================== GMAIL SMTP TRANSPORTER (Lazy initialization) ====================
let gmailTransporter;

const getGmailTransporter = () => {
  if (!gmailTransporter) {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      throw new Error("Gmail SMTP credentials (EMAIL_USER, EMAIL_PASS) not configured");
    }
    gmailTransporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      // Fail fast instead of hanging for minutes if the SMTP port is blocked
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
    logEmail("Gmail transporter initialized", true);
  }
  return gmailTransporter;
};

// ==================== RESEND (HTTPS API) ====================
const sendWithResend = async ({ to, subject, html }) => {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY not configured");
  }

  const from = process.env.EMAIL_FROM || "Campus Lost & Found <onboarding@resend.dev>";

  const response = await fetch("https://api.resend.com/v1/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      html,
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Resend API error: ${response.status} - ${details}`);
  }

  logEmail(`Sent via Resend to ${to}`, true);
};

// ==================== SENDGRID (HTTPS API) ====================
const sendWithSendGrid = async ({ to, subject, html }) => {
  if (!process.env.SENDGRID_API_KEY) {
    throw new Error("SENDGRID_API_KEY not configured");
  }

  const from = process.env.EMAIL_FROM || "Campus Lost & Found";

  const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      personalizations: [{
        to: [{ email: to }],
        subject,
      }],
      from: {
        email: process.env.EMAIL_FROM ? process.env.EMAIL_FROM.split("<")[1]?.split(">")[0]?.trim() || process.env.EMAIL_FROM : "onboarding@resend.dev",
        name: "Campus Lost & Found",
      },
      content: [{ type: "text/html", value: html }],
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`SendGrid API error: ${response.status} - ${details}`);
  }

  logEmail(`Sent via SendGrid to ${to}`, true);
};

// ==================== GMAIL SMTP ====================
const sendWithGmail = async ({ to, subject, html }) => {
  const from = process.env.EMAIL_USER
    ? `"Campus Lost & Found" <${process.env.EMAIL_USER}>`
    : "Campus Lost & Found";

  await getGmailTransporter().sendMail({
    from,
    to,
    subject,
    html,
  });

  logEmail(`Sent via Gmail SMTP to ${to}`, true);
};

// ==================== MAIN EMAIL SENDING FUNCTION ====================
export const sendEmail = async ({ to, subject, html }) => {
  // Validate inputs
  if (!to || !subject || !html) {
    throw new Error("Invalid email parameters: to, subject, and html are required");
  }

  // Priority: Resend > SendGrid > Gmail
  // All use HTTPS - Resend/SendGrid via their APIs, Gmail via secure SMTP
  if (process.env.RESEND_API_KEY) {
    return sendWithResend({ to, subject, html });
  }

  if (process.env.SENDGRID_API_KEY) {
    return sendWithSendGrid({ to, subject, html });
  }

  // Fallback to Gmail (requires EMAIL_USER and EMAIL_PASS)
  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    return sendWithGmail({ to, subject, html });
  }

  throw new Error("No email provider configured. Set RESEND_API_KEY, SENDGRID_API_KEY, or EMAIL_USER/EMAIL_PASS");
};

export default sendEmail;