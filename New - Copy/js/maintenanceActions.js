// js/maintenanceActions.js
import { enforcePermission } from './permissions.js';
import { nav } from './navigation.js';
import { closeModals } from './uiHelpers.js';
import { renderRequestsLog } from './maintenanceUI.js';

// --- CONFIRM STATUS CHANGE (For Scheduled) ---
export async function confirmStatusChange() {
    const id = document.getElementById('statusReqId').value;
    const date = document.getElementById('statusDateInput').value;
    if(!date) return alert('يرجى اختيار التاريخ');
    
    await window.db.collection('requests').doc(id).update({ 
        status: 'scheduled', 
        visitDate: date 
    });
    
    const req = (window.maintenanceReqs || []).find(r => r.id === id);
    await window.db.collection('logs').add({
        empEmail: window.currentUser.email, 
        action: 'تغيير حالة طلب',
        details: `تحديد موعد زيارة للعميل (${req?req.clientName:'-'}) بتاريخ: ${date}`,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    
    closeModals();
}

// --- SAVE MAINTENANCE REQUEST ---
export async function saveMaintenanceRequest() {
    if (!enforcePermission('create_request')) return;

    const cid = document.getElementById('maintClientSelect').value;
    const c = (window.clients || []).find(x => x.id === cid);
    const desc = document.getElementById('maintDesc').value;
    const devType = document.getElementById('maintDeviceType').value;
    const devModel = document.getElementById('maintDeviceModel').value;
    const devSerial = document.getElementById('maintDeviceSerial').value;
    const priority = document.querySelector('input[name="priority"]:checked').value;
    const estCost = document.getElementById('maintEstCost').value;

    if(!cid) return alert('يرجى اختيار العميل أولاً');
    if(!desc) return alert('يرجى كتابة وصف المشكلة');

    const btn = document.getElementById('saveMaintBtn');
    if(btn) btn.disabled = true;

    // 🔥 توليد رقم الطلب (6 أرقام)
    const reqId = Math.floor(100000 + Math.random() * 900000).toString();

    const data = {
        requestId: reqId, // 👈 الحفظ هنا
        clientId: cid, 
        clientName: c.name, 
        clientPhone: c.phone,
        description: desc, 
        deviceType: devType, 
        deviceModel: devModel, 
        deviceSerial: devSerial,
        priority: priority, 
        estimatedCost: estCost, 
        visitDate: '', 
        status: 'new', 
        createdBy: window.currentUser.email,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        displayDate: new Date().toLocaleDateString('ar-EG')
    };

    try {
        await window.db.collection('requests').add(data);
        alert(`تم فتح تذكرة الصيانة بنجاح (رقم: ${reqId}) ✅`);
        
        document.getElementById('maintDesc').value = '';
        document.getElementById('maintDeviceType').value = '';
        document.getElementById('maintDeviceModel').value = '';
        document.getElementById('maintDeviceSerial').value = '';
        document.getElementById('maintEstCost').value = '';
        document.getElementById('maintClientSelect').value = '';
        if(document.getElementById('searchMaintInput')) document.getElementById('searchMaintInput').value = ''; 
        document.getElementById('maintClientCard').style.display = 'none';
        
        nav('requestsLog'); 
    } catch(e) { 
        alert(e.message); 
    }
    if(btn) btn.disabled = false;
}

// --- DELETE REQUEST ---
export async function deleteReq(id) {
    if (!enforcePermission('delete_request')) return;

    if(confirm('هل أنت متأكد من حذف طلب الصيانة هذا نهائياً؟ ⚠️')) {
        try { 
            await window.db.collection('requests').doc(id).delete(); 
            alert('تم حذف الطلب 🗑️'); 
            renderRequestsLog(); 
        } 
        catch(e) { 
            alert('حدث خطأ: ' + e.message); 
        }
    }
}

// --- EXPORT REQUESTS TO EXCEL ---
export function exportRequestsExcel() {
    if (!enforcePermission('export_data')) return;

    let data = [];
    const allReqs = window.maintenanceReqs || [];
    const allClients = window.clients || [];
    
    allClients.forEach(c => {
        const clientReqs = allReqs.filter(r => r.clientPhone === c.phone);
        const translateStatus = (s) => ({
            'new':'قيد الانتظار', 
            'scheduled':'تم تحديد موعد', 
            'done':'تم الإصلاح', 
            'canceled':'ملغي'
        }[s] || s);
        
        const translatePriority = (p) => (p === 'urgent' ? 'مستعجل' : 'عادي');

        if (clientReqs.length > 0) {
            clientReqs.forEach(r => {
                data.push({
                    "رقم الطلب": r.requestId || '-',
                    "اسم العميل": c.name, 
                    "الهاتف": c.phone, 
                    "العنوان": c.addr || '',
                    "وصف الطلب": r.description, 
                    "نوع الجهاز": r.deviceType || '', 
                    "الموديل": r.deviceModel || '',
                    "السيريال": r.deviceSerial || '', 
                    "الأولوية": translatePriority(r.priority),
                    "التكلفة المتوقعة": r.estimatedCost || '', 
                    "تاريخ التسجيل": r.displayDate,
                    "تاريخ الزيارة": r.visitDate || 'غير محدد', 
                    "الحالة": translateStatus(r.status)
                });
            });
        } else {
            data.push({ 
                "اسم العميل": c.name, 
                "الهاتف": c.phone, 
                "العنوان": c.addr || '', 
                "وصف الطلب": "لا يوجد طلبات" 
            });
        }
    });
    
    if(typeof XLSX === 'undefined') return alert('مكتبة الإكسيل غير محملة');

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Syanat_Report");
    XLSX.writeFile(wb, "Maintenance_Report.xlsx");
}