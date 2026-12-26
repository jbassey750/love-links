const admin = require("firebase-admin");
console.log(JSON.stringify({
  type: typeof admin,
  hasInitializeApp: typeof admin.initializeApp,
  hasCredential: typeof admin.credential,
  hasApp: typeof admin.app,
  hasApps: Array.isArray(admin.getApps()),
  hasMessaging: typeof admin.messaging,
  hasGetApp: typeof admin.getApp,
  keys: Object.keys(admin).slice(0, 30),
}));
