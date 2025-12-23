// js/sync.js

export function startSync() {
    // 1. Settings
    db.collection('settings').doc('config').onSnapshot(doc => {
        if(doc.exists) {
            const d = doc.data();
            systemConfig.name = d.name || systemConfig.name;
            systemConfig.slogan = d.slogan || systemConfig.slogan;
            systemConfig.logo = d.logo || '';
        }
    });
    
    // 2. Clients
    db.collection('clients').orderBy('createdAt','desc').onSnapshot(s => {
        window.clients = s.docs.map(d=>({id:d.id, ...d.data()}));
        
        // تحديث القوائم المعتمدة على العملاء إذا كانت دوالها موجودة
        if(window.fillInvSelect) window.fillInvSelect();
        if(document.getElementById('maintenancePage').classList.contains('active') && window.fillMaintenanceClientSelect) {
            window.fillMaintenanceClientSelect();
        }
        if(document.getElementById('clientsPage').classList.contains('active') && window.renderClients) {
            window.renderClients();
        }
        if(document.getElementById('requestsLogPage').classList.contains('active') && window.renderRequestsLog) {
            window.renderRequestsLog();
        }
        if(document.getElementById('dashboardPage').classList.contains('active') && window.updateDashboard) {
            window.updateDashboard();
        }
    });
    
    // 3. Invoices
    db.collection('invoices').orderBy('createdAt','desc').onSnapshot(s => {
        window.invoices = s.docs.map(d=>({id:d.id, ...d.data()}));
        if(document.getElementById('archivePage').classList.contains('active') && window.renderArchive) {
            window.renderArchive();
        }
    }, error => console.error(error));
    
    // 4. Requests
    db.collection('requests').orderBy('createdAt','desc').onSnapshot(s => {
        window.maintenanceReqs = s.docs.map(d=>({id:d.id, ...d.data()}));
        if(document.getElementById('requestsLogPage').classList.contains('active') && window.renderRequestsLog) {
            window.renderRequestsLog();
        }
        if(document.getElementById('dashboardPage').classList.contains('active') && window.updateDashboard) {
            window.updateDashboard();
        }
    });
    
    // 5. Users
    db.collection('users').onSnapshot(s => {
        window.users = s.docs.map(d=>({id:d.id, ...d.data()}));
        if(document.getElementById('employeesPage').classList.contains('active') && window.renderEmployees) {
            window.renderEmployees();
        }
        if(window.currentUser && window.updateSettingsUI) window.updateSettingsUI();
    });
}