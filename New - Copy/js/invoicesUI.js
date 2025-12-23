// js/invoicesUI.js
import { nav } from './navigation.js';
import { hasPermission, enforcePermission } from './permissions.js';
import { escapeHtml } from './utils.js';

// --- FILTER INVOICE CLIENTS ---
export function filterInvClients() {
    const searchVal = document.getElementById('searchInvInput').value.toLowerCase();
    const sel = document.getElementById('invClient');
    const currentVal = sel.value; 

    sel.innerHTML = '<option value="">-- اختر العميل --</option>';

    const seen = new Set();
    const allClients = window.clients || [];

    const filtered = allClients.filter(c => {
         const name = (c.name || "").toLowerCase();
         const phone = (c.phone || "");
         return searchVal === "" || name.includes(searchVal) || phone.includes(searchVal);
    });

    filtered.forEach(c => {
        if(!seen.has(c.phone)) {
            seen.add(c.phone);
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.innerHTML = `${escapeHtml(c.name)}`;
            sel.appendChild(opt);
        }
    });

     if(currentVal && filtered.find(c => c.id === currentVal)) {
        sel.value = currentVal;
    }
}

// --- FILL INVOICE CLIENT SELECT ---
export function fillInvSelect() {
     const sInput = document.getElementById('searchInvInput');
     if(sInput) {
         sInput.value = '';
         filterInvClients();
     } else {
        const s = document.getElementById('invClient'); 
        if(!s) return;
        s.innerHTML='<option value="">اختر..</option>';
        const seen = new Set();
        let options = '<option value="">اختر..</option>';
        (window.clients || []).forEach(c => { 
            if(!seen.has(c.phone)){ 
                seen.add(c.phone); 
                options += `<option value="${c.id}">${escapeHtml(c.name)}</option>`; 
            }
        });
        s.innerHTML = options;
     }
}

// --- SET INVOICE PHONE ---
export function setInvPhone() {
    const id = document.getElementById('invClient').value;
    const c = (window.clients || []).find(x => x.id === id);
    if(c) document.getElementById('invPhone').value = c.phone;
}

// --- ADD INVOICE ITEM ---
export function addInvItem(n = '', p = '', q = 1) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
        <td>
            <input class="iName" value="${escapeHtml(n)}" placeholder="وصف الصنف" style="width:100%">
        </td>
        <td>
            <input type="number" class="iQty" value="${q}" onkeyup="calcInv()">
        </td>
        <td>
            <input type="number" class="iPrice" value="${p}" onkeyup="calcInv()">
        </td>
        <td style="text-align:center">
            <button style="color:red; background:none; border:none; font-size:1.4em; cursor:pointer" 
                    onclick="this.closest('tr').remove();calcInv()">🗑️</button>
        </td>
    `;
    const container = document.getElementById('invItems');
    if(container) container.appendChild(tr);
}

// --- CALCULATE INVOICE ---
export function calcInv() {
    let sum = 0;
    document.querySelectorAll('#invItems tr').forEach(r => {
        const p = parseFloat(r.querySelector('.iPrice').value) || 0;
        const q = parseFloat(r.querySelector('.iQty').value) || 0;
        sum += p * q;
    });
    
    const tax = parseFloat(document.getElementById('invTax').value) || 0;
    const disc = parseFloat(document.getElementById('invDisc').value) || 0;
    const total = (sum + (sum * tax / 100)) - disc;
    document.getElementById('invTotal').innerText = total.toFixed(2);
}

// --- RESET INVOICE FORM ---
export function resetInv() {
    document.getElementById('invEditId').value = '';
    document.getElementById('invItems').innerHTML = '';
    document.getElementById('invTotal').innerText = '0.00';
    document.getElementById('invTax').value = '0';
    document.getElementById('invDisc').value = '0';
    document.getElementById('invClient').value = '';
    document.getElementById('invPhone').value = '';
    
    if(document.getElementById('searchInvInput')) {
        document.getElementById('searchInvInput').value = '';
        filterInvClients();
    }
}

// --- EDIT INVOICE ---
export function editInv(id) {
    if (!enforcePermission('edit_invoice')) return;

    const inv = (window.invoices || []).find(x => x.id === id);
    if(!inv) return;
    
    nav('invoice');
    document.getElementById('invEditId').value = id;
    
    const clientSelect = document.getElementById('invClient');
    if(inv.clientId) {
        clientSelect.value = inv.clientId;
    } else {
        const matchingClient = (window.clients || []).find(c => c.phone === inv.phone);
        if(matchingClient) clientSelect.value = matchingClient.id;
    }
    
    document.getElementById('invPhone').value = inv.phone;
    const tbody = document.getElementById('invItems');
    tbody.innerHTML = '';
    
    if(inv.items && Array.isArray(inv.items)) {
        inv.items.forEach(item => { 
            addInvItem(item.n, item.p, item.q); 
        });
    }
    
    document.getElementById('invTax').value = inv.tax || 0;
    document.getElementById('invDisc').value = inv.disc || 0;
    calcInv();
}

// --- TOGGLE GROUP ---
export function toggleGroup(header) {
    const body = header.nextElementSibling;
    body.classList.toggle('open');
    body.style.display = body.classList.contains('open') ? 'grid' : 'none';
}

// --- RENDER ARCHIVE ---
export function renderArchive() {
    const con = document.getElementById('archiveList'); 
    
    if (!hasPermission('view_invoices')) {
        con.innerHTML = '<div style="text-align:center; padding:40px; color:var(--danger)">⛔ ليس لديك صلاحية لعرض الفواتير</div>';
        return;
    }

    const q = document.getElementById('searchInv').value.toLowerCase();
    let htmlContent = '';

    // حساب الإيرادات
    let dayRev = 0; 
    let monthRev = 0; 
    let yearRev = 0;
    const now = new Date();
    const allInvoices = window.invoices || [];

    allInvoices.forEach(i => {
        if(i.createdAt && i.createdAt.toDate) {
            const d = i.createdAt.toDate();
            const amount = parseFloat(i.total) || 0;
            if(d.getFullYear() === now.getFullYear()) {
                yearRev += amount;
                if(d.getMonth() === now.getMonth()) {
                    monthRev += amount;
                    if(d.getDate() === now.getDate()) dayRev += amount;
                }
            }
        }
    });
    
    document.getElementById('revDay').innerText = dayRev.toFixed(2) + ' ج.م';
    document.getElementById('revMonth').innerText = monthRev.toFixed(2) + ' ج.م';
    document.getElementById('revYear').innerText = yearRev.toFixed(2) + ' ج.م';

    // ترتيب الفواتير
    const sortedInvoices = [...allInvoices].sort((a,b) => {
         const dA = a.createdAt && a.createdAt.toDate ? a.createdAt.toDate() : new Date(0);
         const dB = b.createdAt && b.createdAt.toDate ? b.createdAt.toDate() : new Date(0);
         return dB - dA;
    });

    // فلترة
    const filteredInvoices = sortedInvoices.filter(i => {
        const name = (i.clientName || '').toLowerCase();
        const phone = (i.phone || '').toLowerCase();
        const num = (i.invNum || '').toLowerCase();
        return name.includes(q) || phone.includes(q) || num.includes(q);
    });

    if (filteredInvoices.length === 0) {
        con.innerHTML = '<div style="text-align:center; padding:40px; opacity:0.6; color:var(--text)">لا توجد فواتير مطابقة</div>';
        return;
    }

    // تجميع
    const groups = {};
    filteredInvoices.forEach(inv => {
        const key = inv.phone || 'Unknown'; 
        if(!groups[key]) {
            groups[key] = { 
                name: inv.clientName || 'بدون اسم', 
                phone: key, 
                total: 0, 
                count: 0, 
                invoices: [] 
            };
        }
        groups[key].invoices.push(inv);
        groups[key].total += parseFloat(inv.total) || 0;
        groups[key].count++;
    });

    // عرض
    Object.values(groups).forEach(g => {
        let invHTML = '';
        g.invoices.forEach(i => {
            const deleteBtn = (window.currentUserRole === 'admin' || hasPermission('delete_invoice')) 
                ? `<button class="inv-act-btn del" onclick="delInv('${i.id}')">🗑️ حذف</button>` 
                : '';

            invHTML += `
            <div class="inv-card">
                <div class="inv-card-header">
                    <div class="inv-num-badge">#${i.invNum || i.id.substring(0, 6).toUpperCase()}</div>
                    <div class="inv-date-badge">📅 ${i.date}</div>
                </div>
                <div class="inv-card-body">
                    <div class="inv-total-display">${i.total} ج.م</div>
                </div>
                <div class="inv-card-actions">
                    <button class="inv-act-btn" onclick="printInv('${i.id}')">🖨️ طباعة</button>
                    <button class="inv-act-btn edit" onclick="editInv('${i.id}')">✏️ تعديل</button>
                    ${deleteBtn}
                </div>
            </div>`;
        });

        htmlContent += `
        <div class="client-group-card">
            <div class="group-header" onclick="toggleGroup(this)">
                <div class="group-name">
                    <span style="font-size:1.2em">👤</span> 
                    <div>
                        <div>${escapeHtml(g.name)}</div>
                        <div style="font-size:0.8em; opacity:0.7; font-weight:normal">${escapeHtml(g.phone)}</div>
                    </div>
                </div>
                <div class="group-meta">
                    <span style="background:var(--bg); padding:4px 10px; border-radius:8px; font-weight:bold">${g.count} فواتير</span>
                    <div class="group-total">${g.total.toFixed(2)} ج.م</div>
                    <span>▼</span>
                </div>
            </div>
            <div class="group-body">
                ${invHTML}
            </div>
        </div>`;
    });
    
    con.innerHTML = htmlContent;
}