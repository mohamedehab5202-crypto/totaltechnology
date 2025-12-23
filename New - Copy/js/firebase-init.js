// js/firebase-init.js

// 1. إعدادات فايربيز (من ملفك الأصلي)
const firebaseConfig = {
  apiKey: "AIzaSyAlAJu5KJ5nIFfVOcz_g1DI3uJB0zg8S3c",
  authDomain: "securityapp-8bd46.firebaseapp.com",
  projectId: "securityapp-8bd46",
  storageBucket: "securityapp-8bd46.firebasestorage.app",
  messagingSenderId: "478441654810",
  appId: "1:478441654810:web:014b3a3cc172d8c7a21fa3"
};

// 2. تهيئة التطبيق
if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);

// 3. تعريف المتغيرات وجعلها متاحة للكل (Window Global Scope)
window.db = firebase.firestore();
window.auth = firebase.auth();

// تعريف المصفوفات العامة (عشان الملفات التانية تقدر تشوفها وتعدل فيها)
window.clients = [];
window.invoices = [];
window.users = [];
window.maintenanceReqs = [];
window.currentUser = null;
window.currentUserRole = null;
window.currentUserPermissions = {};
window.statusChartInstance = null;

// إعدادات النظام الافتراضية
window.systemConfig = {
    name: 'Total Technology Solutions',
    slogan: 'Integrated Security Systems',
    logo: ''
};

console.log("🔥 Firebase & Globals initialized.");