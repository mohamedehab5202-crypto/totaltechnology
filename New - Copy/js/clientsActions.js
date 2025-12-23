// js/clientsActions.js
window.nav('../main.js');

// --- SAVE NEW CLIENT ---
export async function saveNewClient() {
    if (typeof enforcePermission === 'function' && !enforcePermission('add_client')) return;

    const n = document.getElementById('newClientName').value;
    const ph = document.getElementById('newClientPhone').value;
    const ad = document.getElementById('newClientAddr').value;
    const loc = document.getElementById('newClientLoc').value;
    const type = document.getElementById('newClientType').value;
    const notes = document.getElementById('newClientNotes').value;

    if(!n || !ph) return alert('يجب كتابة الاسم ورقم الهاتف على الأقل');
    
    // التحقق من التكرار على السيرفر
    const dupCheck = await db.collection('clients').where('phone', '==', ph).get();
    if(!dupCheck.empty) return alert('⛔ خطأ: هذا الرقم مسجل لعميل آخر بالفعل! (تم التحقق من السيرفر)');

    const btn = document.getElementById('saveClientBtn');
    if(btn) btn.disabled = true;

    const data = {
        name: n, 
        phone: ph, 
        addr: ad, 
        location: loc, 
        type: type, 
        notes: notes,
        createdBy: currentUser.email, 
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    try {
        await db.collection('clients').add(data);
        await db.collection('logs').add({
            empEmail: currentUser.email, 
            action: 'إضافة عميل',
            details: `قام بإضافة العميل الجديد: ${n}`,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        alert('تم إضافة العميل بنجاح ✅'); 
        
        // استدعاء دالة التنقل
        if(typeof nav === 'function') nav('clients');
        else if(window.nav) window.nav('clients');

    } catch(e) { 
        alert(e.message); 
    }
    if(btn) btn.disabled = false;
}

// --- SAVE CLIENT CHANGES ---
export async function saveClientChanges() {
    if (typeof enforcePermission === 'function' && !enforcePermission('edit_client')) return;

    const id = document.getElementById('editClientId').value;
    const name = document.getElementById('editClientName').value;
    const phone = document.getElementById('editClientPhone').value;
    const addr = document.getElementById('editClientAddr').value;
    const location = document.getElementById('editClientLoc').value;
    const type = document.getElementById('editClientType').value;
    const notes = document.getElementById('editClientNotes').value;

    if(!name || !phone) return alert('الاسم والهاتف مطلوبان');

    try {
        await db.collection('clients').doc(id).update({
            name: name, 
            phone: phone, 
            addr: addr, 
            location: location, 
            type: type, 
            notes: notes
        });
        alert('تم تعديل البيانات بنجاح ✅'); 
        if(typeof closeModals === 'function') closeModals();
        
        // تحديث الجدول لو مفتوح
        if(window.renderClients) window.renderClients();

    } catch(e) { 
        alert('حدث خطأ: ' + e.message); 
    }
}

// --- DELETE CLIENT ---
export async function deleteClient(id) {
    if (typeof enforcePermission === 'function' && !enforcePermission('delete_client')) return;

    if(confirm('هل أنت متأكد من حذف هذا العميل نهائياً؟ ⚠️')) {
        try { 
            await db.collection('clients').doc(id).delete(); 
            alert('تم حذف العميل 🗑️'); 
            // تحديث الجدول
            if(window.renderClients) window.renderClients();
        } 
        catch(e) { 
            alert('حدث خطأ أثناء الحذف: ' + e.message); 
        }
    }
}

// --- EXPORT CLIENTS TO EXCEL ---
export function exportExcel() {
    if (typeof enforcePermission === 'function' && !enforcePermission('export_data')) return;
    
    const allClients = typeof clients !== 'undefined' ? clients : [];

    const data = allClients.map(c => ({
        "الاسم": c.name, 
        "الهاتف": c.phone, 
        "العنوان": c.addr, 
        "الموقع": c.location, 
        "النوع": c.type || 'عادي'
    }));
    
    if(typeof XLSX === 'undefined') return alert('مكتبة الإكسيل غير محملة');

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Clients");
    XLSX.writeFile(wb, "Clients.xlsx");
}

// ==========================================
// 📥 دوال استيراد العملاء من EXCEL
// ==========================================

// 1. فتح نافذة الملف
export function triggerImportClients() {
    document.getElementById('importClientFile').click();
}

// 2. قراءة الملف والرفع
export async function importClientsExcel(inputElement) {
    const file = inputElement.files[0];
    if (!file) return;

    if (!confirm("هل أنت متأكد من استيراد البيانات؟\n⚠️ يجب أن يحتوي الملف على أعمدة: الاسم، الهاتف")) {
        inputElement.value = '';
        return;
    }

    const reader = new FileReader();

    reader.onload = async function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            
            // تحويل البيانات لـ JSON
            const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

            if (jsonData.length === 0) {
                alert("الملف فارغ!");
                return;
            }

            let successCount = 0;
            let skippedCount = 0;

            const promises = jsonData.map(async (row) => {
                // محاولة قراءة الأعمدة بأكثر من صيغة
                const name = row['الاسم'] || row['name'] || row['Name'] || row['اسم العميل'];
                const phone = row['الهاتف'] || row['phone'] || row['Phone'] || row['رقم الهاتف'] || row['الموبايل'];
                const addr = row['العنوان'] || row['address'] || row['Address'] || '';
                const type = row['النوع'] || row['type'] || row['Type'] || 'عادي';
                
                if (!name || !phone) {
                    skippedCount++;
                    return; 
                }

                // التحقق من التكرار (لتجنب الدوبلكيت)
                const check = await db.collection('clients').where('phone', '==', String(phone)).get();
                if (!check.empty) {
                    skippedCount++;
                    return;
                }

                await db.collection('clients').add({
                    name: String(name).trim(),
                    phone: String(phone).trim(),
                    addr: String(addr).trim(),
                    type: type,
                    notes: 'تم الاستيراد من Excel',
                    location: '', 
                    createdBy: currentUser ? currentUser.email : 'System',
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                
                successCount++;
            });

            await Promise.all(promises);

            alert(`✅ تمت العملية بنجاح!\n- تم إضافة: ${successCount} عميل\n- تم تخطي (مكرر أو ناقص): ${skippedCount}`);
            
            // 🔥 التعديل هنا: تحديث القائمة بدلاً من إعادة تحميل الصفحة
            if(window.renderClients) {
                window.renderClients(); // دالة موجودة في clientsUI.js ومربوطة بـ window
            } else {
                console.log("renderClients not found, please refresh manually");
            }

        } catch (error) {
            console.error(error);
            alert("حدث خطأ أثناء قراءة الملف: " + error.message);
        } finally {
            inputElement.value = ''; 
        }
    };

    reader.readAsArrayBuffer(file);
}