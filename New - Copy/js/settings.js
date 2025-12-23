// js/settings.js

export function openSettingModal(type) {
    document.getElementById('modalOverlay').style.display='block';
    if(type === 'profile') {
        document.getElementById('modalProfile').style.display='block';
        // يفترض وجود مصفوفة users global أو يتم جلبها
        const u = window.users.find(x => x.email === window.currentUser.email);
        if(u) {
            document.getElementById('myName').value = u.name || '';
            document.getElementById('myPhotoURL').value = u.photoURL || '';
            document.getElementById('myDOB').value = u.dob || '';
            updateAvatarPreview();
        }
    } else if(type === 'security') {
        document.getElementById('modalSecurity').style.display='block';
        document.getElementById('setCurrPass').value='';
        document.getElementById('setNewPass').value='';
        document.getElementById('setEmailPass').value='';
        document.getElementById('setNewEmail').value='';
    } else if(type === 'system') {
        document.getElementById('modalSystem').style.display='block';
        if(window.systemConfig) {
            document.getElementById('confName').value = window.systemConfig.name;
            document.getElementById('confSlogan').value = window.systemConfig.slogan;
            document.getElementById('confLogo').value = window.systemConfig.logo;
        }
    }
}

export function updateAvatarPreview() {
    const url = document.getElementById('myPhotoURL').value;
    const img = document.getElementById('previewAvatar');
    const ph = document.getElementById('previewAvatarPlaceholder');
    if(url) {
        img.src = url; img.style.display = 'block'; ph.style.display = 'none';
    } else {
        img.style.display = 'none'; ph.style.display = 'block';
    }
}

export async function saveMyProfile() {
    const name = document.getElementById('myName').value;
    const photo = document.getElementById('myPhotoURL').value;
    const dob = document.getElementById('myDOB').value;
    if(!name) return alert('الاسم مطلوب');
    try {
        const snap = await window.db.collection('users').where('email', '==', window.currentUser.email).get();
        if(!snap.empty) {
            await snap.docs[0].ref.update({ name: name, photoURL: photo, dob: dob });
            alert('تم حفظ الملف الشخصي ✅');
            if(typeof closeModals === 'function') closeModals();
            
            // تحديث الواجهة فوراً
            document.getElementById('dashUserName').innerText = escapeHtml(name);
            const dashImg = document.getElementById('dashWelcomeAvatar');
            const dashPh = document.getElementById('dashWelcomePlaceholder');
            if(photo) {
                dashImg.src = photo; dashImg.style.display = 'block'; dashPh.style.display = 'none';
            } else {
                dashImg.style.display = 'none'; dashPh.style.display = 'flex';
                dashPh.innerText = name.charAt(0).toUpperCase();
            }
            updateSettingsUI(); // تحديث شاشة الإعدادات كمان
        }
    } catch(e) { alert('خطأ: ' + e.message); }
}

export function updateSettingsUI() {
    // التأكد من وجود المتغيرات
    const usersList = window.users || [];
    const currUser = window.currentUser;
    if(!currUser) return;

    const u = usersList.find(x => x.email === currUser.email);
    if(u) {
        document.getElementById('settingUserName').innerText = escapeHtml(u.name);
        document.getElementById('settingUserEmail').innerText = u.email;
        
        // === كود التاج والمنصب (المعدل) ===
        const roleEl = document.getElementById('settingUserRole');
        if (roleEl) {
            if (u.role === 'admin') {
                roleEl.innerHTML = '👑 مدير'; 
                roleEl.className = 'header-role-badge admin-badge'; 
            } else {
                roleEl.innerHTML = '👨‍💼 موظف';
                roleEl.className = 'header-role-badge emp-badge'; 
            }
        }
        // ================================

        const hImg = document.getElementById('headerAvatar');
        const hPh = document.getElementById('headerAvatarPlaceholder');
        if(u.photoURL) {
            if(hImg) { hImg.src = u.photoURL; hImg.style.display = 'flex'; }
            if(hPh) hPh.style.display = 'none';
        } else {
            if(hImg) hImg.style.display = 'none';
            if(hPh) hPh.style.display = 'flex';
        }

        const idEl = document.getElementById('settingUserId');
        if(idEl) idEl.innerText = u.id ? u.id.substring(0,8).toUpperCase() : 'N/A';
        
        const dobEl = document.getElementById('settingUserDob');
        if(dobEl) dobEl.innerText = u.dob || 'غير محدد';
        
        if(currUser.metadata) {
             const joinDate = new Date(currUser.metadata.creationTime).toLocaleDateString('ar-EG');
             const joinedEl = document.getElementById('settingUserJoined');
             if(joinedEl) joinedEl.innerText = joinDate;
             
             const lastLogin = new Date(currUser.metadata.lastSignInTime).toLocaleString('ar-EG');
             const loginEl = document.getElementById('settingUserLastLogin');
             if(loginEl) loginEl.innerText = lastLogin;
        } else {
             const joinedEl = document.getElementById('settingUserJoined');
             if(joinedEl) joinedEl.innerText = '-';
             const loginEl = document.getElementById('settingUserLastLogin');
             if(loginEl) loginEl.innerText = '-';
        }
    }
}

export async function saveSystemConfig() {
    const n = document.getElementById('confName').value;
    const s = document.getElementById('confSlogan').value;
    const l = document.getElementById('confLogo').value;
    if(!n) return alert('اسم الشركة مطلوب');
    try {
        await window.db.collection('settings').doc('config').set({ name: n, slogan: s, logo: l });
        alert('تم حفظ إعدادات النظام بنجاح ✅');
        if(typeof closeModals === 'function') closeModals();
    } catch(e) { alert('خطأ في الحفظ: ' + e.message); }
}

export async function reauthenticate(password) {
    const cred = firebase.auth.EmailAuthProvider.credential(window.currentUser.email, password);
    try { await window.currentUser.reauthenticateWithCredential(cred); return true; } 
    catch(e) { alert('❌ كلمة المرور الحالية غير صحيحة'); return false; }
}

export async function changeUserPassword() {
    const curr = document.getElementById('setCurrPass').value;
    const newP = document.getElementById('setNewPass').value;
    if(!curr || !newP) return alert('يرجى ملء الحقول');
    if(newP.length < 6) return alert('كلمة المرور الجديدة ضعيفة (6 أحرف على الأقل)');
    const authorized = await reauthenticate(curr);
    if(authorized) {
        try { 
            await window.currentUser.updatePassword(newP); 
            alert('✅ تم تغيير كلمة المرور بنجاح'); 
            if(typeof closeModals === 'function') closeModals(); 
        } 
        catch(e) { alert('خطأ: ' + e.message); }
    }
}

export async function changeUserEmail() {
    const currPass = document.getElementById('setEmailPass').value;
    const newEmail = document.getElementById('setNewEmail').value;
    if(!currPass || !newEmail) return alert('يرجى ملء الحقول');
    const authorized = await reauthenticate(currPass);
    if(authorized) {
        try {
            const oldEmail = window.currentUser.email;
            const snap = await window.db.collection('users').where('email', '==', oldEmail).get();
            if (!snap.empty) {
                const userData = snap.docs[0].data();
                const oldId = snap.docs[0].id;
                // إنشاء مستند جديد بالإيميل الجديد أو تحديث الحالي حسب الهيكلة
                // هنا سنقوم بتحديث الحقل فقط إذا كان الـ ID هو الـ UID
                // لو الـ ID هو الإيميل القديم، لازم ننقل البيانات
                
                await window.db.collection('users').doc(oldId).update({ email: newEmail });
            }
            await window.currentUser.verifyBeforeUpdateEmail(newEmail);
            alert('✅ تم تغيير البريد الإلكتروني بنجاح!\nوتم إرسال رابط تأكيد إلى (' + newEmail + ').');
            if(typeof closeModals === 'function') closeModals();
        } catch(e) { alert('خطأ: ' + e.message); }
    }
}