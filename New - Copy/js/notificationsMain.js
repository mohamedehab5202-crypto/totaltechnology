// js/notificationsMain.js
import * as UI from './notificationsUI.js';
import * as Actions from './notificationsActions.js';

// ربط الدوال بـ Window
window.toggleNotifMenu = UI.toggleNotifMenu;
window.handleNotifClick = UI.handleNotifClick;
window.clearAllNotifications = Actions.clearAllNotifications;

// ملاحظة: بدء النظام بيتم استدعاؤه من authListener.js
// لكن لو حبيت تسيب الكود القديم احتياطي مفيش مشكلة
/*
window.auth.onAuthStateChanged((user) => {
    if (user) {
        Actions.initNotificationSystem();
    }
});
*/

// =========================================================
// +++ (الحل الجذري) إغلاق القائمة عند الضغط في أي مكان +++
// =========================================================
document.addEventListener('click', function(event) {
    const menu = document.getElementById('notifDropdown');
    // بنحاول نمسك زرار الجرس سواء بالكلاس أو بالأمر اللي جواه
    const btn = document.querySelector('.notif-btn') || document.querySelector('[onclick="toggleNotifMenu()"]');

    // 1. هل القائمة مفتوحة أصلاً؟
    if (menu && menu.classList.contains('show')) {
        
        // 2. هل الضغطة حصلت جوه القائمة؟
        const isClickInsideMenu = menu.contains(event.target);
        
        // 3. هل الضغطة حصلت على زرار الجرس نفسه؟ (عشان ميعكسش الفتح والقفل مرتين)
        const isClickInsideBtn = btn && btn.contains(event.target);

        // لو الضغطة "مش جوه القائمة" وكمان "مش على الزرار" => اقفل القائمة
        if (!isClickInsideMenu && !isClickInsideBtn) {
            menu.classList.remove('show');
            if(btn) btn.classList.remove('active');
        }
    }
});

console.log("Notifications module loaded.");