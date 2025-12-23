// chatUI.js
import { chatState } from './chatState.js';
import { sanitizeId } from './chatUtils.js';
import { markAsRead, sendMsgFromBtn } from './chatActions.js'; // استدعاء الدوال المنطقية

export function updateUnreadBadge() {
    const total = Object.values(chatState.unread).reduce((a,b)=>a+b, 0);
    const badge = document.getElementById('globalUnreadCount');
    if(badge) {
        badge.style.display = total > 0 ? 'flex' : 'none';
        badge.innerText = total > 99 ? '+99' : total;
    }
}

export function toggleChat() {
    const c = document.getElementById('chatContainer');
    c.classList.toggle('active');
    if(c.classList.contains('active')) renderEmployeesList();
}

export function renderEmployeesList() {
    const list = document.getElementById('employeesList');
    if(!list) return;
    
    // users هي متغير global يفترض وجوده من ملفات Auth
    const others = (typeof users !== 'undefined' ? users : []).filter(u => u.email !== currentUser.email);
    let html = '';
    
    others.forEach(u => {
        const userData = chatState.userStatus[u.email] || u; 
        const isOnline = userData.status === 'online';
        const unread = chatState.unread[u.email] || 0;
        
        let avatarContent = u.name.charAt(0);
        if (userData.photoURL) {
            avatarContent = `<img src="${userData.photoURL}" alt="${u.name}">`;
        }
        
        // استدعاء openChatWindow يتم عبر window لأنه سيتم تعريفه في main.js
        html += `
        <div class="employee-item" onclick="openChatWindow('${u.email}', '${escapeHtml(u.name)}', '${u.role}')">
            <div class="employee-avatar">${avatarContent}</div>
            <div class="employee-info">
                <div class="employee-name">${escapeHtml(u.name)}</div>
                <div class="employee-status">
                    <span class="status-dot ${isOnline?'':'offline'}"></span> ${isOnline?'متصل':'غير متصل'}
                </div>
            </div>
            ${unread > 0 ? `<div class="employee-unread">${unread}</div>` : ''}
        </div>`;
    });
    list.innerHTML = html || '<div style="padding:20px; text-align:center">لا يوجد موظفين</div>';
}

export function openChatWindow(email, name, role) {
    // نفترض أن enforcePermission دالة global
    if (typeof enforcePermission === 'function' && !enforcePermission('use_chat')) return;

    const chatList = document.getElementById('chatContainer');
    if (chatList) chatList.classList.remove('active');

    const winId = `chat-window-${sanitizeId(email)}`;
    let win = document.getElementById(winId);

    markAsRead(email);

    if (win) {
        win.classList.remove('minimized');
        win.style.display = 'flex';
        const input = win.querySelector('textarea');
        if(input) input.focus();
        const body = win.querySelector('.chat-messages');
        body.scrollTop = body.scrollHeight;
        return;
    }

    const userData = chatState.userStatus[email] || { name: name, photoURL: null };
    let headerAvatarContent = name.charAt(0);
    if (userData.photoURL) {
        headerAvatarContent = `<img src="${userData.photoURL}" alt="${name}">`;
    }

    const rightOffset = 20 + (document.querySelectorAll('.chat-window').length * 360); 
    
    win = document.createElement('div');
    win.className = 'chat-window active';
    win.id = winId;
    win.style.right = `${rightOffset}px`; 
    win.setAttribute('data-email', email);

    win.innerHTML = `
        <div class="chat-window-header" onclick="restoreMinChat(this)">
            <div class="chat-left">
                <div class="chat-partner-avatar">${headerAvatarContent}</div>
                <div>
                    <div class="chat-partner-name">${name}</div>
                    <div class="chat-partner-status" style="font-size:0.7em">${role}</div>
                </div>
            </div>
            <div class="chat-actions">
                <button onclick="minimizeWindow(this)">➖</button>
                <button onclick="closeWindow(this)">✕</button>
            </div>
        </div>
        <div class="chat-messages"></div>
        <div class="chat-input-area">
            <textarea placeholder="اكتب رسالتك..." onkeyup="if(event.key==='Enter' && !event.shiftKey) sendMsgFromBtn(this)"></textarea>
            <button class="send-btn" onclick="sendMsgFromBtn(this)">➤</button>
        </div>
    `;

    document.body.appendChild(win);
    renderMessages(email);
}

export function renderMessages(email) {
    const winId = `chat-window-${sanitizeId(email)}`;
    const win = document.getElementById(winId);
    if (!win) return;

    const container = win.querySelector('.chat-messages');
    const msgs = chatState.messages[email] || [];

    msgs.sort((a,b) => (a.timestamp?.seconds || 0) - (b.timestamp?.seconds || 0));

    let html = '';
    msgs.forEach(m => {
        const isMe = m.sender === currentUser.email;
        let time = '...';
        if(m.timestamp) time = m.timestamp.toDate().toLocaleTimeString('ar-EG', {hour:'2-digit', minute:'2-digit'});
        
        let statusIcon = '';
        if (isMe) {
            statusIcon = m.read ? '✔✔' : '✔'; 
        }

        html += `
            <div class="message ${isMe ? 'sent' : 'received'}">
                <div>${escapeHtml(m.text)}</div>
                <div class="message-time">${time}</div>
                ${isMe ? `<div class="message-status ${m.read ? 'read' : 'sent'}">${statusIcon}</div>` : ''}
            </div>
        `;
    });

    container.innerHTML = html;
    container.scrollTop = container.scrollHeight; 
}

export function minimizeWindow(btn) {
    event.stopPropagation();
    const win = btn.closest('.chat-window');
    win.classList.add('minimized');
}

export function restoreMinChat(header) {
    const win = header.closest('.chat-window');
    if (win.classList.contains('minimized')) {
        win.classList.remove('minimized');
        const container = win.querySelector('.chat-messages');
        container.scrollTop = container.scrollHeight;
        const email = win.getAttribute('data-email');
        if(email) markAsRead(email);
    }
}

export function closeWindow(btn) {
    event.stopPropagation();
    const win = btn.closest('.chat-window');
    win.remove();
    repositionWindows(); 
}

export function repositionWindows() {
    const wins = document.querySelectorAll('.chat-window');
    wins.forEach((w, index) => {
        w.style.right = `${20 + (index * 360)}px`;
    });
}