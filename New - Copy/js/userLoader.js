// userLoader.js
export async function loadLoginUsers() {
    const sel = document.getElementById('loginEmail');
    if(!sel) return;

    try {
        const snap = await db.collection('users').orderBy('name').get();
        if(snap.empty) {
            sel.innerHTML = '<option value="">لا يوجد مستخدمين</option>';
            return;
        }

        let html = '<option value="" disabled selected>-- اختر الحساب --</option>';
        snap.forEach(doc => {
            const u = doc.data();
            if (!u.isDeleted) {
                html += `<option value="${u.email}">${escapeHtml(u.name)}</option>`;
            }
        });
        sel.innerHTML = html;
    } catch(e) {
        console.error("Error loading users:", e);
        sel.innerHTML = '<option value="">خطأ في التحميل</option>';
    }
}