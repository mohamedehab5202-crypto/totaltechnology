// js/notificationsActions.js
import { notifState, setNotifications, setInitialized } from './notificationsState.js';
import { updateBellCount, renderNotificationList, showToastNotification } from './notificationsUI.js';

// --- INIT SYSTEM ---
export function initNotificationSystem() {
    if (window.currentUser && !notifState.isSystemInitialized) {
        console.log("Starting Notifications System...");
        setInitialized(true);
        requestNotificationPermission();
        startNotificationListeners();
        syncMissedNotifications();
    }
}

function requestNotificationPermission() {
    if ("Notification" in window && Notification.permission !== "granted") {
        Notification.requestPermission();
    }
}

function changeIsNew(data) {
    if (!data.createdAt) return false;
    return data.createdAt.toDate() > new Date(notifState.sessionStart.getTime() + 5000);
}

// --- START LISTENERS ---
export function startNotificationListeners() {
    const userEmail = window.currentUser.email;

    window.db.collection('system_notifications')
        .orderBy('createdAt', 'desc')
        .limit(50)
        .onSnapshot(snapshot => {
            const list = [];
            let unreadCount = 0;

            snapshot.forEach(doc => {
                const data = doc.data();
                
                // لو أنا مسحت الإشعار ده قبل كده
                if (data.clearedBy && data.clearedBy.includes(userEmail)) return;

                const isRead = data.readBy && data.readBy.includes(userEmail);
                
                if (!isRead) unreadCount++;
                
                list.push({ id: doc.id, ...data, isRead });

                // إظهار التوست (للتنبيه الفوري)
                if (changeIsNew(data) && !isRead && data.createdBy !== userEmail) {
                    showToastNotification(data.title, data.body, data.type);
                }
            });

            setNotifications(list);
            updateBellCount(unreadCount);
            
            // تحديث القائمة لو مفتوحة
            const dropdown = document.getElementById('notifDropdown');
            if (dropdown && dropdown.classList.contains('show')) {
                renderNotificationList();
            }
        });

    listenForLiveEvents();
}

// --- LIVE EVENTS LISTENERS ---
function listenForLiveEvents() {
    const userEmail = window.currentUser.email;

    // 1. مراقبة الطلبات
    window.db.collection('requests').where('createdAt', '>', notifState.sessionStart)
        .onSnapshot(snapshot => {
            snapshot.docChanges().forEach(change => {
                if (change.type === 'added') {
                    const d = change.doc.data();
                    createSystemNotification(`req_${change.doc.id}`, 'طلب صيانة جديد 🛠️', `العميل: ${d.clientName}`, 'new_req', d.createdBy);
                }
                if (change.type === 'removed') {
                     createSystemNotification(`del_req_${change.doc.id}`, 'تم الحذف 🗑️', 'تم حذف طلب صيانة من النظام', 'del', userEmail);
                }
            });
        });

    // 2. مراقبة العملاء
    window.db.collection('clients').where('createdAt', '>', notifState.sessionStart)
        .onSnapshot(snapshot => {
            snapshot.docChanges().forEach(change => {
                if (change.type === 'added') {
                    const d = change.doc.data();
                    createSystemNotification(`client_${change.doc.id}`, 'عميل جديد 👤', `تم إضافة: ${d.name}`, 'client', d.createdBy);
                }
                if (change.type === 'removed') {
                     createSystemNotification(`del_client_${change.doc.id}`, 'تم الحذف 🗑️', 'تم حذف عميل من قاعدة البيانات', 'del', userEmail);
                }
            });
        });

    // 3. مراقبة تسجيل الدخول
    window.db.collection('logs').where('action', '==', 'تسجيل دخول').where('createdAt', '>', notifState.sessionStart)
        .onSnapshot(snapshot => {
            snapshot.docChanges().forEach(change => {
                if (change.type === 'added') {
                    const d = change.doc.data();
                    if(d.empEmail !== userEmail) {
                         createSystemNotification(`login_${change.doc.id}`, 'تسجيل دخول 🔓', `الموظف: ${d.empEmail}`, 'login', d.empEmail);
                    }
                }
            });
        });
}

// --- ACTIONS ---

export async function createSystemNotification(id, title, body, type, creatorEmail, timestamp = null) {
    const ref = window.db.collection('system_notifications').doc(id);
    try {
        await ref.set({
            title: title,
            body: body,
            type: type,
            createdAt: timestamp || firebase.firestore.FieldValue.serverTimestamp(),
            createdBy: creatorEmail || 'system',
            readBy: firebase.firestore.FieldValue.arrayUnion(), 
            clearedBy: firebase.firestore.FieldValue.arrayUnion() 
        }, { merge: true });
    } catch (e) {}
}

export async function syncMissedNotifications() {
    try {
        const reqs = await window.db.collection('requests').orderBy('createdAt', 'desc').limit(10).get();
        reqs.forEach(doc => {
            const d = doc.data();
            createSystemNotification(`req_${doc.id}`, 'طلب صيانة جديد 🛠️', `العميل: ${d.clientName || 'غير معروف'}`, 'new_req', d.createdBy, d.createdAt);
        });
    } catch(e) {}

    try {
        const clients = await window.db.collection('clients').orderBy('createdAt', 'desc').limit(5).get();
        clients.forEach(doc => {
            const d = doc.data();
            createSystemNotification(`client_${doc.id}`, 'عميل جديد 👤', `تم إضافة: ${d.name}`, 'client', d.createdBy, d.createdAt);
        });
    } catch(e) {}
}

export async function markAllAsRead() {
    if (!window.currentUser) return;
    const userEmail = window.currentUser.email;
    const batch = window.db.batch();
    let hasUpdates = false;

    notifState.allNotifications.forEach(notif => {
        if (!notif.isRead) {
            const ref = window.db.collection('system_notifications').doc(notif.id);
            batch.update(ref, {
                readBy: firebase.firestore.FieldValue.arrayUnion(userEmail)
            });
            hasUpdates = true;
        }
    });

    if (hasUpdates) {
        try { await batch.commit(); } catch (e) {}
    }
}

export async function clearAllNotifications() {
    if (notifState.allNotifications.length === 0) return;

    const userEmail = window.currentUser.email;
    const batch = window.db.batch();

    notifState.allNotifications.forEach(notif => {
        const ref = window.db.collection('system_notifications').doc(notif.id);
        batch.update(ref, {
            readBy: firebase.firestore.FieldValue.arrayUnion(userEmail),
            clearedBy: firebase.firestore.FieldValue.arrayUnion(userEmail)
        });
    });

    setNotifications([]);
    renderNotificationList();
    updateBellCount(0);

    try { await batch.commit(); } catch(e) {}
}