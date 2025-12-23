// js/employeePortal.js

// شيلنا سطر الاستدعاء عشان المتغيرات دي عامة (Globals)
// لا تقلق، هي شايفة الفايربيس من ملف firebase-init

let currentExpType = 'transport'; 
let expenseRows = [];

// ==========================================
// 0. دالة فتح البوابة من السايد بار (جديد)
// ==========================================
export function openPortalFromSidebar() {
    // إخفاء الداشبورد واللوجين
    document.getElementById('app').style.display = 'none';
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('clientPortal').style.display = 'none';
    
    // إظهار بوابة الموظفين
    const portal = document.getElementById('employeePortalPage');
    if(portal) {
        portal.style.display = 'block';
        initEmployeePortal(); // تشغيل البوابة
    }
    
    // إغلاق السايد بار لو مفتوح
    if(window.closeSidebar) window.closeSidebar();
}
// ربط الدالة بـ window عشان HTML يشوفها
window.openPortalFromSidebar = openPortalFromSidebar;


// ==========================================
// 1. نظام الحضور والانصراف (مع اسم العميل)
// ==========================================
export function recordAttendance(type) {
    const btn = type === 'in' ? document.getElementById('btnAttIn') : document.getElementById('btnAttOut');

    // --- تعديل: لو انصراف، نطلب اسم العميل الأول ---
    if (type === 'out') {
        Swal.fire({
            title: 'تسجيل انصراف',
            text: 'اكتب اسم العميل اللي كنت عنده',
            input: 'text',
            inputPlaceholder: 'اسم العميل...',
            confirmButtonText: 'تأكيد وحفظ',
            confirmButtonColor: '#d33', // لون أحمر يليق بزر الانصراف
            showCancelButton: true,
            cancelButtonText: 'إلغاء',
            background: '#1e1e2d', // خلفية غامقة
            color: '#fff',         // نص أبيض
            inputValidator: (value) => {
                if (!value) return 'لازم تكتب اسم العميل!';
            }
        }).then((result) => {
            if (result.isConfirmed) {
                // نبعت الاسم للدالة اللي بتجيب الموقع وتحفظ
                proceedWithAttendance(type, btn, result.value);
            }
        });
        return; // نوقف هنا عشان منكملش الكود القديم قبل ما ناخد الاسم
    }
    // ---------------------------------------------

    // لو حضور، نكمل عادي من غير اسم عميل
    proceedWithAttendance(type, btn, null);
}

// دالة مساعدة عشان ننفذ الـ GPS والحفظ (عشان منعيدش الكود مرتين)
function proceedWithAttendance(type, btn, clientName) {
    const originalText = btn.innerHTML;
    btn.innerHTML = '⏳ جاري تحديد الموقع...';
    btn.disabled = true;

    if (!navigator.geolocation) {
        alert("المتصفح لا يدعم GPS");
        btn.innerHTML = originalText;
        btn.disabled = false;
        return;
    }

    navigator.geolocation.getCurrentPosition(async (position) => {
        const { latitude, longitude } = position.coords;
        // استخدام window.auth لأننا شيلنا الـ import
        const user = window.auth.currentUser;
        
        if (!user) {
            btn.innerHTML = originalText;
            btn.disabled = false;
            return alert("يرجى تسجيل الدخول أولاً");
        }

        const record = {
            uid: user.uid,
            email: user.email,
            type: type, 
            timestamp: new Date(),
            location: { lat: latitude, lng: longitude },
            dateStr: new Date().toLocaleDateString('en-CA')
        };

        // لو فيه اسم عميل (في حالة الانصراف)، نضيفه للسجل
        if (clientName) {
            record.clientName = clientName;
        }

        try {
            // استخدام window.db
            await window.db.collection('attendance').add(record);
            
            // رسالة النجاح (لو انصراف نطلع SweetAlert، لو حضور نطلع Alert عادي)
            if (type === 'out' && typeof Swal !== 'undefined') {
                Swal.fire({
                    icon: 'success',
                    title: 'تم الحفظ',
                    text: `تم تسجيل الانصراف من عند: ${clientName}`,
                    timer: 2000,
                    showConfirmButton: false,
                    background: '#1e1e2d',
                    color: '#fff'
                });
            } else {
                alert(`تم تسجيل ${type === 'in' ? 'الحضور' : 'الانصراف'} بنجاح ✅`);
            }

        } catch (error) {
            console.error(error);
            alert("حدث خطأ أثناء الحفظ");
        }
        
        btn.innerHTML = originalText;
        btn.disabled = false;

    }, (error) => {
        alert("فشل تحديد الموقع: " + error.message);
        btn.innerHTML = originalText;
        btn.disabled = false;
    });
}


// ==========================================
// 2. نظام المصروفات
// ==========================================
export function initEmployeePortal() {
    loadClientsToSelect();
    // تصفير الصفوف القديمة والبدء بصف جديد
    expenseRows = []; 
    addExpenseRow();
    
    // ضبط التاريخ على اليوم
    const dateInput = document.getElementById('epDate');
    if(dateInput) dateInput.valueAsDate = new Date();
}

function loadClientsToSelect() {
    const select = document.getElementById('epClientSelect');
    if(!select) return;
    
    window.db.collection('clients').get().then(snap => {
        let html = '<option value="">-- اختر العميل (اختياري) --</option>';
        snap.forEach(doc => {
            const d = doc.data();
            html += `<option value="${d.name}">${d.name}</option>`;
        });
        select.innerHTML = html;
    });
}

export function switchExpTab(type) {
    currentExpType = type;
    document.querySelectorAll('.exp-tab').forEach(b => b.classList.remove('active'));
    
    // التأكد من وجود العنصر قبل إضافة الكلاس
    const btn = document.querySelector(`.exp-tab.${type}`);
    if(btn) btn.classList.add('active');
    
    const container = document.getElementById('expRowsContainer');
    if(container) {
        if(type === 'purchase') {
            container.style.borderColor = '#d97706';
        } else {
            container.style.borderColor = '#2563eb';
        }
    }
    renderRows();
}

export function addExpenseRow() {
    const id = Date.now();
    expenseRows.push({
        id: id,
        type: '', 
        from: '',
        to: '',
        cost: 0,
        notes: ''
    });
    renderRows();
}

function renderRows() {
    const container = document.getElementById('expRowsContainer');
    if(!container) return;
    
    container.innerHTML = '';

    expenseRows.forEach((row, index) => {
        const div = document.createElement('div');
        div.className = 'exp-row';
        
        let typeSelect = '';
        if(currentExpType === 'transport') {
            typeSelect = `
                <select onchange="updateRow(${index}, 'type', this.value)">
                    <option value="" disabled ${row.type==''?'selected':''}>الوسيلة</option>
                    <option value="ميكروباص" ${row.type=='ميكروباص'?'selected':''}>ميكروباص</option>
                    <option value="مترو" ${row.type=='مترو'?'selected':''}>مترو</option>
                    <option value="أوبر" ${row.type=='أوبر'?'selected':''}>أوبر</option>
                    <option value="تاكسي" ${row.type=='تاكسي'?'selected':''}>تاكسي</option>
                    <option value="توتوك" ${row.type=='توتوك'?'selected':''}>توك توك</option>
                    <option value="أتوبيس" ${row.type=='أتوبيس'?'selected':''}>أتوبيس</option>
                </select>
            `;
        } else {
             typeSelect = `
                <input type="text" placeholder="اسم المنتج" value="${row.type}" oninput="updateRow(${index}, 'type', this.value)">
            `;
        }

        div.innerHTML = `
            <div style="grid-column: span 4; display:flex; gap:5px; margin-bottom:5px;">
                ${typeSelect}
                <input type="number" placeholder="السعر" value="${row.cost === 0 ? '' : row.cost}" oninput="updateRow(${index}, 'cost', this.value)" style="width:80px">
                <button onclick="removeRow(${index})" style="background:#fee2e2; color:red; border:none; border-radius:5px; px:10px;">✕</button>
            </div>
            
            <input type="text" placeholder="${currentExpType==='transport'?'من':'مكان الشراء'}" value="${row.from}" oninput="updateRow(${index}, 'from', this.value)" style="grid-column: span 2">
            <input type="text" placeholder="${currentExpType==='transport'?'إلى':'تفاصيل'}" value="${row.to}" oninput="updateRow(${index}, 'to', this.value)" style="grid-column: span 2">
            
            <input type="text" placeholder="ملاحظات" value="${row.notes}" oninput="updateRow(${index}, 'notes', this.value)" style="grid-column: span 4">
        `;
        container.appendChild(div);
    });
    calcTotal();
}

window.updateRow = (index, field, value) => {
    expenseRows[index][field] = field === 'cost' ? parseFloat(value) || 0 : value;
    if(field === 'cost') calcTotal();
};

window.removeRow = (index) => {
    expenseRows.splice(index, 1);
    renderRows();
};

function calcTotal() {
    const total = expenseRows.reduce((sum, row) => sum + row.cost, 0);
    const display = document.getElementById('epTotalDisplay');
    if(display) display.innerText = total.toFixed(2);
}

export async function saveExpenseSheet() {
    const date = document.getElementById('epDate').value;
    const client = document.getElementById('epClientSelect').value;
    const user = window.auth.currentUser;

    if(!date) return alert("⚠️ اختر التاريخ");
    if(expenseRows.length === 0) return alert("⚠️ لا توجد بنود للحفظ");

    const total = expenseRows.reduce((sum, row) => sum + row.cost, 0);

    const sheetData = {
        uid: user.uid,
        email: user.email,
        date: date,
        clientName: client || 'بدون عميل',
        category: currentExpType, 
        items: expenseRows,
        totalCost: total,
        createdAt: new Date()
    };

    try {
        await window.db.collection('expenses').add(sheetData);
        alert("✅ تم حفظ الكارت بنجاح");
        expenseRows = [];
        addExpenseRow();
    } catch (e) {
        console.error(e);
        alert("خطأ في الحفظ");
    }
}

// ==========================================
// 3. الدالة اللي كانت ناقصة (حل المشكلة)
// ==========================================
// ربطناها بـ window عشان تبقى متشافة من HTML
window.openMainPageFromPortal = function(pageName) {
    // 1. إخفاء البوابة
    const portal = document.getElementById('employeePortalPage');
    if(portal) portal.style.display = 'none';

    // 2. إظهار التطبيق الرئيسي
    const app = document.getElementById('app');
    if(app) app.style.display = 'block';

    // 3. التنقل للصفحة المطلوبة
    // بنستخدم دالة nav الموجودة في main.js
    if (typeof window.nav === 'function') {
        window.nav(pageName);
    } else {
        // لو nav مش موجودة، بنحاول نظهر الصفحة يدوياً
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        const targetPage = document.getElementById(pageName + 'Page');
        if(targetPage) targetPage.classList.add('active');
    }
};