// js/reportsMain.js

let reportsMap = null;
let reportMarker = null;

export function initReports() {
    // تعيين تاريخ اليوم كافتراضي
    const dateInput = document.getElementById('repDateFilter');
    if(dateInput && !dateInput.value) {
        dateInput.valueAsDate = new Date();
    }
    
    // تحميل قائمة الموظفين للفلتر
    loadEmployeesForFilter();

    // تحميل البيانات الافتراضية (الحضور + الملخص)
    loadAttendanceReport();
}

// تحميل قائمة الموظفين في الـ Select
function loadEmployeesForFilter() {
    const select = document.getElementById('repEmpSelect');
    if(!select) return;

    select.innerHTML = '<option value="">-- اختر موظف --</option>';
    
    window.db.collection('users').get().then(snap => {
        snap.forEach(doc => {
            const d = doc.data();
            const name = d.name || d.email;
            const opt = document.createElement('option');
            opt.value = d.email; // القيمة هي الإيميل للبحث
            opt.innerText = name;
            select.appendChild(opt);
        });
    });
}

export function switchReportTab(tab) {
    // تبديل الأزرار
    document.querySelectorAll('.rep-tab').forEach(b => b.classList.remove('active'));
    document.getElementById(`btnRep${tab}`).classList.add('active');

    // تبديل المحتوى
    document.getElementById('repViewAttendance').style.display = tab === 'Att' ? 'block' : 'none';
    document.getElementById('repViewExpenses').style.display = tab === 'Exp' ? 'block' : 'none';

    // التحكم في ظهور فلاتر الحضور المخصصة
    // لو اخترنا المصروفات، نخفي فلاتر الموظف والريسيت
    const attFilters = document.getElementById('attOnlyFilters');
    if (attFilters) {
        attFilters.style.display = (tab === 'Att') ? 'flex' : 'none';
    }

    // تحميل البيانات المناسبة
    if(tab === 'Att') loadAttendanceReport();
    else loadExpensesReport();
}

// خريطة الأسماء (لتحويل الإيميل لاسم)
function getUsersMap() {
    return window.db.collection('users').get().then(snap => {
        let map = {};
        snap.forEach(doc => {
            const data = doc.data();
            if(data.email && data.name) {
                map[data.email] = data.name;
            }
        });
        return map;
    }).catch(err => {
        console.log("Error loading users map", err);
        return {};
    });
}

// ==========================================
// 1. تقرير الحضور (مجمع يومي) + تحديث كروت الملخص
// ==========================================
export function loadAttendanceReport() {
    const date = document.getElementById('repDateFilter').value;
    const selectedEmail = document.getElementById('repEmpSelect').value; // <--- التعديل: جلب الموظف المختار
    const list = document.getElementById('repAttList');
    
    // تحديث العنوان
    const title = document.getElementById('repTitle');
    if(title) title.innerText = `تقرير يوم: ${date}`;

    list.innerHTML = '<tr><td colspan="6" style="text-align:center">جار تجميع البيانات...</td></tr>';

    getUsersMap().then(userMap => {
        // 1. جلب بيانات الحضور
        window.db.collection('attendance')
            .where('dateStr', '==', date)
            .get()
            .then(snap => {
                // تجميع البيانات للحضور
                let consolidated = {};
                
                // متغيرات للملخص (KPI)
                let activeCount = 0;
                let lastActivityTime = null;
                let lastActivityUser = "لا يوجد";

                snap.forEach(doc => {
                    const d = doc.data();
                    const email = d.email;

                    // <--- التعديل: لو فيه موظف مختار والإيميل مش هو، نفوته --->
                    if (selectedEmail && email !== selectedEmail) {
                        return; 
                    }
                    // --------------------------------------------------------
                    
                    // حساب آخر نشاط
                    if (!lastActivityTime || d.timestamp.toDate() > lastActivityTime) {
                        lastActivityTime = d.timestamp.toDate();
                        lastActivityUser = userMap[email] || d.userName || email.split('@')[0];
                    }

                    if (!consolidated[email]) {
                        consolidated[email] = {
                            name: userMap[email] || d.userName || email.split('@')[0],
                            inTime: '-', inLat: null, inLng: null,
                            outTime: '-', outLat: null, outLng: null, note: '-'
                        };
                    }

                    const timeStr = d.timestamp.toDate().toLocaleTimeString('ar-EG', {hour: '2-digit', minute:'2-digit'});

                    if (d.type === 'in') {
                        consolidated[email].inTime = timeStr;
                        consolidated[email].inLat = d.location.lat;
                        consolidated[email].inLng = d.location.lng;
                    } else if (d.type === 'out') {
                        consolidated[email].outTime = timeStr;
                        consolidated[email].outLat = d.location.lat;
                        consolidated[email].outLng = d.location.lng;
                        
                        // --- التعديل: بنقرأ اسم العميل ونحطه في الملاحظات ---
                        consolidated[email].note = d.clientName || d.note || '-'; 
                    }
                });

                // حساب المتواجدين الآن (اللي عمل دخول ومعملش خروج)
                for (const email in consolidated) {
                    if (consolidated[email].inTime !== '-' && consolidated[email].outTime === '-') {
                        activeCount++;
                    }
                }

                // تحديث كروت الملخص (الحضور والنشاط)
                updateKPICards(Object.keys(consolidated).length, activeCount, lastActivityTime, lastActivityUser);

                if(Object.keys(consolidated).length === 0) {
                    list.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#999">لا توجد سجلات مطابقة</td></tr>';
                    return;
                }

                // عرض الجدول
                let html = '';
                for (const [email, data] of Object.entries(consolidated)) {
                    let inBtn = data.inLat ? 
                        `<button onclick="showReportMap(${data.inLat}, ${data.inLng}, '${data.name} - حضور')" style="background:#3b82f6; color:white; border:none; padding:5px 10px; border-radius:5px; cursor:pointer; font-size:0.8em;">📍 موقع</button>` : '-';
                    
                    let outBtn = data.outLat ? 
                        `<button onclick="showReportMap(${data.outLat}, ${data.outLng}, '${data.name} - انصراف')" style="background:#ef4444; color:white; border:none; padding:5px 10px; border-radius:5px; cursor:pointer; font-size:0.8em;">📍 موقع</button>` : '-';

                    html += `
                        <tr>
                            <td style="font-weight:bold">${data.name}</td>
                            <td style="color:#166534; font-weight:bold">${data.inTime}</td>
                            <td>${inBtn}</td>
                            <td style="color:#991b1b; font-weight:bold">${data.outTime}</td>
                            <td>${outBtn}</td>
                            <td style="font-size:0.9em; color:#1e293b; font-weight:bold;">${data.note}</td>
                        </tr>
                    `;
                }
                list.innerHTML = html;
            })
            .catch(err => {
                console.error(err);
                list.innerHTML = '<tr><td colspan="6" style="color:red; text-align:center">حدث خطأ في تحميل البيانات</td></tr>';
            });

        // 2. جلب المصروفات (لتحديث كارت المصروفات في نفس الوقت)
        window.db.collection('expenses')
            .where('date', '==', date)
            .get()
            .then(snap => {
                let totalExp = 0;
                snap.forEach(doc => {
                    // فلترة المصروفات حسب الموظف المختار برضه
                    if (selectedEmail && doc.data().email !== selectedEmail) return;
                    totalExp += (doc.data().totalCost || 0);
                });
                
                // تحديث كارت المصروفات
                const expEl = document.getElementById('kpi_exp_total');
                if(expEl) expEl.innerText = totalExp.toFixed(2);
            });
    });
}

// دالة مساعدة لتحديث الكروت في الواجهة
function updateKPICards(totalPresent, activeNow, lastTime, lastUser) {
    const elCount = document.getElementById('kpi_att_count');
    const elActive = document.getElementById('kpi_active_count');
    const elTime = document.getElementById('kpi_last_time');
    const elUser = document.getElementById('kpi_last_user');

    if(elCount) elCount.innerText = totalPresent;
    if(elActive) elActive.innerText = activeNow;
    
    if(elTime && lastTime) {
        elTime.innerText = lastTime.toLocaleTimeString('ar-EG', {hour: '2-digit', minute:'2-digit'});
        elUser.innerText = lastUser;
    } else {
        if(elTime) elTime.innerText = "--:--";
        if(elUser) elUser.innerText = "لا يوجد نشاط";
    }
}

// ==========================================
// 2. تقرير شهري لموظف
// ==========================================
export function loadMonthlyReport() {
    const email = document.getElementById('repEmpSelect').value;
    const dateVal = document.getElementById('repDateFilter').value;
    const list = document.getElementById('repAttList');

    if(!email) { alert('من فضلك اختر موظفاً أولاً'); return; }

    const monthPrefix = dateVal.substring(0, 7); // YYYY-MM
    document.getElementById('repTitle').innerText = `تقرير شهر (${monthPrefix}) للموظف: ${email}`;
    
    list.innerHTML = '<tr><td colspan="6" style="text-align:center">جار تحميل تقرير الشهر...</td></tr>';

    window.db.collection('attendance')
        .where('email', '==', email)
        .orderBy('dateStr')
        .get()
        .then(snap => {
            let monthDocs = [];
            snap.forEach(doc => {
                const d = doc.data();
                if(d.dateStr.startsWith(monthPrefix)) {
                    monthDocs.push(d);
                }
            });

            if(monthDocs.length === 0) {
                list.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:20px; color:#64748b">لا توجد سجلات لهذا الموظف في هذا الشهر</td></tr>';
                return;
            }

            let monthlyData = {};
            monthDocs.forEach(d => {
                const day = d.dateStr;
                if(!monthlyData[day]) {
                    monthlyData[day] = {
                        date: day,
                        inTime: '-', inLat: null, inLng: null,
                        outTime: '-', outLat: null, outLng: null, note: '-'
                    };
                }
                
                const timeStr = d.timestamp.toDate().toLocaleTimeString('ar-EG', {hour: '2-digit', minute:'2-digit'});

                if(d.type === 'in') {
                    monthlyData[day].inTime = timeStr;
                    monthlyData[day].inLat = d.location.lat;
                    monthlyData[day].inLng = d.location.lng;
                } else if(d.type === 'out') {
                    monthlyData[day].outTime = timeStr;
                    monthlyData[day].outLat = d.location.lat;
                    monthlyData[day].outLng = d.location.lng;
                    
                    // --- التعديل هنا أيضاً للتقرير الشهري ---
                    monthlyData[day].note = d.clientName || d.note || '-';
                }
            });

            let html = '';
            for (const [day, data] of Object.entries(monthlyData)) {
                 let inBtn = data.inLat ? 
                    `<button onclick="showReportMap(${data.inLat}, ${data.inLng}, '${day} - حضور')" style="background:#3b82f6; color:white; border:none; padding:5px 10px; border-radius:5px; cursor:pointer; font-size:0.8em;">📍</button>` : '-';
                let outBtn = data.outLat ? 
                    `<button onclick="showReportMap(${data.outLat}, ${data.outLng}, '${day} - انصراف')" style="background:#ef4444; color:white; border:none; padding:5px 10px; border-radius:5px; cursor:pointer; font-size:0.8em;">📍</button>` : '-';

                html += `
                    <tr>
                        <td style="font-weight:bold">${data.date}</td>
                        <td style="color:#166534">${data.inTime}</td>
                        <td>${inBtn}</td>
                        <td style="color:#991b1b">${data.outTime}</td>
                        <td>${outBtn}</td>
                        <td style="font-size:0.9em; color:#1e293b; font-weight:bold;">${data.note}</td>
                    </tr>
                `;
            }
            list.innerHTML = html;
            switchReportTab('Att');
        });
}

// ==========================================
// 3. تقرير المصروفات
// ==========================================
export function loadExpensesReport() {
    const date = document.getElementById('repDateFilter').value;
    const list = document.getElementById('repExpList');
    list.innerHTML = '<tr><td colspan="6" style="text-align:center">جار تحميل البيانات...</td></tr>';

    getUsersMap().then(userMap => {
        window.db.collection('expenses')
            .where('date', '==', date)
            .get()
            .then(snap => {
                if(snap.empty) {
                    list.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#999">لا توجد مصروفات مسجلة اليوم</td></tr>';
                    document.getElementById('repTotalExp').innerText = '0.00';
                    return;
                }

                let html = '';
                let grandTotal = 0;

                snap.forEach(doc => {
                    const d = doc.data();
                    grandTotal += (d.totalCost || 0);
                    
                    let itemsDetails = d.items.map(i => 
                        `${i.type}: ${i.cost}ج (من ${i.from} لـ ${i.to})`
                    ).join('<br>');

                    const catColor = d.category === 'transport' ? '#2563eb' : '#d97706';
                    const catName = d.category === 'transport' ? '🚌 انتقالات' : '🛒 مشتريات';

                    const realName = userMap[d.email] || d.userName || d.email.split('@')[0];

                    html += `
                        <tr>
                            <td style="font-weight:bold">${realName}</td>
                            <td><span style="color:${catColor}; font-weight:bold">${catName}</span></td>
                            <td>${d.clientName}</td>
                            <td style="font-size:0.85em; color:#64748b">${itemsDetails}</td>
                            <td style="font-weight:bold; color:#10b981">${d.totalCost.toFixed(2)}</td>
                            <td><button onclick="deleteExpense('${doc.id}')" style="color:red; background:none; border:none; cursor:pointer">🗑️</button></td>
                        </tr>
                    `;
                });
                
                list.innerHTML = html;
                document.getElementById('repTotalExp').innerText = grandTotal.toFixed(2);
            })
            .catch(err => {
                console.error(err);
                list.innerHTML = '<tr><td colspan="6" style="color:red; text-align:center">خطأ في التحميل</td></tr>';
            });
    });
}

// ==========================================
// 4. الخرائط والحذف
// ==========================================
export function showReportMap(lat, lng, name) {
    const modal = document.getElementById('mapReportModal');
    modal.style.display = 'block';
    
    setTimeout(() => {
        if (!reportsMap) {
            reportsMap = L.map('reportMapDiv').setView([lat, lng], 15);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(reportsMap);
        } else {
            reportsMap.invalidateSize(); 
            reportsMap.setView([lat, lng], 15);
        }

        if (reportMarker) reportsMap.removeLayer(reportMarker);
        
        reportMarker = L.marker([lat, lng]).addTo(reportsMap)
            .bindPopup(`<b>${name}</b><br>كان هنا`).openPopup();
    }, 200);
}

export function closeReportMap() {
    document.getElementById('mapReportModal').style.display = 'none';
}

export function deleteExpense(id) {
    if(confirm('هل أنت متأكد من حذف هذا السجل؟ لا يمكن التراجع.')) {
        window.db.collection('expenses').doc(id).delete()
            .then(() => {
                alert('تم الحذف');
                loadExpensesReport();
            })
            .catch(err => alert('خطأ: ' + err.message));
    }
}

// ==========================================
// 5. دالة إعادة التعيين (الزر السحري)
// ==========================================
export function resetToDailyReport() {
    // 1. إعادة التاريخ لليوم
    const dateInput = document.getElementById('repDateFilter');
    if(dateInput) dateInput.valueAsDate = new Date();

    // 2. تصفية اختيار الموظف
    const empSelect = document.getElementById('repEmpSelect');
    if(empSelect) empSelect.value = "";

    // 3. تحميل التقرير اليومي
    loadAttendanceReport();
    
    // 4. التأكد إننا على تاب الحضور
    switchReportTab('Att');
}