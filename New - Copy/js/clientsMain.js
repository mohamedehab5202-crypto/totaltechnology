// clientsMain.js
import * as UI from './clientsUI.js';
import * as Actions from './clientsActions.js';
import { showSuccessScreen } from './clientUI.js'; // ضيف دي فوق مع الـ imports

// ربط دوال الواجهة بـ window
window.checkDuplicateClient = UI.checkDuplicateClient;
window.getCurrentLocation = UI.getCurrentLocation;
window.resetNewClientForm = UI.resetNewClientForm;
window.renderClients = UI.renderClients;
window.openEditClient = UI.openEditClient;
window.showSuccessScreen = showSuccessScreen;

// ربط دوال الأكشن بـ window
window.saveNewClient = Actions.saveNewClient;
window.saveClientChanges = Actions.saveClientChanges;
window.deleteClient = Actions.deleteClient;
window.exportExcel = Actions.exportExcel;

console.log("Clients module loaded successfully.");