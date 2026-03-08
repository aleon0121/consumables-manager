// ⚠️  請將下方的 YOUR_XXX 換成你的 Firebase 專案設定值
// 取得方式：Firebase Console → 專案設定 → 你的應用程式 → firebaseConfig

import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
apiKey: "AIzaSyCafCEWfs0ktI_l53ZachLvJyJGzp0N-UM",
  authDomain: "ty-consumables.firebaseapp.com",
  projectId: "ty-consumables",
  storageBucket: "ty-consumables.firebasestorage.app",
  messagingSenderId: "371742717408",
  appId: "1:371742717408:web:6dfb487e956f183948a785",
  measurementId: "G-V2M3DLKK89"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
