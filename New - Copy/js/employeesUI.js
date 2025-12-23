// js/employeesUI.js
import { hasPermission } from './permissions.js';
import { availablePermissions } from './permissions.js'; // نحتاجها لرسم الـ Checkboxes
import { escapeHtml } from './utils.js';

// --- RENDER EMPLOYEES ---
export function renderEmployees() {
    const con = document.getElementById('empList');
    
    // حماية إضافية
    if (!hasPermission('view_employees')) {
        con.innerHTML = '<div style="text-align:center; padding:20px; color:var(--danger)">⛔ ليس لديك صلاحية لعرض قائمة الموظفين</div>';
        return;
    }

    let htmlContent = '<div class="emp-grid">';

    // استخدام المتغير العام users
    const activeUsers = (window.users || []).filter(u => !u.isDeleted);

    activeUsers.forEach(u => {
        const isAdmin = u.role === 'admin';
        const roleClass = isAdmin ? 'is-admin' : 'is-employee';
        const roleText = isAdmin ? '👑 مدير النظام' : '👨‍💼 موظف';
        const avatarChar = u.name ? u.name.charAt(0).toUpperCase() : '?';

        let actionsHtml = '';
        if(window.currentUserRole === 'admin') {
            actionsHtml = `
            <div style="display:flex; justify-content:center; gap:10px; border-top:1px solid var(--border); padding-top:15px">
                <button class="btn-icon-sm" onclick="showEmpWork('${escapeHtml(u.email)}')" title="عرض الأعمال">📊</button>
                <button class="btn-icon-sm" onclick="showLoginLogs('${escapeHtml(u.email)}')" title="سجل الدخول" style="color:var(--accent); border-color:var(--accent)">🕒</button>
                <button class="btn-icon-sm" onclick="openEditEmp('${u.id}')" title="تعديل">✏️</button>
                <button class="btn-icon-sm" style="color:var(--danger); border-color:var(--danger)" onclick="deleteEmp('${u.id}')" title="حذف (سلة المهملات)">🗑️</button>
            </div>`;
        } else {
            actionsHtml = `<div style="padding-top:15px; border-top:1px solid var(--border); color:#94a3b8; font-size:0.8em">للمشاهدة فقط</div>`;
        }

        htmlContent += `
        <div class="emp-card-pro ${roleClass}">
            <div class="emp-avatar-box">${avatarChar}</div>
            <div class="emp-name">${escapeHtml(u.name)}</div>
            <div class="role-badge-pro">${roleText}</div>
            <div style="font-size:0.9em; opacity:0.7; margin-bottom:20px; word-break:break-all">${escapeHtml(u.email)}</div>
            ${actionsHtml}
        </div>`;
    });
    
    htmlContent += '</div>';
    con.innerHTML = htmlContent;
}

// --- PERMISSIONS UI ---
export function openPermissionsModal() {
    const sel = document.getElementById('permUserSelect');
    sel.innerHTML = '<option value="">-- اختر موظفاً --</option>';
    
    const emps = (window.users || []).filter(u => u.role !== 'admin' && !u.isDeleted);
    emps.forEach(u => {
        const opt = document.createElement('option');
        opt.value = u.id;
        opt.innerText = u.name + ' (' + u.email + ')';
        sel.appendChild(opt);
    });

    const container = document.getElementById('permCheckboxes');
    container.innerHTML = '';
    
    // استيراد availablePermissions من ملف الصلاحيات
    for (const [key, label] of Object.entries(availablePermissions)) {
        const div = document.createElement('div');
        div.style.cssText = "display:flex; align-items:center; gap:10px; padding:10px; background:var(--bg-secondary); border-radius:5px; border:1px solid var(--border)";
        div.innerHTML = `
            <input type="checkbox" id="perm_${key}" checked style="width:20px; height:20px; cursor:pointer; accent-color:var(--accent)">
            <label for="perm_${key}" style="cursor:pointer; font-weight:500; font-size:0.95em">${label}</label>
        `;
        container.appendChild(div);
    }

    document.getElementById('modalOverlay').style.display = 'block';
    document.getElementById('modalPermissions').style.display = 'block';
}

export function loadUserPermissions(userId) {
    if (!userId) return;
    const u = (window.users || []).find(x => x.id === userId);
    
    document.querySelectorAll('[id^="perm_"]').forEach(cb => cb.checked = true);
    
    if (u && u.permissions) {
        for (const [key, val] of Object.entries(u.permissions)) {
            const cb = document.getElementById('perm_' + key);
            if (cb) cb.checked = val;
        }
    }
}

// --- LOGS UI ---
export async function showLoginLogs(email) {
    const con = document.getElementById('loginLogsContent'); 
    con.innerHTML = '<div style="text-align:center; padding:20px;">جارِ تحميل سجل الدخول... ⏳</div>';
    document.getElementById('modalOverlay').style.display='block';
    document.getElementById('loginLogsModal').style.display='block';

    try {
        const snapshot = await window.db.collection('logs')
            .where('empEmail', '==', email)
            .where('action', '==', 'تسجيل دخول')
            .get();
        
        if(snapshot.empty) {
            con.innerHTML='<div style="text-align:center; padding:20px; color:#64748b"><div style="font-size:2em">📭</div><p>لا يوجد سجل دخول</p></div>';
            return;
        }
        
        let logs = [];
        snapshot.forEach(doc => logs.push(doc.data()));
        
        logs.sort((a,b) => {
            const da = a.createdAt ? a.createdAt.toDate() : new Date(0);
            const db = b.createdAt ? b.createdAt.toDate() : new Date(0);
            return db - da;
        });

        let html = '<table class="inv-table"><thead><tr><th>التاريخ</th><th>الجهاز</th><th>الموقع</th></tr></thead><tbody>';
        
        logs.forEach(l => {
            const dateStr = l.createdAt ? l.createdAt.toDate().toLocaleString('ar-EG') : '-';
            let locHtml = '<span style="color:#aaa">غير متوفر</span>';
            
            if(l.location && l.location.startsWith('http')) {
                locHtml = `<a href="${l.location}" target="_blank" style="text-decoration:none; font-weight:bold; color:var(--accent)">📍 عرض الخريطة</a>`;
            } else if (l.location) {
                locHtml = `<span style="color:#ef4444; font-size:0.9em">${l.location}</span>`;
            }

            html += `<tr>
                <td style="direction:ltr; font-size:0.9em; font-weight:bold">${dateStr}</td>
                <td>${escapeHtml(l.details.replace('الجهاز: ', ''))}</td>
                <td>${locHtml}</td>
            </tr>`;
        });
        
        html += '</tbody></table>';
        con.innerHTML = html;
    } catch (error) { 
        con.innerHTML = `<div style="text-align:center; color:#ef4444;">⚠️ حدث خطأ في تحميل البيانات.</div>`; 
    }
}

export async function showEmpWork(email) {
    const con = document.getElementById('empWorkContent'); 
    con.innerHTML = '<div style="text-align:center; padding:20px;">جارِ تحميل السجل... ⏳</div>';
    document.getElementById('modalOverlay').style.display='block';
    document.getElementById('empWorkModal').style.display='block';

    try {
        const snapshot = await window.db.collection('logs').where('empEmail', '==', email).get();
        if(snapshot.empty) {
            con.innerHTML='<div style="text-align:center; padding:20px; color:#64748b"><div style="font-size:2em">📭</div><p>لا يوجد سجل نشاط</p></div>';
            return;
        }
        
        let logs = [];
        snapshot.forEach(doc => logs.push(doc.data()));
        
        logs.sort((a,b) => {
            const da = a.createdAt ? a.createdAt.toDate() : new Date(0);
            const db = b.createdAt ? b.createdAt.toDate() : new Date(0);
            return db - da;
        });

        logs = logs.filter(l => l.action !== 'تسجيل دخول');

        let html = '<table class="inv-table"><thead><tr><th>الإجراء</th><th>التفاصيل</th><th>الوقت</th></tr></thead><tbody>';
        
        logs.forEach(l => {
            const dateStr = l.createdAt ? l.createdAt.toDate().toLocaleString('ar-EG') : '-';
            let actionColor = l.action === 'إضافة عميل' ? 'color:#10b981' : 'color:#2563eb';
            
            html += `<tr>
                <td style="font-weight:bold; ${actionColor}">${escapeHtml(l.action)}</td>
                <td>${escapeHtml(l.details)}</td>
                <td style="direction:ltr; font-size:0.85em; color:#64748b">${dateStr}</td>
            </tr>`;
        });
        
        html += '</tbody></table>';
        con.innerHTML = html;
    } catch (error) { 
        con.innerHTML = `<div style="text-align:center; color:#ef4444;">⚠️ حدث خطأ في تحميل البيانات.</div>`; 
    }
}

// --- MODAL OPENERS ---
export function openEditEmp(id) {
    const u = (window.users || []).find(x => x.id === id);
    if(!u) return;
    
    document.getElementById('editEmpEmailHidden').value = id; 
    document.getElementById('editEmpName').value = u.name;
    document.getElementById('editEmpRole').value = u.role;
    
    document.getElementById('modalOverlay').style.display='block';
    document.getElementById('editUserModal').style.display='block';
}

export function openAddUser() {
    document.getElementById('newEmpName').value = '';
    document.getElementById('newEmpEmail').value = '';
    document.getElementById('newEmpPass').value = '';
    document.getElementById('newEmpPassConfirm').value = '';
    document.getElementById('newEmpRole').value = 'employee'; 
    
    document.getElementById('modalOverlay').style.display='block';
    document.getElementById('addUserModal').style.display='block';
}