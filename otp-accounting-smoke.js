const assert = require("assert");
const { createOtpDeliveryService } = require("./services/otpDeliveryService");

class FakeOtpRecord {
  constructor(values) {
    Object.assign(this, values);
  }
  async save() {}
}

(async () => {
  let currentRecord = null;
  const otpModel = function FakeOtp(values) {
    currentRecord = new FakeOtpRecord(values);
    return currentRecord;
  };
  otpModel.findOne = async () => currentRecord;

  const fixedNow = new Date("2026-12-26T12:00:00.000Z");

  const failedService = createOtpDeliveryService({
    otpModel,
    sendEmail: async () => {
      throw new Error("simulated SMTP failure");
    },
    now: () => fixedNow,
  });

  const firstFailure = await failedService.request({
    user: { _id: "user-1", email: "person@example.com", fullName: "Person" },
  });
  assert.strictEqual(firstFailure.status, "delivery_failed");
  assert.strictEqual(currentRecord.requestCount, 0);
  assert.strictEqual(currentRecord.deliveryStatus, "failed");

  currentRecord.requestCount = 2;
  currentRecord.requestWindowStart = fixedNow;
  currentRecord.lastSentAt = null;
  const secondFailure = await failedService.request({
    user: { _id: "user-1", email: "person@example.com", fullName: "Person" },
  });
  assert.strictEqual(secondFailure.status, "delivery_failed");
  assert.strictEqual(currentRecord.requestCount, 2);

  let successRecord = new FakeOtpRecord({
    user: "user-2",
    email: "person2@example.com",
    expiresAt: new Date(fixedNow.getTime() + 10 * 60 * 1000),
    attempts: 0,
    lastSentAt: null,
    requestCount: 0,
    requestWindowStart: fixedNow,
    deliveryStatus: "failed",
    emailSentAt: null,
    async save() {},
  });
  const successModel = function FakeOtp(values) {
    successRecord = new FakeOtpRecord(values);
    return successRecord;
  };
  successModel.findOne = async () => null;

  const successService = createOtpDeliveryService({
    otpModel: successModel,
    sendEmail: async () => ({ success: true }),
    now: () => fixedNow,
  });
  const success = await successService.request({
    user: { _id: "user-2", email: "person2@example.com", fullName: "Person Two" },
  });
  assert.strictEqual(success.status, "sent");
  assert.strictEqual(success.emailSent, true);
  assert.strictEqual(success.retryAfter, 60);

  console.log("OTP accounting smoke test passed.");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
