// js/coreMain.js
import { hasPermission, enforcePermission } from './permissions.js';
import { nav } from './navigation.js';
import { startSync } from './sync.js';
import { escapeHtml } from './utils.js'; // تأكدنا من وجودها في utils.js

// ربط الدوال بـ Window
window.hasPermission = hasPermission;
window.enforcePermission = enforcePermission;
window.nav = nav;
window.startSync = startSync;
// escapeHtml مربوطة بالفعل في configMain.js لكن لا ضرر من تكرارها أو الاعتماد على المصدر الأول

// الساعة الرقمية
function updateClock() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('ar-eg', { hour12: true });
    const el = document.getElementById('clockDisplay');
    if(el) el.innerText = timeString;
}
setInterval(updateClock, 1000);

console.log("Core system functions loaded.");