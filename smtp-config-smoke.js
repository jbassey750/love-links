require("dotenv").config({ path: require("path").resolve(__dirname, ".env") });
const nodemailer = require("nodemailer");

const port = Number(process.env.SMTP_PORT || 587);
const secure = process.env.SMTP_SECURE === "true";

if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
  console.log(JSON.stringify({ configured: false, hostConfigured: Boolean(process.env.SMTP_HOST), port }));
  process.exit(0);
}

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port,
  secure,
  requireTLS: !secure,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
  tls: { rejectUnauthorized: true },
});

transporter.verify()
  .then(() => {
    console.log(JSON.stringify({ configured: true, authenticated: true, host: process.env.SMTP_HOST, port }));
  })
  .catch((error) => {
    console.log(JSON.stringify({
      configured: true,
      authenticated: false,
      host: process.env.SMTP_HOST,
      port,
      code: error?.code,
      command: error?.command,
      stage: /TLS|SSL|CERT/.test(String(error?.message)) ? "TLS" : "connection/authentication",
    }));
  });
