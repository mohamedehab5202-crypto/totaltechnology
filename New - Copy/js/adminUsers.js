// adminUsers.js

export function openBannedModal() {
    document.getElementById('modalOverlay').style.display='block';
    document.getElementById('modalBanned').style.display='block';
    
    const modal = document.getElementById('modalBanned');
    const firstTab = modal.querySelector('.act-tab');
    if(firstTab) {
        switchBanTab('banned', firstTab);
    }
}

export function switchBanTab(tabName, btn) {
    document.querySelectorAll('#modalBanned .act-tab').forEach(b => b.classList.remove('active'));
    if(btn) btn.classList.add('active');

    document.getElementById('tabBanned').style.display = tabName === 'banned' ? 'block' : 'none';
    document.getElementById('tabDeleted').style.display = tabName === 'deleted' ? 'block' : 'none';

    if(tabName === 'banned') renderBannedEmails();
    else renderDeletedUsers();
}

export async function renderBannedEmails() {
    const con = document.getElementById('bannedList');
    con.innerHTML = '<div style="text-align:center; padding:10px">جار التحميل...</div>';
    
    try {
        const snap = await db.collection('banned_users').orderBy('createdAt', 'desc').get();
        if(snap.empty) {
            con.innerHTML = '<div style="text-align:center; padding:20px; color:#aaa">لا توجد إيميلات محظورة</div>';
            return;
        }

        let html = '<table class="inv-table"><thead><tr><th>البريد الإلكتروني</th><th style="width:80px">إجراء</th></tr></thead><tbody>';
        snap.forEach(doc => {
             html += `<tr>
                <td style="font-weight:bold">${escapeHtml(doc.data().email)}</td>
                <td><button class="btn-icon-sm" style="color:white; background:#ef4444; border-color:#ef4444; width:100%" onclick="unbanEmail('${doc.id}')">🗑️ حذف</button></td>
             </tr>`;
        });
        html += '</tbody></table>';
        con.innerHTML = html;
    } catch(e) {
        con.innerHTML = '<div style="color:red">حدث خطأ</div>';
    }
}

export function renderDeletedUsers() {
    const con = document.getElementById('deletedList');
    const deleted = users.filter(u => u.isDeleted === true);
    
    if(deleted.length === 0) {
        con.innerHTML = '<div style="text-align:center; padding:20px; color:#aaa">سلة المحذوفات فارغة 🗑️</div>';
        return;
    }

    let html = '<table class="inv-table"><thead><tr><th>الاسم</th><th>الإيميل</th><th style="width:100px">استعادة</th></tr></thead><tbody>';
    deleted.forEach(u => {
         html += `<tr>
            <td style="font-weight:bold">${escapeHtml(u.name)}</td>
            <td style="font-size:0.9em">${escapeHtml(u.email)}</td>
            <td><button class="btn-icon-sm" style="color:white; background:#10b981; border-color:#10b981; width:100%" onclick="restoreUser('${u.id}')">♻️ استعادة</button></td>
         </tr>`;
    });
    html += '</tbody></table>';
    con.innerHTML = html;
}

export async function restoreUser(id) {
    if(confirm('هل تريد استعادة هذا الحساب وتفعيله مجدداً؟')) {
        try {
            await db.collection('users').doc(id).update({ 
                isDeleted: false,
                restoredAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            alert('تم استعادة الحساب بنجاح ✅');
            renderDeletedUsers(); 
            if(typeof renderEmployees === 'function') renderEmployees();
        } catch(e) {
            alert('خطأ: ' + e.message);
        }
    }
}

export async function addBanEmail() {
     const e = document.getElementById('newBanEmail').value;
     if(!e) return alert('أدخل البريد الإلكتروني');
     
     const check = await db.collection('banned_users').where('email', '==', e).get();
     if(!check.empty) return alert('هذا البريد محظور بالفعل');

     await db.collection('banned_users').add({
         email: e, 
         createdAt: firebase.firestore.FieldValue.serverTimestamp()
     });
     document.getElementById('newBanEmail').value = '';
     renderBannedEmails();
}

export async function unbanEmail(id) {
    if(confirm('هل أنت متأكد من رفع الحظر عن هذا الإيميل؟')) {
        await db.collection('banned_users').doc(id).delete();
        renderBannedEmails();
    }
}