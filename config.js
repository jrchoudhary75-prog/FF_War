const PID = "ff-war-139b9";

// 1. Realtime Database Full URL
const FIREBASE_URL = ["https://", PID, "-default-rtdb.", "firebaseio.com"].join("");

// 2. Cloud Firestore Full URL
const FIRESTORE_URL = ["https://firestore.", "googleapis.com", "/v1/projects/", PID, "/databases/(default)/documents"].join("");

// 3. Aapki Live Render SyncInfo API (Apni API_KEY yahan match kar lein)
const RENDER_HOST = ["https://ff-war-nickname-finder", ".onrender.com"].join("");
const API_KEY_VAL = "ffwar_secret_9988"; 
const FF_INFO_API = `${RENDER_HOST}/info?key=${API_KEY_VAL}&uid=`;

// 4. YouTube Channel Link
const YOUTUBE_CHANNEL_URL = "https://youtube.com";
