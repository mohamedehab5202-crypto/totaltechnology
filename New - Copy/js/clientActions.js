// js/clientActions.js

import { clientState, setClientData } from './clientState.js';
// لو عندك ملف clientUI.js وفيه showSuccessScreen سيبه، لو مفيش، هنعتمد على التعديل اليدوي هنا
// import { showSuccessScreen } from './clientUI.js'; 

// ==================================================
// 1. فحص الرقم + تحميل البيانات (أجهزتي + طلباتي)
// ==================================================
export async function checkClientPhone() {
    const phoneInput = document.getElementById('cpPhone');
    const phone = phoneInput ? phoneInput.value.trim() : '';
    
    if (!phone || phone.length < 10) return alert('يرجى كتابة رقم هاتف صحيح');

    const btn = document.querySelector('#cpStep1 .cp-btn');
    if(btn) {
        btn.innerHTML = 'جاري البحث... ⏳';
        btn.disabled = true;
    }

    try {
        // البحث عن العميل
        const snap = await db.collection('clients').where('phone', '==', phone).get();
        
        // حفظ الرقم مؤقتاً
        setClientData(null, phone);

        if (!snap.empty) {
            // === العميل موجود ===
            const client = snap.docs[0].data();
            setClientData(snap.docs[0].id, phone);
            
            document.getElementById('cpClientNameDisplay').innerText = client.name;
            
            // 🔥 جديد: تحميل الأجهزة السابقة والطلبات
            await loadClientHistory(phone); 
            await loadClientDevices(phone);

            document.getElementById('cpStep1').style.display = 'none';
            document.getElementById('cpStep3').style.display = 'block'; 
            
            // إظهار قسم طلباتي السابقة (اللي ضفناه في HTML)
            const myReqDiv = document.getElementById('cpMyRequests');
            if(myReqDiv) myReqDiv.style.display = 'block';

        } else {
            // === العميل جديد ===
            document.getElementById('cpRegisterPhone').value = phone;
            document.getElementById('cpStep1').style.display = 'none';
            document.getElementById('cpStep2').style.display = 'block'; 
        }
    } catch (e) {
        console.error(e);
        alert('حدث خطأ في الاتصال: ' + e.message);
        if(btn) {
            btn.innerHTML = 'متابعة ➡️';
            btn.disabled = false;
        }
    }
}

// ==================================================
// 2. تحميل تاريخ الطلبات (Timeline) ⏳
// ==================================================
async function loadClientHistory(phone) {
    const listContainer = document.getElementById('clientRequestsList');
    if(!listContainer) return;

    listContainer.innerHTML = '<p style="text-align:center">جاري تحميل طلباتك...</p>';

    try {
        // هات آخر 5 طلبات للرقم ده
        const snap = await db.collection('requests')
            .where('clientPhone', '==', phone)
            .orderBy('createdAt', 'desc')
            .limit(5)
            .get();

        if (snap.empty) {
            listContainer.innerHTML = '<p style="text-align:center; color:#999">لا توجد طلبات سابقة.</p>';
            return;
        }

        let html = '';
        snap.forEach(doc => {
            const data = doc.data();
            // تحديد الحالة واللون
            let statusText = 'قيد الانتظار';
            let statusColor = '#f59e0b'; // برتقالي
            let icon = '⏳';

            if (data.status === 'scheduled') { statusText = 'تم تحديد موعد'; statusColor = '#3b82f6'; icon = '📅'; }
            else if (data.status === 'done') { statusText = 'تم الإصلاح'; statusColor = '#10b981'; icon = '✅'; }
            else if (data.status === 'canceled') { statusText = 'ملغي'; statusColor = '#ef4444'; icon = '🚫'; }

            // 🔥 عرض الرقم بدلاً من الحروف (لو مفيش رقم يعرض ID قديم)
            const showId = data.requestId ? `#${data.requestId}` : '---';

            html += `
            <div style="background:white; padding:10px; border-radius:8px; margin-bottom:10px; border-right:4px solid ${statusColor}; box-shadow:0 1px 3px rgba(0,0,0,0.1);">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-weight:bold; color:#000;">${data.deviceType || 'جهاز'}</span>
                    <span style="background:#f0f2f5; padding:2px 8px; border-radius:4px; font-weight:bold; color:#1e293b; font-family:sans-serif;">${showId}</span>
                </div>
                <div style="display:flex; justify-content:space-between; margin-top:5px;">
                    <span style="color:${statusColor}; font-size:0.9em; font-weight:bold;">${statusText} ${icon}</span>
                    <span style="font-size:0.75em; color:#999;">${data.displayDate || ''}</span>
                </div>
                <div style="font-size:0.85em; color:#666; margin-top:5px; border-top:1px dashed #eee; padding-top:5px;">${data.description}</div>
            </div>
            `;
        });

        listContainer.innerHTML = html;

    } catch (error) {
        console.error("Error loading history:", error);
        listContainer.innerHTML = '<p style="color:red">فشل تحميل السجل</p>';
    }
}

// ==================================================
// 3. تحميل الأجهزة السابقة (Asset Management) 📟
// ==================================================
async function loadClientDevices(phone) {
    const select = document.getElementById('cpDeviceSelect');
    if(!select) return;

    // فضي القائمة وسيب أول خيارين
    select.innerHTML = `
        <option value="">-- اختر من أجهزتك --</option>
        <option value="other">جهاز آخر (غير مسجل)</option>
    `;

    try {
        const snap = await db.collection('requests')
            .where('clientPhone', '==', phone)
            .get();

        const devicesSet = new Set();
        snap.forEach(doc => {
            const d = doc.data();
            if(d.deviceType) devicesSet.add(d.deviceType);
        });

        devicesSet.forEach(dev => {
            const opt = document.createElement('option');
            opt.value = dev;
            opt.innerText = dev;
            select.appendChild(opt);
        });

    } catch (e) {
        console.log("No devices found or error", e);
    }
}

// دالة مساعدة: لما يختار من القائمة يخفي الـ input
export function checkCustomDevice(selectElement) {
    const input = document.getElementById('cpDeviceType');
    if (selectElement.value === 'other') {
        input.style.display = 'block';
        input.value = '';
        input.focus();
    } else if (selectElement.value !== '') {
        input.style.display = 'none';
        input.value = selectElement.value; // بناخد القيمة من الـ Select
    } else {
        input.style.display = 'none';
        input.value = '';
    }
}


// ==================================================
// 4. تسجيل عميل جديد (زي ما هي)
// ==================================================
export async function registerClientAndNext() {
    const name = document.getElementById('cpName').value;
    const phone = document.getElementById('cpRegisterPhone').value; 
    const addr = document.getElementById('cpAddr').value;
    const location = document.getElementById('cpLocation').value; 
    
    if (!name) return alert('الاسم مطلوب');
    if (!phone) return alert('رقم الهاتف مطلوب');

    const btn = document.querySelector('#cpStep2 .cp-btn');
    if(btn) {
        btn.disabled = true;
        btn.innerHTML = 'جاري الحفظ...';
    }

    try {
        setClientData(null, phone);

        const res = await db.collection('clients').add({
            name: name,
            phone: phone,
            addr: addr,
            location: location, 
            type: 'عادي',
            notes: 'تسجيل ذاتي (Portal)',
            createdBy: 'System (Portal)',
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        setClientData(res.id, phone);
        document.getElementById('cpClientNameDisplay').innerText = name;
        document.getElementById('cpStep2').style.display = 'none';
        document.getElementById('cpStep3').style.display = 'block';

        const myReqDiv = document.getElementById('cpMyRequests');
        if(myReqDiv) myReqDiv.style.display = 'none';

    } catch (e) {
        alert('خطأ في التسجيل: ' + e.message);
        if(btn) {
            btn.disabled = false;
            btn.innerHTML = 'حفظ ومتابعة ✅';
        }
    }
}

// ==================================================
// 5. إرسال الطلب + تجهيز الواتساب 💬
// ==================================================
let currentRequestId = null; // متغير عشان نحفظ رقم الطلب

export async function submitClientRequest() {
    const devInput = document.getElementById('cpDeviceType');
    const devType = devInput.value;
    const desc = document.getElementById('cpDesc').value;

    if (!devType) return alert('يرجى اختيار أو كتابة نوع الجهاز');
    if (!desc) return alert('يرجى وصف المشكلة');

    const btn = document.querySelector('#cpStep3 .btn-submit');
    if(btn) {
        btn.innerHTML = 'جاري الإرسال... 🚀';
        btn.disabled = true;
    }

    const clientName = document.getElementById('cpClientNameDisplay').innerText;

    // 🔥 توليد رقم عشوائي مكون من 6 أرقام
    const reqId = Math.floor(100000 + Math.random() * 900000).toString();

    try {
        // تسجيل الطلب
        await db.collection('requests').add({
            requestId: reqId, // 👈 حفظنا الرقم هنا
            clientId: clientState.currentClientId,
            clientName: clientName,
            clientPhone: clientState.currentClientPhone,
            deviceType: devType,
            deviceModel: '', 
            description: desc,
            priority: 'normal',
            status: 'new',
            estimatedCost: 0,
            createdBy: 'Client Portal',
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            displayDate: new Date().toLocaleDateString('ar-EG')
        });

        currentRequestId = reqId; // حفظنا الرقم الجديد عشان الواتساب

        document.getElementById('cpStep3').style.display = 'none';
        const myReqDiv = document.getElementById('cpMyRequests');
        if(myReqDiv) myReqDiv.style.display = 'none';

        // عرض شاشة النجاح (لازم نحدث الدالة في UI عشان تعرض الرقم ده)
        if(window.showSuccessScreen) {
             window.showSuccessScreen(reqId);
        } else {
             // Fallback لو الدالة مش موجودة في window
             document.getElementById('cpStep4').style.display = 'block';
        }

    } catch (e) {
        alert('حدث خطأ: ' + e.message);
        if(btn) {
            btn.innerHTML = '🚀 إرسال الطلب';
            btn.disabled = false;
        }
    }
}

export function sendMediaToWhatsapp() {
    if (!currentRequestId) return alert("حدث خطأ، لا يوجد رقم للطلب");
    
    // رقم مركز الصيانة
    const adminPhone = "+201000000000"; 
    
    const msg = `السلام عليكم، أنا سجلت طلب صيانة برقم: ${currentRequestId} \nوعايز أبعت صور وفيديو للمشكلة.`;
    
    const url = `https://wa.me/${adminPhone}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
}

export function showRequestForm() {
    document.getElementById('cpMyRequests').style.display = 'none';
    document.getElementById('cpDeviceSelect').focus();
}
// js/clientsActions.js

// ... (باقي الكود بتاعك زي ما هو) ...

// ==========================================
// 📥 استيراد العملاء من ملف Excel
// ==========================================

// 1. دالة لفتح نافذة اختيار الملف
export function triggerImportClients() {
    document.getElementById('importClientFile').click();
}

// 2. دالة قراءة الملف ورفعه لقاعدة البيانات
export async function importClientsExcel(inputElement) {
    const file = inputElement.files[0];
    if (!file) return;

    // حماية: التأكد من الصلاحيات (لو عايز تقفلها على الأدمن بس)
    // if (!enforcePermission('import_data')) return; 

    const confirmMsg = confirm("هل أنت متأكد من استيراد البيانات؟\n⚠️ يفضل أن يكون الملف يحتوي على الأعمدة: (الاسم، الهاتف، العنوان)");
    if (!confirmMsg) {
        inputElement.value = ''; // تفريغ الملف
        return;
    }

    const reader = new FileReader();

    reader.onload = async function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            
            // قراءة أول ورقة في ملف الإكسيل
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            
            // تحويل البيانات لـ JSON
            const jsonParams = { 
                defval: "" // الخانات الفاضية تبقى نص فاضي
            };
            const jsonData = XLSX.utils.sheet_to_json(worksheet, jsonParams);

            if (jsonData.length === 0) {
                alert("الملف فارغ!");
                return;
            }

            // عداد للنجاح والفشل
            let successCount = 0;
            let skippedCount = 0;

            // بدء عملية الرفع
            // بنعمل Loop على كل صف في الإكسيل
            const promises = jsonData.map(async (row) => {
                // محاولة تخمين أسماء الأعمدة (سواء كتبتها بالعربي أو الإنجليزي)
                // Name, Phone, Address, Type
                
                const name = row['الاسم'] || row['name'] || row['Name'] || row['اسم العميل'];
                const phone = row['الهاتف'] || row['phone'] || row['Phone'] || row['رقم الهاتف'] || row['الموبايل'];
                const addr = row['العنوان'] || row['address'] || row['Address'] || '';
                const type = row['النوع'] || row['type'] || row['Type'] || 'عادي';
                const notes = row['ملاحظات'] || row['notes'] || row['Notes'] || 'تم استيراده من Excel';

                // لازم يكون فيه اسم ورقم تليفون على الأقل
                if (!name || !phone) {
                    skippedCount++;
                    return; 
                }

                // التأكد إن الرقم مش موجود قبل كدة (اختياري عشان ميعملش تكرار)
                // لو العدد كبير أوي ممكن الخطوة دي تبطأ العملية شوية
                const check = await window.db.collection('clients').where('phone', '==', phone.toString()).get();
                
                if (!check.empty) {
                    skippedCount++; // العميل موجود بالفعل
                    return;
                }

                // إضافة العميل
                await window.db.collection('clients').add({
                    name: String(name).trim(),
                    phone: String(phone).trim(),
                    addr: String(addr).trim(),
                    type: type,
                    notes: notes,
                    location: '', // مفيش لوكيشن من الإكسيل غالباً
                    createdBy: window.currentUser.email,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                
                successCount++;
            });

            // انتظار انتهاء كل العمليات
            await Promise.all(promises);

            alert(`✅ تمت العملية بنجاح!\n- تم إضافة: ${successCount} عميل\n- تم تخطي (مكرر أو ناقص): ${skippedCount}`);
            
            // إعادة تحميل الصفحة أو الجدول لتحديث البيانات
            location.reload(); 

        } catch (error) {
            console.error(error);
            alert("حدث خطأ أثناء قراءة الملف: " + error.message);
        } finally {
            inputElement.value = ''; // تنظيف الـ Input عشان لو حبيت ترفع نفس الملف تاني
        }
    };

    reader.readAsArrayBuffer(file);
}