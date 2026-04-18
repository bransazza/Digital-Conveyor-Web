import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyAE_sSAm4WsPXRtGVdbfSQvlm4gJLk6WcI",
    authDomain: "dago-iot.firebaseapp.com",
    databaseURL: "https://dago-iot-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "dago-iot",
    storageBucket: "dago-iot.firebasestorage.app",
    messagingSenderId: "607036456032",
    appId: "1:607036456032:web:2ca6bb9aaf56a3d1b75705"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);