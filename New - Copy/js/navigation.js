// js/navigation.js
import { hasPermission } from './permissions.js';
import { closeSidebar } from './uiHelpers.js'; 

export function nav(pid) {
    // ربط الصفحات بالصلاحيات
    const pagePermMap = {
        'dashboard': 'view_dashboard',
        'requestsLog': 'view_requests',
        'addClient': 'add_client',
        'clients': 'view_clients',
        'maintenance': 'create_request',
        'archive': 'view_invoices',
        'employees': 'view_employees',
        'reports': 'view_dashboard' // ضفنا دي عشان الأدمن بس هو اللي يشوفها
    };

    if (pagePermMap[pid] && !hasPermission(pagePermMap[pid])) {
        alert('⛔ عذراً، ليس لديك صلاحية للدخول لهذه الصفحة.');
        return;
    }

    closeSidebar();
    
    document.querySelectorAll('.page').forEach(p => {
        p.classList.remove('active');
        // إظهار الصفحات للمدير دائماً
        if(p.classList.contains('admin-only') && window.currentUserRole === 'admin') {
             p.style.display = ''; 
        }
    });

    const targetPage = document.getElementById(pid + 'Page');
    if(targetPage) targetPage.classList.add('active');

    document.querySelectorAll('.sidebar button').forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.querySelector(`.sidebar button[onclick="nav('${pid}')"]`);
    if(activeBtn) activeBtn.classList.add('active');

    // استدعاء الدوال الخاصة بكل صفحة
    if (pid === 'dashboard' && window.updateDashboard) window.updateDashboard();
    if (pid === 'addClient' && window.resetNewClientForm) window.resetNewClientForm();
    if (pid === 'maintenance' && window.fillMaintenanceClientSelect) window.fillMaintenanceClientSelect();
    if (pid === 'requestsLog' && window.renderRequestsLog) window.renderRequestsLog();
    if (pid === 'clients' && window.renderClients) {
        const sInp = document.getElementById('searchClient');
        if (sInp) sInp.value = '';
        window.renderClients();
    }
    if (pid === 'archive' && window.renderArchive) window.renderArchive();
    if (pid === 'employees' && window.renderEmployees) window.renderEmployees();
    if (pid === 'settings' && window.updateSettingsUI) window.updateSettingsUI();
    
    // +++ الإضافة الجديدة: تشغيل صفحة التقارير +++
    if (pid === 'reports' && window.initReports) window.initReports();
    
    window.scrollTo(0, 0);
}