// js/configMain.js
import { escapeHtml } from './utils.js';
import { togglePass, openSidebar, closeSidebar, closeModals } from './uiHelpers.js';
import { toggleTheme, initTheme } from './theme.js';

// ربط الدوال بـ window للاستخدام في HTML
window.escapeHtml = escapeHtml;
window.togglePass = togglePass;
window.openSidebar = openSidebar;
window.closeSidebar = closeSidebar;
window.closeModals = closeModals;
window.toggleTheme = toggleTheme;

// تشغيل إعدادات الثيم عند التحميل
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
});

console.log("Config & UI Helpers loaded.");