// chatListeners.js
import { chatState } from './chatState.js';
import { sanitizeId, showToast } from './chatUtils.js';
import { markAsRead, updateUserStatus } from './chatActions.js';
import { renderMessages, updateUnreadBadge, renderEmployeesList } from './chatUI.js';

export function setupChatListeners() {
    if (!currentUser) return;
    
    // 1. الاستماع للرسائل الواردة
    db.collection('chatMessages')
        .where('receiver', '==', currentUser.email)
        .orderBy('timestamp', 'asc') 
        .onSnapshot(snapshot => {
            snapshot.docChanges().forEach(change => {
                if (change.type === 'added') {
                    const msg = change.doc.data();
                    const sender = msg.sender;
                    
                    if (!chatState.messages[sender]) chatState.messages[sender] = [];
                    if (!chatState.messages[sender].some(m => m.id === change.doc.id)) {
                        chatState.messages[sender].push({ id: change.doc.id, ...msg });
                        
                        const chatWin = document.getElementById(`chat-window-${sanitizeId(sender)}`);
                        if(chatWin) {
                            renderMessages(sender);
                            if(!chatWin.classList.contains('minimized')) {
                                markAsRead(sender); 
                            }
                        } else {
                            if(!msg.read) {
                                chatState.unread[sender] = (chatState.unread[sender] || 0) + 1;
                                updateUnreadBadge();
                                renderEmployeesList();
                                showToast(sender, msg.text);
                            }
                        }
                    }
                }
            });
        });

    // 2. الاستماع للرسائل الصادرة
    db.collection('chatMessages')
        .where('sender', '==', currentUser.email)
        .orderBy('timestamp', 'asc')
        .onSnapshot(snapshot => {
            snapshot.docChanges().forEach(change => {
                const msg = change.doc.data();
                const receiver = msg.receiver;

                // حالة إضافة رسالة جديدة
                if (change.type === 'added') {
                    if (!chatState.messages[receiver]) chatState.messages[receiver] = [];
                    if (!chatState.messages[receiver].some(m => m.id === change.doc.id)) {
                        chatState.messages[receiver].push({ id: change.doc.id, ...msg });
                        renderMessages(receiver);
                    }
                }
                
                // حالة تعديل الرسالة (لما تتغير لـ مقروءة)
                if (change.type === 'modified') {
                    if (chatState.messages[receiver]) {
                        const foundIndex = chatState.messages[receiver].findIndex(m => m.id === change.doc.id);
                        if(foundIndex > -1) {
                            chatState.messages[receiver][foundIndex] = { id: change.doc.id, ...msg };
                            renderMessages(receiver);
                        }
                    }
                }
            });
        });

    // 3. حالة الاتصال
    db.collection('users').onSnapshot(snap => {
        snap.docs.forEach(d => { 
            chatState.userStatus[d.data().email] = d.data(); 
        });
        renderEmployeesList();
    });
    
    updateUserStatus('online');
}