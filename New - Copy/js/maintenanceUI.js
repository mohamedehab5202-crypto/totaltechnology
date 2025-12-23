// js/maintenanceUI.js
import { maintState, setReqFilterState } from './maintenanceState.js';
import { hasPermission, enforcePermission } from './permissions.js';
import { escapeHtml } from './utils.js';

// --- FILTER REQUESTS ---
export function setReqFilter(status, btn) {
    setReqFilterState(status);
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    if(btn) btn.classList.add('active');
    renderRequestsLog();
}

// --- GET STATUS COLORS ---
function getStatusColorBg(status) {
    if(status === 'new') return '#eff6ff';
    if(status === 'scheduled') return '#fffbeb';
    if(status === 'done') return '#f0fdf4';
    return '#fef2f2';
}

function getStatusColorText(status) {
    if(status === 'new') return '#2563eb';
    if(status === 'scheduled') return '#d97706';
    if(status === 'done') return '#10b981';
    return '#ef4444';
}

// --- CHANGE REQUEST STATUS (UI Logic) ---
export async function changeReqStatus(selectElem, id) {
    // --- حماية: تغيير الحالة ---
    if (!enforcePermission('change_req_status')) {
        selectElem.value = selectElem.getAttribute('data-val');
        return;
    }

    const newStatus = selectElem.value;
    selectElem.setAttribute('data-val', newStatus);
    
    const statusMap = { 
        'new': 'قيد الانتظار', 
        'scheduled': 'موعد محدد', 
        'done': 'تم الإصلاح', 
        'canceled': 'ملغي' 
    };

    if(newStatus === 'scheduled') {
        document.getElementById('statusReqId').value = id;
        const tomorrow = new Date(); 
        tomorrow.setDate(tomorrow.getDate() + 1);
        document.getElementById('statusDateInput').valueAsDate = tomorrow;
        document.getElementById('modalOverlay').style.display = 'block';
        document.getElementById('datePickerModal').style.display = 'block';
    } else {
        // التحديث المباشر للحالات الأخرى
        try {
            await window.db.collection('requests').doc(id).update({ status: newStatus });
            const req = (window.maintenanceReqs || []).find(r => r.id === id);
            await window.db.collection('logs').add({
                empEmail: window.currentUser.email,
                action: 'تغيير حالة طلب',
                details: `تغيير حالة طلب العميل (${req?req.clientName:'-'}) إلى: ${statusMap[newStatus]}`,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        } catch(e) {
            alert('خطأ في تحديث الحالة: ' + e.message);
        }
    }
}

// --- FILTER MAINTENANCE CLIENTS (SEARCH) ---
export function filterMaintClients() {
    const searchVal = document.getElementById('searchMaintInput').value.toLowerCase();
    const sel = document.getElementById('maintClientSelect');
    const currentVal = sel.value; 

    sel.innerHTML = '<option value="">-- اختر العميل من القائمة --</option>';

    const filtered = (window.clients || []).filter(c => {
         const name = (c.name || "").toLowerCase();
         const phone = (c.phone || "");
         return searchVal === "" || name.includes(searchVal) || phone.includes(searchVal);
    });

    filtered.sort((a,b) => (a.name||"").localeCompare(b.name||"")).forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.innerHTML = `${escapeHtml(c.name)} - ${escapeHtml(c.phone)}`;
        sel.appendChild(opt);
    });

     if(currentVal && filtered.find(c => c.id === currentVal)) {
        sel.value = currentVal;
    }
}

// --- FILL CLIENT SELECT ---
export function fillMaintenanceClientSelect() {
     if(document.getElementById('searchMaintInput')) {
         document.getElementById('searchMaintInput').value = '';
         filterMaintClients();
     }
}

// --- FILL CLIENT DETAILS CARD ---
export function fillMaintClientDetails() {
    const cid = document.getElementById('maintClientSelect').value;
    const card = document.getElementById('maintClientCard');
    const c = (window.clients || []).find(x => x.id === cid);
    
    if(c) {
        document.getElementById('mcName').innerText = escapeHtml(c.name);
        
        if(window.currentUserRole === 'admin') {
            document.getElementById('mcPhone').innerText = escapeHtml(c.phone);
        } else {
            document.getElementById('mcPhone').innerText = '*******01';
        }

        document.getElementById('mcAddr').innerText = escapeHtml(c.addr) || 'لا يوجد عنوان';
        document.getElementById('mcType').innerText = c.type || 'عادي';
        document.getElementById('mcAvatar').innerText = c.name.charAt(0).toUpperCase();

        if(c.location) {
            document.getElementById('mcLocContainer').innerHTML = 
                `<a href="${escapeHtml(c.location)}" target="_blank" style="color:var(--accent); text-decoration:none; font-weight:bold; font-size:0.9em">📍 عرض الموقع على الخريطة</a>`;
        } else {
            document.getElementById('mcLocContainer').innerHTML = '';
        }
        card.style.display = 'block';
    } else {
        card.style.display = 'none';
    }
}

// --- RENDER REQUESTS LOG ---
export function renderRequestsLog() {
    const q = document.getElementById('searchReqLog').value.toLowerCase();
    const con = document.getElementById('requestsLogContainer');
    
    if (!hasPermission('view_requests')) {
        con.innerHTML = '<div style="grid-column: 1/-1; text-align:center; padding:40px; color:var(--danger)"><div style="font-size:3em; margin-bottom:10px">⛔</div>ليس لديك صلاحية لعرض سجلات الصيانة</div>';
        return;
    }

    let htmlContent = '';
    const allReqs = window.maintenanceReqs || [];

    // فلترة الطلبات (تم التعديل للبحث برقم الطلب)
    let filtered = allReqs.filter(r => {
        const statusMatch = (maintState.currentReqFilter === 'all') || (r.status === maintState.currentReqFilter);
        const searchMatch = (r.clientName || '').toLowerCase().includes(q) 
                         || (r.clientPhone || '').includes(q) 
                         || (r.requestId && r.requestId.toString().includes(q)) // ✅ إضافة البحث برقم الطلب
                         || (r.description && r.description.toLowerCase().includes(q))
                         || (r.deviceSerial && r.deviceSerial.toLowerCase().includes(q))
                         || (r.deviceType && r.deviceType.toLowerCase().includes(q));
        return statusMatch && searchMatch;
    });

    if (filtered.length === 0) {
        con.innerHTML = '<div style="grid-column: 1/-1; text-align:center; padding:40px; color:var(--text-light)"><div style="font-size:3em; margin-bottom:10px">📭</div>لا توجد طلبات مطابقة للبحث</div>';
        return;
    }

    filtered.forEach(r => {
        let statusClass = 'status-' + r.status;
        let visitBadge = r.visitDate ? `<span style="color:var(--accent); font-weight:bold; font-size:0.85em; display:block; margin-top:5px">📅 الموعد: ${escapeHtml(r.visitDate)}</span>` : '';
        
        const clientData = (window.clients || []).find(c => c.phone === r.clientPhone);
        const locationBtn = (clientData && clientData.location) 
            ? `<a href="${escapeHtml(clientData.location)}" target="_blank" class="icon-btn" title="الموقع"><span style="font-size:1.1em">📍</span></a>` 
            : `<button class="icon-btn" style="opacity:0.3; cursor:not-allowed">📍</button>`;
        
        let priorityBadge = '';
        if(r.priority === 'urgent') priorityBadge = '<span class="p-badge urgent">🔴 مستعجل</span>';
        else priorityBadge = '<span class="p-badge normal">🟢 عادي</span>';

        let deviceInfo = '';
        if(r.deviceType || r.deviceModel) {
            deviceInfo = `
            <div class="t-device-info">
                <div class="t-device-row">
                    <span>💻 ${escapeHtml(r.deviceType) || '-'}</span>
                    <span style="font-weight:bold">${escapeHtml(r.deviceModel) || '-'}</span>
                </div>
                ${r.deviceSerial ? `<div class="t-device-row" style="opacity:0.8; font-family:monospace">S/N: ${escapeHtml(r.deviceSerial)}</div>` : ''}
            </div>`;
        }

        let costDisplay = '';
        if(r.estimatedCost) {
            costDisplay = `<div class="t-cost">💰 التكلفة: ${escapeHtml(r.estimatedCost)} ج.م</div>`;
        }

        let phoneDisplay = escapeHtml(r.clientPhone);
        if(window.currentUserRole !== 'admin') phoneDisplay = '*******01';

        const deleteBtn = (window.currentUserRole === 'admin' || hasPermission('delete_request')) 
            ? `<button onclick="deleteReq('${r.id}')" style="background:none; border:none; color:red; cursor:pointer; font-size:1.2em" title="حذف الطلب">🗑️</button>` 
            : '';

        // ✅ تجهيز رقم العرض (لو فيه رقم جديد اعرضه، لو مفيش اعرض القديم)
        const displayId = r.requestId ? `#${r.requestId}` : `#${r.id.substr(0,4).toUpperCase()}`;

        htmlContent += `
        <div class="ticket-card ${statusClass}">
            <div class="t-header">
                <span class="t-id" style="font-family: sans-serif; font-weight: bold; font-size: 1.1em; letter-spacing: 1px;">${displayId}</span>
                <span class="t-date">${r.displayDate}</span>
            </div>
            
            <div class="t-body">
                <div style="display:flex; justify-content:space-between; align-items:flex-start">
                    <h4>${escapeHtml(r.clientName)}</h4>
                    ${priorityBadge}
                </div>
                
                <div style="font-size:0.9em; color:var(--accent); margin-bottom:10px; font-weight:bold">${phoneDisplay}</div>
                ${deviceInfo}
                <p class="t-desc">${escapeHtml(r.description)}</p>
                ${costDisplay}
                ${visitBadge}
            </div>

            <div class="t-footer">
                <div class="t-actions">
                    ${(window.currentUserRole === 'admin') ? `<a href="tel:${escapeHtml(r.clientPhone)}" class="icon-btn" title="اتصال">📞</a>` : ''}
                    ${locationBtn}
                </div>
                <div style="display:flex; align-items:center; gap:5px">
                    <select class="status-select-sm" data-val="${r.status}" onchange="changeReqStatus(this, '${r.id}')" 
                        style="background: ${getStatusColorBg(r.status)}; color: ${getStatusColorText(r.status)}">
                        <option value="new" ${r.status==='new'?'selected':''}>قيد الانتظار</option>
                        <option value="scheduled" ${r.status==='scheduled'?'selected':''}>موعد محدد</option>
                        <option value="done" ${r.status==='done'?'selected':''}>تم الإصلاح</option>
                        <option value="canceled" ${r.status==='canceled'?'selected':''}>ملغي</option>
                    </select>
                    ${deleteBtn}
                </div>
            </div>
        </div>`;
    });
    con.innerHTML = htmlContent;
}