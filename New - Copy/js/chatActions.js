// chatActions.js
import { chatState } from './chatState.js';
import { updateUnreadBadge, renderEmployeesList, renderMessages } from './chatUI.js';

export function markAsRead(senderEmail) {
    if (chatState.unread[senderEmail]) {
        delete chatState.unread[senderEmail];
        updateUnreadBadge();
        renderEmployeesList();
    }

    const batch = db.batch();
    db.collection('chatMessages')
        .where('sender', '==', senderEmail)
        .where('receiver', '==', currentUser.email)
        .where('read', '==', false)
        .get()
        .then(snapshot => {
            if (snapshot.empty) return;
            snapshot.forEach(doc => {
                batch.update(doc.ref, { read: true });
            });
            return batch.commit();
        })
        .catch(err => console.log("Error marking read:", err));
}

export async function sendMsgFromBtn(elem) {
    const win = elem.closest('.chat-window');
    const input = win.querySelector('textarea');
    const text = input.value.trim();
    const receiverEmail = win.getAttribute('data-email'); 

    if (!text || !receiverEmail) return;

    input.value = ''; 

    // حجز ID مسبقاً
    const docRef = db.collection('chatMessages').doc();

    const localMsg = {
        id: docRef.id,
        text: text,
        sender: currentUser.email,
        receiver: receiverEmail,
        timestamp: { 
            toDate: () => new Date(), 
            seconds: Date.now() / 1000 
        },
        read: false
    };

    if (!chatState.messages[receiverEmail]) chatState.messages[receiverEmail] = [];
    chatState.messages[receiverEmail].push(localMsg);
    
    renderMessages(receiverEmail);

    try {
        await docRef.set({
            text: text,
            sender: currentUser.email,
            receiver: receiverEmail,
            timestamp: firebase.firestore.FieldValue.serverTimestamp(),
            read: false
        });
    } catch (e) {
        console.error("Error sending:", e);
        alert("فشل الإرسال");
    }
}

export function updateUserStatus(status) {
    if(!currentUser) return;
    db.collection('users').doc(currentUser.uid).update({status: status}).catch(()=>{});
}