// js/invoicesMain.js
import * as UI from './invoicesUI.js';
import * as Actions from './invoicesActions.js';

// ربط دوال الواجهة
window.filterInvClients = UI.filterInvClients;
window.fillInvSelect = UI.fillInvSelect;
window.setInvPhone = UI.setInvPhone;
window.addInvItem = UI.addInvItem;
window.calcInv = UI.calcInv;
window.resetInv = UI.resetInv;
window.renderArchive = UI.renderArchive;
window.toggleGroup = UI.toggleGroup;
window.editInv = UI.editInv;

// ربط دوال الأكشن
window.saveInv = Actions.saveInv;
window.delInv = Actions.delInv;
window.printInv = Actions.printInv;

console.log("Invoices module loaded.");