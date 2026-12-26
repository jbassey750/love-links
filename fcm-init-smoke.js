require("dotenv").config({ path: require("path").resolve(__dirname, ".env") });
const { initializeFirebase } = require("./config/firebase-config");
const app = initializeFirebase();
if (!app?.options?.projectId) throw new Error("Firebase Admin did not initialize with a project ID.");
console.log("Firebase Admin initialized for project:", app.options.projectId);
