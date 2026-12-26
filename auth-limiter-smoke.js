const http = require("http");

const body = JSON.stringify({
  email: "limiter-smoke@example.com",
  password: "invalid-password",
});

const request = () => new Promise((resolve, reject) => {
  const req = http.request({
    hostname: "127.0.0.1",
    port: 5000,
    path: "/api/auth/login",
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(body),
      Origin: "http://localhost:5000",
    },
  }, (res) => {
    let responseBody = "";
    res.on("data", (chunk) => { responseBody += chunk; });
    res.on("end", () => resolve({
      status: res.statusCode,
      body: responseBody,
      retryAfter: res.headers["retry-after"] || null,
    }));
  });
  req.on("error", reject);
  req.write(body);
  req.end();
});

(async () => {
  const statuses = [];
  for (let attempt = 1; attempt <= 22; attempt += 1) {
    statuses.push((await request()).status);
  }
  const lastStatus = statuses[statuses.length - 1];
  if (!statuses.includes(429)) {
    throw new Error(`Limiter did not activate. Status sequence: ${statuses.join(",")}`);
  }
  console.log(JSON.stringify({ statuses, lastStatus }));
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
