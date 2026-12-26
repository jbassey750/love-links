const bearerSecurity = [{ bearerAuth: [] }];

const routes = [
  ["get", "/", "System", "API health", false],
  ["post", "/api/auth/signup", "Authentication", "Create an account", false, "multipart/form-data", ["email","password","fullName","age","username","gender","lookingFor","phone","bio","badge","interests","state","region","relationshipStatus"],["photo"]],
  ["post", "/api/auth/login", "Authentication", "Log in or start OTP verification", false, "json", ["email","password"]],
  ["post", "/api/auth/moderator-login", "Authentication", "Log in as moderator", false, "json", ["email","password"]],
  ["post", "/api/auth/logout", "Authentication", "Log out", true],
  ["post", "/api/auth/forgot-password", "Authentication", "Request password reset", false, "json", ["email"]],
  ["post", "/api/auth/reset-password/{token}", "Authentication", "Reset password", false, "json", ["password","confirmPassword"]],
  ["get", "/api/discover", "Discovery", "Get discover users", true],
  ["get", "/api/discover/{userId}", "Discovery", "Get public discovery profile", true],
  ["post", "/api/matches/like", "Matches", "Like a user", true, "json", ["targetUserId"]],
  ["get", "/api/matches", "Matches", "Get matches", true],
  ["get", "/api/matches/{matchId}", "Matches", "Get one match", true],
  ["delete", "/api/matches/{matchId}", "Matches", "Remove a match", true],
  ["get", "/api/chats/user/{userId}", "Chats", "Get chats for a user", true],
  ["get", "/api/chats/{chatId}/messages", "Chats", "Get chat messages", true],
  ["get", "/api/chats/{chatId}", "Chats", "Get one chat", true],
  ["patch", "/api/chats/{chatId}", "Chats", "Deactivate a chat", true],
  ["post", "/api/messages", "Messages", "Send text or image message", true, "multipart/form-data", ["chatId","message","messageType"],["image"]],
  ["get", "/api/messages/unread/count", "Messages", "Get total unread message count", true],
  ["patch", "/api/messages/chat/{chatId}/read", "Messages", "Mark all messages in a conversation as read", true],
  ["get", "/api/messages/{chatId}", "Messages", "Get messages", true],
  ["get", "/api/messages/{messageId}/image", "Messages", "Get message image", true],
  ["patch", "/api/messages/{messageId}/seen", "Messages", "Mark message seen", true],
  ["patch", "/api/messages/{messageId}", "Messages", "Edit message", true, "json", ["message"]],
  ["delete", "/api/messages/{messageId}", "Messages", "Delete message", true],
  ["get", "/api/notifications", "Notifications", "Get notifications", true],
  ["get", "/api/notifications/unread-count", "Notifications", "Get unread count", true],
  ["patch", "/api/notifications/{notificationId}/read", "Notifications", "Mark notification read", true],
  ["patch", "/api/notifications/read-all", "Notifications", "Mark all notifications read", true],
  ["delete", "/api/notifications/{notificationId}", "Notifications", "Delete notification", true],
  ["get", "/api/packages", "Packages", "Get packages", true],
  ["get", "/api/packages/{id}", "Packages", "Get package", true],
  ["post", "/api/points/create", "Packages", "Create point package", true, "json", ["name","type","price","currency","points","duration","durationUnit","description","isActive"]],
  ["post", "/api/payments/checkout", "Payments", "Initialize checkout", true, "json", ["packageId"]],
  ["get", "/api/payments/verify", "Payments", "Verify payment", true],
  ["post", "/api/payments/return/verify", "Payments", "Verify hosted checkout return", true, "json", ["transaction_id","tx_ref"]],
  ["get", "/api/profile/me", "Profiles", "Get own profile", true],
  ["get", "/api/profile/{userId}", "Profiles", "Get another profile", true],
  ["put", "/api/profile/me", "Profiles", "Replace profile fields", true, "multipart/form-data", ["username","fullName","age","location","state","region","bio","badge","interests","phone","gender","removePhoto"],["photo"]],
  ["patch", "/api/profile/me", "Profiles", "Update profile fields", true, "multipart/form-data", ["username","fullName","age","location","state","region","bio","badge","interests","phone","gender","removePhoto"],["photo"]],
  ["post", "/api/profile/me/upload-photo", "Profiles", "Upload profile photo", true, "multipart/form-data", [], ["photo"]],
  ["delete", "/api/profile/me/photo", "Profiles", "Delete profile photo", true],
  ["post", "/api/profile/me/fcm-token", "Profiles", "Register FCM device token", true, "json", ["token"]],
  ["delete", "/api/profile/me/fcm-token", "Profiles", "Remove FCM device token", true, "json", ["token"]],
  ["post", "/api/webhooks/flutterwave", "Webhooks", "Flutterwave payment webhook", false, "json", ["event","data"]],
  ["patch", "/api/users/location", "Profiles", "Update coordinates", true, "json", ["latitude","longitude"]],
  ["post", "/api/admin/create-premium-user", "Admin", "Create premium user", true, "multipart/form-data", ["username","email","password","fullName","age","gender","lookingFor","phone","bio","badge","interests","state","region"],["photo"]],
  ["post", "/api/admin/fake-accounts", "Admin", "Create fake account", true, "multipart/form-data", ["username","email","password","fullName","age","gender","lookingFor","phone","bio","badge","interests","state","region"],["photo"]],
  ["get", "/api/admin/managed-accounts", "Admin", "Get managed accounts", true],
  ["get", "/api/admin/real-users", "Admin", "Get real users", true],
  ["get", "/api/admin/fake-likes/pending", "Admin", "Get pending fake likes", true],
  ["post", "/api/admin/fake-likes/{likeId}/approve", "Admin", "Approve fake like", true],
  ["post", "/api/admin/fake-accounts/{fakeUserId}/like", "Admin", "Like as fake account", true, "json", ["realUserId"]],
  ["post", "/api/admin/moderators", "Admin", "Create moderator", true, "multipart/form-data", ["fullName","username","email","password","phone","gender","age","state","region","bio","interests","badge","lookingFor"],["photo"]],
  ["post", "/api/admin/matches/{matchId}/poke", "Admin", "Poke matched users", true],
  ["get", "/api/admin/matches", "Admin", "Get active matches", true],
  ["get", "/api/admin/chats/{chatId}", "Admin", "Get admin chat", true],
  ["post", "/api/admin/matches/{matchId}/start-conversation", "Admin", "Start admin conversation", true, "json", ["message"]],
  ["get", "/api/admin/view-all-packages", "Admin", "Get all packages", true],
  ["get", "/api/admin/view-package/{id}", "Admin", "Get package details", true],
  ["post", "/api/admin/packages", "Admin", "Create package", true, "json", ["name","type","price","currency","points","duration","durationUnit","description","isActive"]],
  ["put", "/api/admin/packages/{id}", "Admin", "Update package", true, "json", ["name","type","price","currency","points","duration","durationUnit","description"]],
  ["delete", "/api/admin/packages/{id}", "Admin", "Delete package", true],
  ["patch", "/api/admin/packages/{id}/status", "Admin", "Toggle package status", true],
  ["get", "/api/admin/dashboard-stats", "Admin", "Get dashboard statistics", true],
  ["get", "/api/admin/moderator-monitoring", "Admin", "Monitor moderators", true],
  ["patch", "/api/admin/moderators/{moderatorId}/status", "Admin", "Update moderator status", true, "json", ["status"]],
  ["get", "/api/moderator/assignments", "Moderation", "Get moderator assignments", true],
  ["post", "/api/moderator/reply", "Moderation", "Reply as fake user", true, "json", ["assignmentId","message","messageType"]],
  ["get", "/api/moderator/stats", "Moderation", "Get moderator statistics", true],
  ["post", "/api/diary", "Diary", "Create diary entry", true, "json", ["title","content","mood","isPrivate"]],
  ["get", "/api/diary", "Diary", "Get diary entries", true],
  ["get", "/api/diary/{id}", "Diary", "Get diary entry", true],
  ["put", "/api/diary/{id}", "Diary", "Update diary entry", true, "json", ["title","content","mood","isPrivate"]],
  ["delete", "/api/diary/{id}", "Diary", "Delete diary entry", true],
  ["patch", "/api/diary/{id}/share", "Diary", "Share diary entry", true, "json", ["partnerId","isShared"]],
  ["post", "/api/date-plans", "Date Plans", "Create date plan", true, "json", ["partner","title","description","dateTime","location","reminderEnabled","reminderMinutesBefore"]],
  ["get", "/api/date-plans/upcoming", "Date Plans", "Get upcoming dates", true],
  ["get", "/api/date-plans/past", "Date Plans", "Get past dates", true],
  ["get", "/api/date-plans/{id}", "Date Plans", "Get date plan", true],
  ["put", "/api/date-plans/{id}", "Date Plans", "Update date plan", true, "json", ["title","description","dateTime","location","reminderEnabled","reminderMinutesBefore"]],
  ["patch", "/api/date-plans/{id}/accept", "Date Plans", "Accept date plan", true],
  ["patch", "/api/date-plans/{id}/decline", "Date Plans", "Decline date plan", true],
  ["patch", "/api/date-plans/{id}/cancel", "Date Plans", "Cancel date plan", true, "json", ["cancellationReason"]],
  ["patch", "/api/date-plans/{id}/complete", "Date Plans", "Complete date plan", true],
  ["delete", "/api/date-plans/{id}", "Date Plans", "Delete date plan", true],
  ["post", "/api/otp/send", "OTP", "Resend OTP for login challenge", false, "json", ["userId","otpChallenge"]],
  ["post", "/api/otp/verify", "OTP", "Verify OTP", false, "json", ["userId","otpChallenge","otp"]],
  ["get", "/api/events/stream", "Realtime", "Server-sent event stream", true],
];

const swaggerDocument = {
  openapi: "3.0.3",
  info: {
    title: "Enamora LoveLink API",
    version: "1.0.0",
    description: "Authenticated and public REST endpoints for Enamora.",
  },
  servers: [{ url: "/" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
  tags: [...new Set(routes.map((route) => route[2]))].map((name) => ({ name })),
  paths: {},
};

for (const [method, routePath, tag, summary, authenticated, contentType, fields = [], files = []] of routes) {
  const parameters = [];
  const pathMatches = [...routePath.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]);
  for (const name of pathMatches) {
    parameters.push({
      name,
      in: "path",
      required: true,
      schema: { type: "string" },
    });
  }

  const operation = {
    tags: [tag],
    summary,
    parameters,
    responses: {
      "200": { description: "Success" },
      "400": { description: "Invalid request" },
      "401": { description: "Authentication required" },
      "403": { description: "Forbidden" },
      "429": { description: "Too many requests" },
      "500": { description: "Server error" },
    },
  };

  if (authenticated) operation.security = bearerSecurity;

  if (contentType && fields.length || contentType === "multipart/form-data" && files.length) {
    const properties = {};
    for (const field of fields) properties[field] = { type: "string" };
    for (const field of files) properties[field] = { type: "string", format: "binary" };

    operation.requestBody = {
      required: true,
      content: {
        [contentType]: {
          schema: {
            type: "object",
            properties,
          },
        },
      },
    };
  }

  swaggerDocument.paths[routePath] ||= {};
  swaggerDocument.paths[routePath][method] = operation;
}

module.exports = swaggerDocument;
