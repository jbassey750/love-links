const path = require("path");
const {
  initializeApp,
  getApps,
  getApp,
  applicationDefault,
  cert,
} = require("firebase-admin/app");
const { getMessaging: getFirebaseMessaging } = require("firebase-admin/messaging");

const initializeFirebase = () => {
  if (getApps().length) return getApp();

  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new Error("FIREBASE_PROJECT_ID is required to initialize Firebase.");
  }

  const credentialPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const credential = credentialPath
    ? cert(require(path.resolve(__dirname, "..", credentialPath)))
    : applicationDefault();

  return initializeApp({
    credential,
    projectId,
  });
};

const getMessaging = () => getFirebaseMessaging(initializeFirebase());

module.exports = {
  getMessaging,
  initializeFirebase,
};