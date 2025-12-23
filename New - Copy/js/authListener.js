// js/authListener.js
import { authState, setTempLoginPosition } from './state.js';
import { saveLoginLog } from './logs.js';
// 1. استدعاء ملف الإشعارات (موجود سابقاً)
import { initNotificationSystem } from './notificationsActions.js'; 
// +++ جديد: استدعاء دالة فتح البوابة عشان نستخدمها تحت +++
import { openPortalFromSidebar } from './employeePortal.js';

export function initAuthListener() {
    // 1. منع حفظ الجلسة
    auth.setPersistence(firebase.auth.Auth.Persistence.NONE);

    auth.onAuthStateChanged(async u => {
        document.querySelector('.btn-login-pro')?.classList.remove('btn-loading');

        if(u) {
            // +++ فحص الحظر +++
            const banCheck = await db.collection('banned_users').where('email', '==', u.email).get();
            if(!banCheck.empty) {
                await auth.signOut();
                alert('⛔ عذراً، هذا الحساب محظور من قبل الإدارة.');
                document.getElementById('loginScreen').style.display='flex';
                document.getElementById('app').style.display='none';
                return;
            }

            let docRef = db.collection('users').doc(u.uid);
            let d = await docRef.get();
            
            if (!d.exists) {
                docRef = db.collection('users').doc(u.email);
                d = await docRef.get();
            }
            
            // +++ فحص الحذف المؤقت +++
            if (d.exists && d.data().isDeleted === true) {
                await auth.signOut();
                alert('⚠️ هذا الحساب تم حذفه. يرجى مراجعة الإدارة لاستعادته.');
                document.getElementById('loginScreen').style.display='flex';
                document.getElementById('app').style.display='none';
                return;
            }
            
            if (!d.exists) {
                await auth.signOut();
                alert('⛔ بيانات هذا الحساب غير متوفرة.');
                document.getElementById('loginScreen').style.display='flex';
                document.getElementById('app').style.display='none';
                return; 
            }

            // ============================================================
            // +++ معالجة الدخول الناجح +++
            // ============================================================
            const processLoginWithLocation = (pos) => {
                window.currentUser = u; 
                let role = d.data().role || 'employee';
                window.currentUserRole = role; 
                
                window.currentUserPermissions = d.data().permissions || {};
        
                let name = d.data().name || u.email.split('@')[0];
                let userPhoto = d.data().photoURL || '';
        
                // تسجيل الدخول في السجلات
                if (!sessionStorage.getItem('login_recorded')) {
                    let deviceType = "جهاز غير معروف";
                    const ua = navigator.userAgent;
                    if (/Mobi|Android/i.test(ua)) deviceType = "📱 موبايل (Mobile)";
                    else deviceType = "💻 كمبيوتر (PC/Laptop)";
        
                    const link = `https://www.google.com/maps?q=${pos.coords.latitude},${pos.coords.longitude}`;
                    saveLoginLog(u.email, deviceType, link);

                    sessionStorage.setItem('login_recorded', 'true');
                }
        
                // تنسيق الواجهة حسب الصلاحيات
                document.body.classList.toggle('is-employee', role !== 'admin');
                document.body.classList.toggle('is-admin', role === 'admin'); 
                
                if(role === 'admin') {
                    document.querySelectorAll('.admin-only').forEach(el => el.style.display = ''); 
                    ['dashboard', 'requestsLog', 'addClient', 'clients', 'maintenance'].forEach(id => {
                        const btn = document.getElementById('navBtn_' + id);
                        if(btn) btn.style.display = '';
                    });
                    const chatWidget = document.querySelector('.chat-widget');
                    if (chatWidget) chatWidget.style.display = 'flex';
                } else {
                    document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'none');
                    const dashBtn = document.getElementById('navBtn_dashboard');
                    if (dashBtn) dashBtn.style.display = (currentUserPermissions['view_dashboard'] !== false) ? '' : 'none';
                    const reqBtn = document.getElementById('navBtn_requestsLog');
                    if (reqBtn) reqBtn.style.display = (currentUserPermissions['view_requests'] !== false) ? '' : 'none';
                    const addCBtn = document.getElementById('navBtn_addClient');
                    if (addCBtn) addCBtn.style.display = (currentUserPermissions['add_client'] !== false) ? '' : 'none';
                    const clBtn = document.getElementById('navBtn_clients');
                    if (clBtn) clBtn.style.display = (currentUserPermissions['view_clients'] !== false) ? '' : 'none';
                    const maintBtn = document.getElementById('navBtn_maintenance');
                    if (maintBtn) maintBtn.style.display = (currentUserPermissions['create_request'] !== false) ? '' : 'none';
                    const chatWidget = document.querySelector('.chat-widget');
                    if (chatWidget) {
                            if (currentUserPermissions['use_chat'] === false) chatWidget.style.display = 'none';
                            else chatWidget.style.display = 'flex';
                    }
                }
        
                document.getElementById('dashUserName').innerText = escapeHtml(name); 
                
                if(document.getElementById('headerUserRole')) {
                    const roleEl = document.getElementById('headerUserRole');
                    roleEl.classList.remove('admin-badge', 'emp-badge');
                    if (role === 'admin') {
                        roleEl.innerHTML = '👑 مدير'; roleEl.classList.add('admin-badge'); 
                    } else {
                        roleEl.innerHTML = '👨‍💼 موظف'; roleEl.classList.add('emp-badge'); 
                    }
                }
        
                const dashImg = document.getElementById('dashWelcomeAvatar');
                const dashPh = document.getElementById('dashWelcomePlaceholder');
                if(userPhoto) {
                    dashImg.src = userPhoto; dashImg.style.display = 'block'; dashPh.style.display = 'none';
                } else {
                    dashImg.style.display = 'none'; dashPh.style.display = 'flex';
                    dashPh.innerText = name.charAt(0).toUpperCase();
                }
        
                document.getElementById('settingUserName').innerText = escapeHtml(name);
                document.getElementById('settingUserEmail').innerText = u.email;
                
                const setRoleEl = document.getElementById('settingUserRole');
                if (role === 'admin') {
                    setRoleEl.innerHTML = '👑 مدير';
                    setRoleEl.className = 'header-role-badge admin-badge'; 
                } else {
                    setRoleEl.innerHTML = '👨‍💼 موظف';
                    setRoleEl.className = 'header-role-badge emp-badge'; 
                }
        
                // ============================================================
                // +++ هنا التعديل الجديد (التوجيه للبوابة أو الداشبورد) +++
                // ============================================================
                const targetPortal = sessionStorage.getItem('targetPortal');
                
                if (targetPortal === 'employee') {
                    // 1. لو المستخدم داس على زرار الموظفين -> وديه البوابة
                    document.getElementById('loginScreen').style.display = 'none';
                    document.getElementById('app').style.display = 'none'; // تأكد إن الداشبورد مخفية
                    openPortalFromSidebar(); // افتح البوابة
                } else {
                    // 2. لو دخول عادي -> كمل الكود القديم وافتح الداشبورد
                    document.getElementById('loginScreen').style.display='none';
                    document.getElementById('app').style.display='block';
                    document.getElementById('connDot').style.background='#10b981';
            
                    // التوجيه للصفحة المناسبة (داخل الداشبورد)
                    if (role !== 'admin' && currentUserPermissions['view_dashboard'] === false) {
                            if(currentUserPermissions['view_requests'] !== false && typeof nav === 'function') nav('requestsLog');
                            else if(currentUserPermissions['create_request'] !== false && typeof nav === 'function') nav('maintenance'); 
                            else if(currentUserPermissions['add_client'] !== false && typeof nav === 'function') nav('addClient');
                            else if(typeof nav === 'function') nav('settings'); 
                    } else {
                        if(typeof nav === 'function') nav('dashboard');
                    }
                }
                // ============================================================
                
                // تشغيل الخدمات
                if(typeof startSync === 'function') startSync();
                if(typeof setupChatListeners === 'function') setupChatListeners();

                // 2. تشغيل الإشعارات
                console.log("🔔 Starting Notifications from AuthListener...");
                initNotificationSystem();
            };

            if (authState.tempLoginPosition) {
                processLoginWithLocation(authState.tempLoginPosition);
                setTempLoginPosition(null); 
            } else {
                navigator.geolocation.getCurrentPosition(
                    processLoginWithLocation,
                    (err) => {
                        alert('⛔ يجب تفعيل الـ GPS والسماح للمتصفح بالوصول للموقع للدخول للنظام.');
                        auth.signOut();
                        document.getElementById('loginScreen').style.display='flex';
                        document.getElementById('app').style.display='none';
                    },
                    { enableHighAccuracy: true }
                );
            }
            
        } else {
            // حالة الخروج
            document.getElementById('loginScreen').style.display='flex';
            document.getElementById('app').style.display='none';
            // نخفي البوابة كمان عشان لو عمل خروج وهو فيها
            const empPortal = document.getElementById('employeePortalPage');
            if(empPortal) empPortal.style.display = 'none';

            const emailSelect = document.getElementById('loginEmail');
            if(emailSelect) emailSelect.value = ""; 
            document.getElementById('loginPass').value = '';
            window.currentUserRole = null; 
            window.currentUserPermissions = {};
            sessionStorage.removeItem('login_recorded');
            sessionStorage.removeItem('targetPortal'); // مسح العلامة عند الخروج
        }
    });
}