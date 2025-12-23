// js/maintenanceMain.js
import * as UI from './maintenanceUI.js';
import * as Actions from './maintenanceActions.js';

// ربط دوال الواجهة
window.setReqFilter = UI.setReqFilter;
window.renderRequestsLog = UI.renderRequestsLog;
window.changeReqStatus = UI.changeReqStatus;
window.filterMaintClients = UI.filterMaintClients;
window.fillMaintenanceClientSelect = UI.fillMaintenanceClientSelect;
window.fillMaintClientDetails = UI.fillMaintClientDetails;

// ربط دوال الأكشن
window.confirmStatusChange = Actions.confirmStatusChange;
window.saveMaintenanceRequest = Actions.saveMaintenanceRequest;
window.deleteReq = Actions.deleteReq;
window.exportRequestsExcel = Actions.exportRequestsExcel;

console.log("Maintenance module loaded.");