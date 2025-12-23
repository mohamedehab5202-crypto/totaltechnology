// js/notificationsUI.js
import { notifState } from './notificationsState.js';
import { nav } from './navigation.js';
import { escapeHtml } from './utils.js';
import { markAllAsRead } from './notificationsActions.js'; // استيراد الوظيفة المنطقية

// --- UI HELPERS ---
export function getIconForType(type) {
    if (type === 'login') return '🔓';
    if (type === 'new_req') return '🛠️';
    if (type === 'client') return '👤';
    if (type === 'del') return '🗑️'; 
    return '🔔';
}

export function updateBellCount(count) {
    const badge = document.getElementById('notifBadge');
    if (!badge) return;
    
    if (count > 0) {
        badge.style.display = 'flex';
        badge.innerText = count > 99 ? '+99' : count;
        badge.style.animation = 'none';
        setTimeout(() => badge.style.animation = 'bounceIn 0.4s', 10);
    } else {
        badge.style.display = 'none';
    }
}

// --- RENDER LIST ---
export function renderNotificationList() {
    const container = document.getElementById('notifList');
    if (!container) return;

    if (notifState.allNotifications.length === 0) {
        container.innerHTML = '<div style="padding:30px 20px; text-align:center; color:#94a3b8; font-size:0.9em">🔕 لا توجد إشعارات حالياً</div>';
        return;
    }

    let html = '';
    notifState.allNotifications.forEach(notif => {
        let timeStr = 'الآن';
        if(notif.createdAt) {
             timeStr = notif.createdAt.toDate().toLocaleTimeString('ar-EG', {hour:'2-digit', minute:'2-digit'});
        }
        
        const icon = getIconForType(notif.type);
        
        html += `
        <div class="notif-item ${notif.isRead ? '' : 'unread'}" onclick="handleNotifClick('${notif.type}')">
            <div class="notif-item-icon">${icon}</div>
            <div class="notif-item-content">
                <div class="notif-item-title">${escapeHtml(notif.title)}</div>
                <div class="notif-item-body">${escapeHtml(notif.body)}</div>
                <div class="notif-item-time">${timeStr}</div>
            </div>
        </div>`;
    });
    
    container.innerHTML = html;
}

// --- TOGGLE MENU ---
export function toggleNotifMenu() {
    const menu = document.getElementById('notifDropdown');
    const btn = document.querySelector('.notif-btn');
    
    if (menu.classList.contains('show')) {
        menu.classList.remove('show');
        if(btn) btn.classList.remove('active');
    } else {
        menu.classList.add('show');
        if(btn) btn.classList.add('active');
        renderNotificationList();
        markAllAsRead(); // استدعاء من ملف Actions
    }
}

// --- HANDLE CLICK ---
export function handleNotifClick(type) {
    if(type === 'new_req') nav('requestsLog');
    if(type === 'client') nav('clients');
    if(type === 'login') {
        // بما أن loginLogsModal ليس صفحة رئيسية في nav، نستدعي الفتح المباشر إذا كان متاحاً
        if(window.showLoginLogs) {
             // يمكننا فتح مودال مؤقت أو توجيه لصفحة الموظفين
             nav('employees'); 
        }
    }
}

// --- SHOW TOAST ---
export function showToastNotification(title, body, type) {
    try { notifState.sound.play(); } catch(e){}
    
    if ("Notification" in window && Notification.permission === "granted") {
        new Notification(title, { body: body, icon: 'https://cdn-icons-png.flaticon.com/512/1827/1827349.png' });
    }

    const container = document.getElementById('notificationContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `notif-toast ${type}`;
    toast.innerHTML = `
        <div class="notif-icon">${getIconForType(type)}</div>
        <div class="notif-content">
            <div class="notif-title">${escapeHtml(title)}</div>
            <div class="notif-body">${escapeHtml(body)}</div>
        </div>
        <button onclick="this.parentElement.remove()">✕</button>
    `;

    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.5s forwards';
        setTimeout(() => toast.remove(), 500);
    }, 6000);
}