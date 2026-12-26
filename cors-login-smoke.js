const http = require("http");

const request = ({ method, headers = {}, body = null }) =>
  new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port: 5000,
        path: "/api/auth/moderator-login",
        method,
        headers,
      },
      (res) => {
        let responseBody = "";
        res.on("data", (chunk) => { responseBody += chunk; });
        res.on("end", () =>
          resolve({
            status: res.statusCode,
            allowOrigin: res.headers["access-control-allow-origin"] || null,
            body: responseBody,
          }),
        );
      },
    );

    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });

(async () => {
  const preflight = await request({
    method: "OPTIONS",
    headers: {
      Origin: "http://localhost:5000",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type",
    },
  });

  const body = JSON.stringify({
    email: "invalid@example.com",
    password: "invalid-password",
  });
  const login = await request({
    method: "POST",
    headers: {
      Origin: "http://localhost:5000",
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(body),
    },
    body,
  });

  console.log(JSON.stringify({ preflight, login }, null, 2));
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
