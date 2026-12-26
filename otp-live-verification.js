require("dotenv").config({ path: require("path").resolve(__dirname, ".env") });
const mongoose = require("mongoose");
const User = require("./models/User");
const { otpDeliveryService } = require("./services/otpDeliveryService");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const user = await User.findOne({ email: "judebassey17@gmail.com" });
  if (!user) {
    console.log(JSON.stringify({ sent: false, reason: "registered-user-not-found" }));
    await mongoose.disconnect();
    return;
  }

  const delivery = await otpDeliveryService.request({ user, resend: true });
  console.log(JSON.stringify({
    sent: delivery.emailSent,
    status: delivery.status,
    retryAfter: delivery.retryAfter || 0,
    deliveryStatus: delivery.record?.deliveryStatus || null,
  }));

  await mongoose.disconnect();
})().catch((error) => {
  console.log(JSON.stringify({ sent: false, code: error?.code || "UNKNOWN" }));
  mongoose.disconnect().catch(() => {});
  process.exitCode = 1;
});
