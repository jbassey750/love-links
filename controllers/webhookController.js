const crypto = require("crypto");
const {
  processVerifiedPayment,
} = require("../services/paymentProcessingService");

exports.flutterwaveWebhook = async (req, res) => {
  try {
    // Verify Flutterwave signature
    const signature = req.headers["verif-hash"];

    const webhookSecret =
      process.env.FLW_WEBHOOK_SECRET_HASH ||
      process.env.FLW_WEBHOOK_SECRET;

    if (!webhookSecret || !signature) {
      return res.status(401).json({
        success: false,
        message: "Invalid webhook signature.",
      });
    }

    const supplied = Buffer.from(signature);
    const expected = Buffer.from(webhookSecret);

    if (
      supplied.length !== expected.length ||
      !crypto.timingSafeEqual(supplied, expected)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid webhook signature.",
      });
    }

    const payload = req.body;

    // Only process successful payments
    if (
      payload.event !== "charge.completed" ||
      payload.data.status !== "successful"
    ) {
      return res.status(200).json({
        success: true,
        message: "Event ignored.",
      });
    }

    // Reuse the same payment processing logic
    await processVerifiedPayment(payload.data);

    return res.status(200).json({
      success: true,
      message: "Webhook processed successfully.",
    });
  } catch (error) {
    console.error("Flutterwave Webhook Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Webhook processing failed.",
    });
  }
};