require("dotenv").config({ path: require("path").resolve(__dirname, ".env") });

(async () => {
  if (!process.env.SMTP_PASS?.startsWith("re_")) {
    console.log(JSON.stringify({ configured: false }));
    return;
  }

  const response = await fetch("https://api.resend.com/domains", {
    headers: { Authorization: `Bearer ${process.env.SMTP_PASS}` },
  });

  console.log(JSON.stringify({
    configured: true,
    authenticated: response.status !== 401 && response.status !== 403,
    status: response.status,
  }));
})().catch((error) => {
  console.log(JSON.stringify({
    configured: true,
    authenticated: false,
    code: error?.code,
  }));
});
