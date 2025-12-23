// authActions.js
import { authState, setTempLoginPosition } from './state.js';
import { initEmployeePortal } from './employeePortal.js'; // استدعاء دالة التهيئة

export function login() {
    performLogin(false); // دخول عادي للداشبورد
}

// دالة جديدة لدخول الموظفين المباشر
export function loginAsEmployee() {
    performLogin(true); // true تعني حولني للبوابة
}

function performLogin(isPortalMode) {
    const e = document.getElementById('loginEmail').value;
    const p = document.getElementById('loginPass').value;
    const btn = isPortalMode ? document.getElementById('btnEmpLogin') : document.querySelector('.btn-login-pro');
    const loginError = document.getElementById('loginError');
    
    loginError.style.display = 'none';

    if(!e || !p) {
        loginError.innerText = "يرجى اختيار الحساب وإدخال كلمة المرور";
        loginError.style.display = 'block';
        return;
    }

    if(btn) btn.classList.add('btn-loading');

    if(!navigator.geolocation) {
        if(btn) btn.classList.remove('btn-loading');
        alert('المتصفح لا يدعم تحديد الموقع!');
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (pos) => {
            setTempLoginPosition(pos);
            
            // حفظ معلومة إننا داخلين وضع البوابة في التخزين المؤقت
            if(isPortalMode) {
                sessionStorage.setItem('targetPortal', 'employee');
            } else {
                sessionStorage.removeItem('targetPortal');
            }

            auth.signInWithEmailAndPassword(e,p).then(() => {
                // النجاح هيتم التعامل معه في authListener
                // بس لو ده وضع البوابة، هنحتاج نشغل التهيئة
                if(isPortalMode) {
                   setTimeout(() => initEmployeePortal(), 1000);
                }
            }).catch(err => {
                if(btn) btn.classList.remove('btn-loading');
                loginError.style.display = 'block'; 
                loginError.innerText = "خطأ في كلمة المرور";
                setTempLoginPosition(null); 
            });
        },
        (err) => {
            if(btn) btn.classList.remove('btn-loading');
            alert('⛔ يجب السماح بتحديد الموقع لتسجيل الدخول.');
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
}

export function resetPass() {
    const e = document.getElementById('loginEmail').value;
    if(!e) return alert('اختر الحساب أولاً');
    auth.sendPasswordResetEmail(e).then(()=>alert('تم إرسال رابط التعيين'));
}

export function logout() { 
    if(confirm('خروج؟')) {
        if (typeof updateUserStatus === 'function') updateUserStatus('offline');
        if (typeof unsubscribeMsgIn !== 'undefined') unsubscribeMsgIn();
        if (typeof unsubscribeMsgOut !== 'undefined') unsubscribeMsgOut();
        
        window.chatMessages = {};
        window.unreadMessages = {};
        window.activeChatPartner = null;
        
        sessionStorage.removeItem('login_recorded');
        sessionStorage.removeItem('targetPortal'); // مسح وضع البوابة عند الخروج
        auth.signOut(); 
        
        // إعادة تحميل الصفحة لضمان تنظيف كل شيء
        location.reload();
    }
}