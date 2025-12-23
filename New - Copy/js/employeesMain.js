import * as UI from './employeesUI.js';
import * as Actions from './employeesActions.js';

// ربط دوال الواجهة
window.renderEmployees = UI.renderEmployees;
window.openPermissionsModal = UI.openPermissionsModal;
window.loadUserPermissions = UI.loadUserPermissions;
window.showLoginLogs = UI.showLoginLogs;
window.showEmpWork = UI.showEmpWork;
window.openEditEmp = UI.openEditEmp;
window.openAddUser = UI.openAddUser;

// ربط دوال الأكشن
window.saveUserPermissions = Actions.saveUserPermissions;
window.saveEmpChanges = Actions.saveEmpChanges;
window.deleteEmp = Actions.deleteEmp;
window.createNewUser = Actions.createNewUser;

console.log("Employees module loaded.");