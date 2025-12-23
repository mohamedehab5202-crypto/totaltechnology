// js/employeesActions.js
import { closeModals } from './uiHelpers.js';
import { availablePermissions } from './permissions.js';

export async function saveUserPermissions() {
    const userId = document.getElementById('permUserSelect').value;
    if (!userId) return alert('يرجى اختيار موظف أولاً');

    let newPerms = {};
    for (const key of Object.keys(availablePermissions)) {
        const cb = document.getElementById('perm_' + key);
        if (cb) {
            newPerms[key] = cb.checked;
        }
    }

    try {
        await window.db.collection('users').doc(userId).update({
            permissions: newPerms
        });
        alert('تم حفظ الصلاحيات بنجاح ✅');
        closeModals();
    } catch (e) {
        alert('خطأ في الحفظ: ' + e.message);
    }
}

export async function saveEmpChanges() {
    const id = document.getElementById('editEmpEmailHidden').value;
    const newName = document.getElementById('editEmpName').value;
    const newRole = document.getElementById('editEmpRole').value;
    
    if(!newName) return alert('الاسم مطلوب');
    
    try {
        await window.db.collection('users').doc(id).update({ 
            name: newName, 
            role: newRole 
        });
        alert('تم تعديل بيانات الموظف بنجاح ✅'); 
        closeModals();
    } catch(e) { 
        alert('خطأ: ' + e.message); 
    }
}

export async function deleteEmp(id) {
    if(id === window.currentUser.uid || id === window.currentUser.email) {
        return alert('مينفعش تحذف نفسك وأنت مسجل دخول!');
    }
    
    if(confirm('هل أنت متأكد من نقل هذا الموظف إلى المحذوفات؟ 🗑️\n(يمكنك استعادته لاحقاً من زر المحظورين والمحذوفين)')) {
        try { 
            await window.db.collection('users').doc(id).update({
                isDeleted: true,
                deletedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            alert('تم نقل الموظف إلى المحذوفات ✅'); 
        } 
        catch(e) { 
            alert('خطأ: ' + e.message); 
        }
    }
}

// --- CREATE NEW USER (With Recovery Feature) ---
export async function createNewUser() {
    const e = document.getElementById('newEmpEmail').value;
    const p = document.getElementById('newEmpPass').value;
    const pConfirm = document.getElementById('newEmpPassConfirm').value;
    const n = document.getElementById('newEmpName').value;
    const r = document.getElementById('newEmpRole').value;

    if(!e || !p || !n) return alert('يرجى ملء جميع البيانات');
    if (p !== pConfirm) return alert('❌ كلمة المرور غير متطابقة!');
    
    // إنشاء تطبيق فايربيس ثانوي لإنشاء المستخدم دون الخروج من الحساب الحالي
    let app2;
    // جلب الإعدادات من التطبيق الحالي لضمان عملها
    const config = firebase.app().options; 

    try { 
        app2 = firebase.initializeApp(config, "App2"); 
    } 
    catch(err) { 
        app2 = firebase.apps.find(a => a.name === "App2"); 
    }

    try {
        const res = await app2.auth().createUserWithEmailAndPassword(e, p);
        
        // لو نجح في الإنشاء (حساب جديد تماماً)
        await window.db.collection('users').doc(res.user.uid).set({
            name: n, 
            email: e, 
            role: r,
            isDeleted: false
        });
        
        alert('تم إنشاء الموظف بنجاح ✅'); 
        closeModals(); 
    } catch(err) { 
        // +++ حل مشكلة الحساب العالق +++
        if (err.code === 'auth/email-already-in-use') {
            const tryRestore = confirm('⚠️ هذا البريد مسجل بالفعل في النظام ولكن لا يظهر في القائمة.\n\nهل تريد محاولة استعادته وتفعيله بنفس كلمة المرور المدخلة؟');
            if(tryRestore) {
                try {
                    // نحاول نسجل دخول بالبيانات دي
                    const loginRes = await app2.auth().signInWithEmailAndPassword(e, p);
                    
                    // لو الباسورد صح، هنرجع ننشئ ملفه في قاعدة البيانات
                    await window.db.collection('users').doc(loginRes.user.uid).set({
                        name: n, 
                        email: e, 
                        role: r,
                        isDeleted: false,
                        restoredAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                    
                    alert('✅ تم استعادة الحساب وتفعيله بنجاح!\nسيظهر الآن في القائمة.');
                    closeModals();
                    
                } catch(loginErr) {
                    if(loginErr.code === 'auth/wrong-password') {
                        alert('❌ كلمة المرور غير صحيحة للحساب القديم.\nلا يمكن استعادته إلا بكلمة المرور الصحيحة.');
                    } else {
                        alert('فشل الاستعادة: ' + loginErr.message);
                    }
                }
            }
        } else { 
            alert('خطأ: ' + err.message); 
        }
    } finally { 
        if(app2) app2.delete(); 
    }
}