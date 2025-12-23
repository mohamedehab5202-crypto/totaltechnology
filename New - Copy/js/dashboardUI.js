// js/dashboardUI.js
import { dashboardState, setPreventRefresh, setCurrentTab } from './dashboardState.js';
import { nav } from './navigation.js'; // نحتاج nav للتنقل عند الضغط على نشاط
import { escapeHtml } from './utils.js';

// --- دوال مساعدة للتواريخ ---
function getSafeTimestamp(val) {
    if (!val) return 0;
    try {
        if (typeof val.toDate === 'function') return val.toDate().getTime();
        return new Date(val).getTime();
    } catch (e) { return 0; }
}

function isDateToday(val) {
    const ts = getSafeTimestamp(val);
    if (ts === 0) return false;
    return new Date(ts).toLocaleDateString('ar-EG') === new Date().toLocaleDateString('ar-EG');
}

function shouldResetActivity() {
    return new Date().getDay() === 5; // يوم الجمعة
}

// --- UPDATE DASHBOARD ---
export function updateDashboard() {
    if (dashboardState.preventRefresh) return; 

    // تحديث التاريخ
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const dateEl = document.getElementById('currentDateDisplay');
    if(dateEl) dateEl.innerText = new Date().toLocaleDateString('ar-EG', options);

    // تجهيز البيانات من المتغيرات العامة (Window)
    const safeReqs = window.maintenanceReqs || [];
    const safeClients = window.clients || [];

    // الحسابات العامة
    const reqsToday = safeReqs.filter(r => isDateToday(r.createdAt)).length;
    const pending = safeReqs.filter(r => r.status === 'new').length;
    const doneTotal = safeReqs.filter(r => r.status === 'done').length;
    const clientsToday = safeClients.filter(c => isDateToday(c.createdAt)).length;

    // عرض الأرقام في الكروت العلوية
    if(document.getElementById('countClientsTotal')) document.getElementById('countClientsTotal').innerText = safeClients.length;
    if(document.getElementById('countClientsToday')) document.getElementById('countClientsToday').innerText = clientsToday;
    if(document.getElementById('countReqsToday')) document.getElementById('countReqsToday').innerText = reqsToday;
    if(document.getElementById('countDoneTotal')) document.getElementById('countDoneTotal').innerText = doneTotal;
    if(document.getElementById('countReqsPending')) document.getElementById('countReqsPending').innerText = pending;

    // استدعاء المكونات
    renderRecentActivity(); 
    renderStatusChart(pending, doneTotal, safeReqs.length);
    initDashboardMap();
}

// --- SWITCH ACTIVITY TAB ---
export function switchActTab(tab, btn) {
    setCurrentTab(tab);
    document.querySelectorAll('#dashboardPage .act-tab').forEach(b => b.classList.remove('active'));
    if(btn) btn.classList.add('active');
    renderRecentActivity();
}

// --- RENDER RECENT ACTIVITY ---
export function renderRecentActivity() {
    const feed = document.getElementById('recentActivityList');
    if(!feed) return;

    if (shouldResetActivity()) {
        feed.innerHTML = '📭 لا يوجد نشاط حديث (تحديث الجمعة)';
        const tabs = document.querySelectorAll('#dashboardPage .act-tab');
        if(tabs.length >= 3) {
            tabs[0].innerHTML = `🛠️ طلبات <span class="act-badge">0</span>`;
            tabs[1].innerHTML = `👥 عملاء <span class="act-badge">0</span>`;
            tabs[2].innerHTML = `💳 فواتير <span class="act-badge">0</span>`;
        }
        return;
    }

    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const isRecent = (ts) => getSafeTimestamp(ts) >= oneWeekAgo.getTime();

    const safeReqs = window.maintenanceReqs || [];
    const safeClients = window.clients || [];
    const safeInvs = window.invoices || [];

    const recentReqs = safeReqs.filter(r => isRecent(r.createdAt));
    const recentClients = safeClients.filter(c => isRecent(c.createdAt));
    const recentInvs = safeInvs.filter(i => isRecent(i.createdAt));

    const tabs = document.querySelectorAll('#dashboardPage .act-tab');
    if(tabs.length >= 3) {
        tabs[0].innerHTML = `🛠️ طلبات <span class="act-badge">${recentReqs.length}</span>`;
        tabs[1].innerHTML = `👥 عملاء <span class="act-badge">${recentClients.length}</span>`;
        tabs[2].innerHTML = `💳 فواتير <span class="act-badge">${recentInvs.length}</span>`;
    }

    const sortSafe = (a,b) => getSafeTimestamp(b.createdAt) - getSafeTimestamp(a.createdAt);
    
    let list = [];
    let html = '';
    let emptyMsg = '';

    if (dashboardState.currentActTab === 'reqs') {
        list = [...recentReqs].sort(sortSafe);
        emptyMsg = 'لا توجد طلبات حديثة';
    } 
    else if (dashboardState.currentActTab === 'clients') {
        list = [...recentClients].sort(sortSafe);
        emptyMsg = 'لا يوجد عملاء جدد';
    } 
    else if (dashboardState.currentActTab === 'invs') {
        list = [...recentInvs].sort(sortSafe);
        emptyMsg = 'لا توجد فواتير حديثة';
    }

    list = list.slice(0, 10);

    if (list.length === 0) {
        html = `
        <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; padding:40px 20px; opacity:0.6;">
            <div style="font-size:3em; margin-bottom:10px; filter:grayscale(1)">📂</div>
            <div style="font-size:0.9em; color:var(--text)">${emptyMsg}</div>
        </div>`;
    } else {
        html = '<div class="activity-scroll-area">';
        list.forEach(item => {
            let icon = '', title = '', sub = '', meta = '', clickFn = '';
            let statusClass = '';

            if (dashboardState.currentActTab === 'reqs') {
                icon = '🔧';
                title = item.clientName || 'عميل';
                sub = item.deviceModel || 'جهاز';
                meta = new Date(getSafeTimestamp(item.createdAt)).toLocaleDateString('ar-EG');
                clickFn = `goToActivity('req', '${item.id}')`;
                statusClass = (item.status === 'new') ? 'st-red' : (item.status === 'done' ? 'st-green' : 'st-orange');
            } 
            else if (dashboardState.currentActTab === 'clients') {
                icon = '👤';
                title = item.name || 'عميل';
                sub = item.phone || '';
                meta = 'عميل';
                clickFn = `goToActivity('client', '${item.phone}')`;
                statusClass = 'st-blue';
            } 
            else if (dashboardState.currentActTab === 'invs') {
                icon = '💳';
                title = item.clientName || 'فاتورة';
                sub = `#${(item.invNum || item.id || '').substr(0,6)}`;
                meta = `${item.total} ج.م`;
                clickFn = `goToActivity('inv', '${item.phone}')`;
                statusClass = 'st-purple';
            }

            html += `
            <div class="pro-act-item" onclick="${clickFn}">
                <div class="pai-icon ${statusClass}">${icon}</div>
                <div class="pai-content">
                    <div class="pai-top">
                        <span class="pai-title">${escapeHtml(title)}</span>
                        <span class="pai-meta">${meta}</span>
                    </div>
                    <div class="pai-btm">${escapeHtml(sub)}</div>
                </div>
            </div>`;
        });
        html += '</div>';
    }

    feed.innerHTML = html;
}

// --- GO TO ACTIVITY ---
export function goToActivity(type, value) {
    setPreventRefresh(true);

    if(type === 'req') {
        nav('requestsLog');
        if(window.renderRequestsLog) window.renderRequestsLog(); 
        // يمكن إضافة منطق للبحث هنا لو أردت
    }
    else if (type === 'client') {
        nav('clients');
        const s = document.getElementById('searchClient');
        if(s && window.renderClients) { s.value = value; window.renderClients(); }
    }
    else if (type === 'inv') {
        nav('archive');
        const s = document.getElementById('searchInv');
        if(s && window.renderArchive) { s.value = value; window.renderArchive(); }
    }
}

// --- INIT LIVE MAP ---
export function initDashboardMap() {
    if (!document.getElementById('dashboardMap')) return;

    if (!dashboardState.mapInstance && typeof L !== 'undefined') {
        dashboardState.mapInstance = L.map('dashboardMap').setView([30.0444, 31.2357], 10);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(dashboardState.mapInstance);
    }

    setTimeout(() => { if(dashboardState.mapInstance) dashboardState.mapInstance.invalidateSize(); }, 500);

    // مسح العلامات القديمة
    dashboardState.mapMarkers.forEach(m => dashboardState.mapInstance.removeLayer(m));
    dashboardState.mapMarkers = [];

    if (typeof L === 'undefined') return; // حماية في حالة عدم تحميل Leaflet

    const redIcon = new L.Icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
        iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
    });
    const greenIcon = new L.Icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
        iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
    });
    const blueIcon = new L.Icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
        iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
    });

    const safeReqs = window.maintenanceReqs || [];
    const safeClients = window.clients || [];

    // رسم الطلبات
    safeReqs.forEach(req => {
        if (req.status === 'done' || req.status === 'canceled') return;
        const client = safeClients.find(c => c.phone === req.clientPhone);
        if (client && client.location) {
            const coordsMatch = client.location.match(/(-?\d+(\.\d+)?),\s*(-?\d+(\.\d+)?)/);
            if (coordsMatch) {
                const lat = parseFloat(coordsMatch[1]);
                const lng = parseFloat(coordsMatch[3]);
                let icon = (req.status === 'new') ? redIcon : greenIcon;
                let statusText = (req.status === 'new') ? '🔴 قيد الانتظار' : '🟠 موعد محدد';
                const marker = L.marker([lat, lng], {icon: icon})
                    .addTo(dashboardState.mapInstance)
                    .bindPopup(`<div style="text-align:center"><b>${escapeHtml(client.name)}</b><br>${statusText}<br><small>${req.deviceModel || 'جهاز'}</small></div>`);
                dashboardState.mapMarkers.push(marker);
            }
        }
    });

    // رسم الموظفين (للأدمن)
    if (window.currentUserRole === 'admin' && window.db) {
        window.db.collection('users').get().then(snapshot => {
            snapshot.forEach(doc => {
                const user = doc.data();
                if (user.currentLocation) {
                    const parts = user.currentLocation.split(',');
                    if (parts.length === 2) {
                        const lat = parseFloat(parts[0]);
                        const lng = parseFloat(parts[1]);
                        if(!isNaN(lat)) {
                            const marker = L.marker([lat, lng], {icon: blueIcon})
                                .addTo(dashboardState.mapInstance)
                                .bindPopup(`<div style="text-align:center"><b>👨‍💼 ${user.name}</b><br>متصل الآن</div>`);
                            dashboardState.mapMarkers.push(marker);
                        }
                    }
                }
            });
        });
    }
}

// --- RENDER STATUS CHART ---
export function renderStatusChart(pending, done, total) {
    const ctxEl = document.getElementById('statusChart');
    if(!ctxEl || typeof Chart === 'undefined') return; 
    const ctx = ctxEl.getContext('2d');
    
    // استخدام المتغير العام للشارت من firebase-init.js
    if (window.statusChartInstance) { 
        window.statusChartInstance.destroy(); 
    }

    const safeReqs = window.maintenanceReqs || [];
    const scheduled = safeReqs.filter(r => r.status === 'scheduled').length;
    const canceled = safeReqs.filter(r => r.status === 'canceled').length;
    const isDark = document.body.classList.contains('dark-mode');
    const textColor = isDark ? '#f1f5f9' : '#334155';

    window.statusChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['قيد الانتظار', 'تم الإصلاح', 'موعد محدد', 'ملغي'],
            datasets: [{
                data: [pending, done, scheduled, canceled],
                backgroundColor: ['#ef4444', '#10b981', '#f59e0b', '#cbd5e1'],
                borderWidth: 0, 
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true, 
            maintainAspectRatio: false,
            plugins: { 
                legend: { 
                    position: 'right', 
                    labels: { color: textColor, font: { family: 'Tajawal' } } 
                } 
            },
            layout: { padding: 10 }
        }
    });
}