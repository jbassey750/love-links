const mongoose = require("mongoose");

const FakeAccountAssignmentSchema = new mongoose.Schema(
  {
    fakeUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    moderator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    realUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["active", "transferred", "closed"],
      default: "active",
    },

    chat: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Chat",
      required: true,
    },

    assignedAt: {
      type: Date,
      default: Date.now,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    respondedAt: {
      type: Date,
      default: null,
    },

    releasedAt: {
      type: Date,
      default: null,
    },

    replyClaimedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

FakeAccountAssignmentSchema.index(
  { chat: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "active" },
  },
);

module.exports = mongoose.model(
  "FakeAccountAssignment",
  FakeAccountAssignmentSchema,
);
