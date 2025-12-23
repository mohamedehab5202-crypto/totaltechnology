// js/theme.js

export function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    
    const themeBtn = document.getElementById('themeBtn');
    if(themeBtn) themeBtn.innerText = isDark ? '☀️' : '🌙';
    
    localStorage.setItem('theme', isDark ? 'dark' : 'light');

    // تحديث الداشبورد لو موجودة ونشطة (نتأكد من وجود الدالة أولاً)
    if(typeof updateDashboard === 'function' && document.getElementById('dashboardPage')?.classList.contains('active')) {
        updateDashboard();
    }
}

// دالة التشغيل عند البداية (Init)
export function initTheme() {
    if(localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-mode');
        const themeBtn = document.getElementById('themeBtn');
        if(themeBtn) themeBtn.innerText = '☀️';
    }
}