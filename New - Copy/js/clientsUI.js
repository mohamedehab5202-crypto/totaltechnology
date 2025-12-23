// clientsUI.js

// --- CHECK FOR DUPLICATE CLIENT ---
export function checkDuplicateClient() {
    const ph = document.getElementById('newClientPhone').value;
    const alertBox = document.getElementById('dupClientMsg');
    
    // التعامل مع المتغير العام clients بحذر
    const allClients = typeof clients !== 'undefined' ? clients : [];
    
    const exists = allClients.some(c => c.phone === ph);
    if(exists) alertBox.style.display = 'block'; 
    else alertBox.style.display = 'none';
}

// --- GET CURRENT LOCATION ---
export function getCurrentLocation() {
    if(!navigator.geolocation) return alert('المتصفح لا يدعم تحديد الموقع');
    const locInp = document.getElementById('newClientLoc');
    locInp.placeholder = "جارِ تحديد الموقع...";
    navigator.geolocation.getCurrentPosition(
        (pos) => {
            const lat = pos.coords.latitude; 
            const lng = pos.coords.longitude;
            locInp.value = `https://www.google.com/maps?q=${lat},${lng}`;
            alert('تم تحديد الموقع بنجاح! 📍');
        },
        (err) => { 
            alert('فشل تحديد الموقع.'); 
            locInp.placeholder = "رابط Google Maps"; 
        },
        { enableHighAccuracy: true }
    );
}

// --- RESET NEW CLIENT FORM ---
export function resetNewClientForm() {
    document.getElementById('newClientName').value = '';
    document.getElementById('newClientPhone').value = '';
    document.getElementById('newClientAddr').value = '';
    document.getElementById('newClientLoc').value = '';
    document.getElementById('newClientNotes').value = '';
    const alertBox = document.getElementById('dupClientMsg');
    if(alertBox) alertBox.style.display = 'none';
}

// --- RENDER CLIENTS LIST ---
export function renderClients() {
    const searchInput = document.getElementById('searchClient');
    if(!searchInput) return; 
    
    const con = document.getElementById('clientsList');
    
    // استخدام دوال الصلاحيات العامة
    if (typeof hasPermission === 'function' && !hasPermission('view_clients')) {
        con.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:50px; opacity:0.6; color:var(--danger)">⛔ ليس لديك صلاحية لعرض بيانات العملاء</div>';
        return;
    }

    const q = searchInput.value.toLowerCase();
    const allClients = typeof clients !== 'undefined' ? clients : [];
    
    let htmlContent = '';

    // تحديث الإحصائيات
    const total = allClients.length;
    const vip = allClients.filter(c => c.type === 'VIP').length;
    const corp = allClients.filter(c => c.type === 'شركة').length;
    
    const statTotal = document.getElementById('statTotalClients');
    if(statTotal) statTotal.innerText = total;
    
    const statVip = document.getElementById('statVipClients');
    if(statVip) statVip.innerText = vip;
    
    const statCorp = document.getElementById('statCorpClients');
    if(statCorp) statCorp.innerText = corp;

    // حالة عدم وجود عملاء
    if(allClients.length === 0) {
        con.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:50px; opacity:0.6"><div style="font-size:4em">📭</div><p>لا يوجد عملاء مسجلين حتى الآن</p></div>';
        return;
    }

    // فلترة العملاء حسب البحث
    const filtered = allClients.filter(c => {
        const n = (c.name || '').toLowerCase();
        const p = (c.phone || '').toLowerCase();
        const a = (c.addr || '').toLowerCase();
        return n.includes(q) || p.includes(q) || a.includes(q);
    });

    // حالة عدم وجود نتائج
    if(filtered.length === 0) {
        con.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:30px; opacity:0.6">لا توجد نتائج مطابقة للبحث</div>';
        return;
    }

    // عرض العملاء
    filtered.forEach(c => {
        const initial = c.name ? c.name.charAt(0).toUpperCase() : '?';
        let headerClass = ''; 
        let typeLabel = 'عميل عادي';
        
        if(c.type === 'VIP') { 
            headerClass = 'vip-bg'; 
            typeLabel = '⭐ عميل مميز'; 
        }
        if(c.type === 'شركة') { 
            headerClass = 'corp-bg'; 
            typeLabel = '🏢 شركة/مؤسسة'; 
        }
        
        // رابط واتساب
        let waLink = '#';
        if(c.phone) {
            let pClean = c.phone.replace(/\D/g,'');
            if(pClean.startsWith('01')) pClean = '2' + pClean;
            waLink = `https://wa.me/${pClean}`;
        }
        
        // زر الموقع الجغرافي
        const locBtn = c.location ? 
            `<a href="${escapeHtml(c.location)}" target="_blank" class="btn-icon-sm loc" title="الموقع الجغرافي">📍</a>` : 
            `<button class="btn-icon-sm" style="opacity:0.3; cursor:not-allowed">📍</button>`;

        // زر الحذف (يظهر فقط لمن لديه صلاحية)
        const canDelete = (typeof currentUserRole !== 'undefined' && currentUserRole === 'admin') || 
                          (typeof hasPermission === 'function' && hasPermission('delete_client'));
                          
        const deleteBtn = canDelete 
            ? `<button onclick="deleteClient('${c.id}')" class="btn btn-ghost" style="font-size:0.85em; color:var(--danger)">🗑️</button>` 
            : '';

        htmlContent += `
        <div class="client-card-pro">
            <div class="cc-header ${headerClass}">
                <div style="display:flex; gap:12px; align-items:center;">
                    <div class="cc-avatar">${initial}</div>
                    <div>
                        <div style="font-weight:800; font-size:1.1em; margin-bottom:2px">${escapeHtml(c.name)}</div>
                        <div class="cc-type">${typeLabel}</div>
                    </div>
                </div>
            </div>
            <div class="cc-body">
                <div class="cc-info-row">
                    <span style="color:var(--accent)">📞</span>
                    <b style="font-size:1.1em; letter-spacing:1px">${escapeHtml(c.phone)}</b>
                </div>
                <div class="cc-info-row" style="align-items:flex-start">
                    <span style="color:#64748b; margin-top:2px">🏠</span>
                    <span style="font-size:0.9em; color:#475569; line-height:1.4">
                        ${escapeHtml(c.addr) || 'لا يوجد عنوان مسجل'}
                    </span>
                </div>
                ${c.notes ? `<div class="cc-note">📝 ${escapeHtml(c.notes)}</div>` : ''}
            </div>
            <div class="cc-footer">
                <div class="cc-actions">
                    <a href="tel:${escapeHtml(c.phone)}" class="btn-icon-sm call" title="اتصال">📞</a>
                    <a href="${waLink}" target="_blank" class="btn-icon-sm whatsapp" title="واتساب">💬</a>
                    ${locBtn}
                </div>
                <div style="display:flex; gap:5px">
                    <button onclick="openEditClient('${c.id}')" class="btn btn-ghost" style="font-size:0.85em; color:var(--primary)">✏️ تعديل</button>
                    ${deleteBtn}
                </div>
            </div>
        </div>`;
    });
    
    con.innerHTML = htmlContent;
}

// --- OPEN EDIT CLIENT MODAL ---
export function openEditClient(id) {
    if (typeof enforcePermission === 'function' && !enforcePermission('edit_client')) return;

    const allClients = typeof clients !== 'undefined' ? clients : [];
    const c = allClients.find(x => x.id === id);
    if(!c) return;
    
    document.getElementById('editClientId').value = id;
    document.getElementById('editClientName').value = c.name;
    document.getElementById('editClientPhone').value = c.phone;
    document.getElementById('editClientAddr').value = c.addr || '';
    document.getElementById('editClientLoc').value = c.location || '';
    document.getElementById('editClientType').value = c.type || 'عادي';
    document.getElementById('editClientNotes').value = c.notes || '';
    
    document.getElementById('modalOverlay').style.display = 'block';
    document.getElementById('editClientModal').style.display = 'block';
}