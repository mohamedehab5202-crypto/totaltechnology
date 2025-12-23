// js/main.js

// ================================================================
// 1. التهيئة الأساسية
// ================================================================
import './firebase-init.js';   
import './state.js';           
import './utils.js';           
import './uiHelpers.js';       
import './logs.js';            
import './permissions.js';     

// ================================================================
// 2. إعدادات النظام
// ================================================================
import './configMain.js';      
import './coreMain.js';        

// ================================================================
// 3. Auth
// ================================================================
import { loadLoginUsers } from './userLoader.js';
import { initAuthListener } from './authListener.js';
import { login, loginAsEmployee, logout, resetPass } from './authActions.js'; 

window.login = login;
window.loginAsEmployee = loginAsEmployee; 
window.logout = logout;
window.resetPass = resetPass;
window.loadLoginUsers = loadLoginUsers;

// ================================================================
// 4. موديولات النظام
// ================================================================
import './dashboardMain.js';     
import './clientsMain.js';       
import './maintenanceMain.js';   
import './invoicesMain.js';      
import './employeesMain.js';     
import './chatMain.js';          
import './notificationsMain.js'; 
import './clientMain.js';        

// 👇👇👇 تم إضافة هذا الجزء لربط دوال الاستيراد 👇👇👇
import { triggerImportClients, importClientsExcel } from './clientsActions.js';
window.triggerImportClients = triggerImportClients;
window.importClientsExcel = importClientsExcel;
// 👆👆👆

// ================================================================
// 5. بوابة الموظفين
// ================================================================
import * as EmpPortal from './employeePortal.js';

window.recordAttendance = EmpPortal.recordAttendance;
window.switchExpTab = EmpPortal.switchExpTab;
window.addExpenseRow = EmpPortal.addExpenseRow;
window.saveExpenseSheet = EmpPortal.saveExpenseSheet;
window.initEmployeePortal = EmpPortal.initEmployeePortal;
window.openPortalFromSidebar = EmpPortal.openPortalFromSidebar;

// ================================================================
// 6. تقارير الأدمن
// ================================================================
import * as Reports from './reportsMain.js';

window.initReports = Reports.initReports;
window.switchReportTab = Reports.switchReportTab;
window.loadAttendanceReport = Reports.loadAttendanceReport;
window.loadMonthlyReport = Reports.loadMonthlyReport; 
window.resetToDailyReport = Reports.resetToDailyReport; // <-- تمت الإضافة
window.loadExpensesReport = Reports.loadExpensesReport;
window.showReportMap = Reports.showReportMap;
window.closeReportMap = Reports.closeReportMap;
window.deleteExpense = Reports.deleteExpense;

// ================================================================
// 7. ملفات Admin & Settings
// ================================================================
import * as Settings from './settings.js';
import * as Admin from './adminUsers.js';

window.openSettingModal = Settings.openSettingModal;
window.updateAvatarPreview = Settings.updateAvatarPreview;
window.saveMyProfile = Settings.saveMyProfile;
window.saveSystemConfig = Settings.saveSystemConfig;
window.changeUserPassword = Settings.changeUserPassword;
window.changeUserEmail = Settings.changeUserEmail;
window.updateSettingsUI = Settings.updateSettingsUI;

window.openBannedModal = Admin.openBannedModal;
window.switchBanTab = Admin.switchBanTab;
window.renderBannedEmails = Admin.renderBannedEmails;
window.renderDeletedUsers = Admin.renderDeletedUsers;
window.restoreUser = Admin.restoreUser;
window.addBanEmail = Admin.addBanEmail;
window.unbanEmail = Admin.unbanEmail;

// ================================================================
// 8. وظائف الواجهة الجديدة
// ================================================================
window.toggleGroup = function(header) {
    const group = header.parentElement;
    group.classList.toggle('open');
};

// ================================================================
// 9. تشغيل النظام
// ================================================================
document.addEventListener('DOMContentLoaded', () => {
    console.log("🚀 System Linked & Started...");
    loadLoginUsers();
    initAuthListener();
    if(window.updatePortalClientList) window.updatePortalClientList();
});

// ================================================================
// 10. وظائف زر الخروج والاختيار (Logout Modal)
// ================================================================
window.openLogoutModal = function() {
    const modal = document.getElementById('epLogoutModal');
    if(modal) modal.style.display = 'flex';
};

window.closeLogoutModal = function() {
    const modal = document.getElementById('epLogoutModal');
    if(modal) modal.style.display = 'none';
};

window.exitPortalToDashboard = function() {
    closeLogoutModal();
    document.getElementById('employeePortalPage').style.display = 'none';
    document.getElementById('app').style.display = 'block';
};

// ================================================================
// 11. التعامل مع مودالات البوابة والبيانات المشتركة
// ================================================================

window.allClients = [];

// فتح المودال
window.openPortalModal = function(type) {
    if(type === 'client') {
        document.getElementById('portalAddClientModal').style.display = 'flex';
    } else if (type === 'maint') {
        document.getElementById('portalMaintModal').style.display = 'flex';
        updatePortalClientList(); 
    }
};

// إغلاق المودال
window.closePortalModal = function(type) {
    if(type === 'client') {
        document.getElementById('portalAddClientModal').style.display = 'none';
    } else if (type === 'maint') {
        document.getElementById('portalMaintModal').style.display = 'none';
    }
};

// تحديث قائمة العملاء
window.updatePortalClientList = function() {
    const select = document.getElementById('pm_maintClient');
    if(!select) return; 

    if(window.allClients.length > 0) {
        renderOptions(select, window.allClients);
    } else {
        select.innerHTML = '<option value="">⏳ جاري تحميل العملاء...</option>';
    }

    db.collection('clients').orderBy('dateAdded', 'desc').get().then((snapshot) => {
        window.allClients = []; 
        snapshot.forEach(doc => {
            let data = doc.data();
            data.id = doc.id;
            window.allClients.push(data);
        });
        
        renderOptions(select, window.allClients);
        
        if(typeof window.clientsData !== 'undefined') {
            window.clientsData = window.allClients; 
        }
        if(typeof renderClients === 'function') {
            renderClients(); 
        }

    }).catch(err => console.error("Error loading clients:", err));
};

function renderOptions(selectElement, data) {
    selectElement.innerHTML = '<option value="">-- اختر العميل --</option>';
    data.forEach(c => {
        selectElement.innerHTML += `<option value="${c.name}">${c.name} - ${c.phone}</option>`;
    });
}

// حفظ العميل الجديد
window.savePortalClientFull = function() {
    const name = document.getElementById('pm_clientName').value;
    const phone = document.getElementById('pm_clientPhone').value;
    const type = document.getElementById('pm_clientType').value;
    const addr = document.getElementById('pm_clientAddr').value;
    const loc = document.getElementById('pm_clientLoc').value;
    const notes = document.getElementById('pm_clientNotes').value;

    if(!name || !phone) return alert('⚠️ يرجى كتابة الاسم ورقم الهاتف!');

    const btn = event.target;
    const originalText = btn.innerHTML;
    btn.innerHTML = '⏳ جاري الحفظ...';
    btn.disabled = true;

    const newClient = {
        name: name,
        phone: phone,
        type: type,
        address: addr,
        location: loc,
        notes: notes,
        dateAdded: new Date().toISOString(),
        deleted: false, 
        addedBy: firebase.auth().currentUser ? firebase.auth().currentUser.email : 'Portal'
    };

    db.collection('clients').add(newClient).then((docRef) => {
        alert('✅ تم حفظ العميل بنجاح!');
        
        newClient.id = docRef.id;
        window.allClients.unshift(newClient); 
        
        if(typeof window.clientsData !== 'undefined') {
            window.clientsData.unshift(newClient);
        }

        if(typeof renderClients === 'function') {
            renderClients();
        }

        const select = document.getElementById('pm_maintClient');
        if(select) renderOptions(select, window.allClients);

        closePortalModal('client');
        
        document.getElementById('pm_clientName').value = '';
        document.getElementById('pm_clientPhone').value = '';
        document.getElementById('pm_clientAddr').value = '';
        document.getElementById('pm_clientNotes').value = '';

        btn.innerHTML = originalText;
        btn.disabled = false;

    }).catch(err => {
        alert('❌ خطأ: ' + err.message);
        btn.innerHTML = originalText;
        btn.disabled = false;
    });
};

// حفظ تذكرة الصيانة
window.savePortalMaintFull = function() {
    const clientName = document.getElementById('pm_maintClient').value;
    const device = document.getElementById('pm_deviceType').value;
    const model = document.getElementById('pm_deviceModel').value;
    const serial = document.getElementById('pm_deviceSerial').value;
    const desc = document.getElementById('pm_maintDesc').value;
    const cost = document.getElementById('pm_maintCost').value;
    const priority = document.getElementById('pm_maintPriority').value;

    if(!clientName || !desc) return alert('⚠️ اختر العميل واكتب وصف العطل!');

    const btn = event.target;
    const originalText = btn.innerHTML;
    btn.innerHTML = '⏳ جاري الفتح...';
    btn.disabled = true;

    db.collection('requests').add({
        clientName: clientName,
        device: device,
        model: model,
        serial: serial,
        problem: desc,
        cost: cost,
        priority: priority,
        status: 'new',
        date: new Date().toISOString(),
        tech: firebase.auth().currentUser ? firebase.auth().currentUser.email : 'Portal'
    }).then(() => {
        alert('✅ تم فتح التذكرة بنجاح!');
        closePortalModal('maint');
        
        document.getElementById('pm_deviceType').value = '';
        document.getElementById('pm_maintDesc').value = '';
        document.getElementById('pm_maintCost').value = '';
        
        btn.innerHTML = originalText;
        btn.disabled = false;
        
        if(typeof renderRequestsLog === 'function') renderRequestsLog();

    }).catch(err => {
        alert('❌ خطأ: ' + err.message);
        btn.innerHTML = originalText;
        btn.disabled = false;
    });
};

// دالة مساعدة لجلب اللوكيشن
window.getPortalLocation = function(btn) {
    if (navigator.geolocation) {
        btn.innerHTML = '⏳';
        navigator.geolocation.getCurrentPosition((pos) => {
            const link = `https://www.google.com/maps?q=${pos.coords.latitude},${pos.coords.longitude}`;
            const inputId = btn.previousElementSibling.id;
            document.getElementById(inputId).value = link;
            btn.innerHTML = '✅';
        }, (err) => {
            alert("تعذر تحديد الموقع.");
            btn.innerHTML = '📍';
        });
    } else {
        alert("المتصفح لا يدعم.");
    }
};