require("dotenv").config({ path: require("path").resolve(__dirname, ".env") });
const nodemailer = require("nodemailer");

const verifyResendApi = async () => {
  const key = process.env.SMTP_PASS;
  if (!key?.startsWith("re_")) return { provider: "resend-api", configured: false };

  const response = await fetch("https://api.resend.com/domains", {
    headers: { Authorization: `Bearer ${key}` },
  });

  let data = null;
  try { data = await response.json(); } catch {}

  return {
    provider: "resend-api",
    configured: true,
    authenticated: response.status !== 401 && response.status !== 403,
    status: response.status,
  };
};

const verifySmtp = async () => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return { provider: "smtp", configured: false };
  }

  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === "true";
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    requireTLS: !secure,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    tls: { rejectUnauthorized: true },
  });

  try {
    await transporter.verify();
    return { provider: "smtp", configured: true, authenticated: true, port };
  } catch (error) {
    return {
      provider: "smtp",
      configured: true,
      authenticated: false,
      port,
      code: error?.code,
      command: error?.command,
      stage: /TLS|SSL|CERT/.test(String(error?.message || "")) ? "TLS" : "connection/authentication",
    };
  }
};

(async () => {
  const [api, smtp] = await Promise.all([verifyResendApi(), verifySmtp()]);
  console.log(JSON.stringify({ api, smtp, smtpFromConfigured: Boolean(process.env.SMTP_FROM) }, null, 2));
})().catch((error) => {
  console.log(JSON.stringify({ error: error?.code || "UNKNOWN", smtpFromConfigured: Boolean(process.env.SMTP_FROM) }));
});
