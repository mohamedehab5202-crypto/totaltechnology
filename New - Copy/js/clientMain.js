// js/clientMain.js
import { initPortalUI, setupEnterKey, getPortalLocation } from './clientUI.js';
import { 
    checkClientPhone, 
    registerClientAndNext, 
    submitClientRequest, 
    checkCustomDevice,     // <-- دالة جديدة
    sendMediaToWhatsapp,   // <-- دالة جديدة
    showRequestForm        // <-- دالة جديدة
} from './clientActions.js';

// تصدير الدوال للـ Global Scope
window.checkClientPhone = checkClientPhone;
window.registerClientAndNext = registerClientAndNext;
window.submitClientRequest = submitClientRequest;
window.getPortalLocation = getPortalLocation;
window.checkCustomDevice = checkCustomDevice;     // <-- ربطنا دي
window.sendMediaToWhatsapp = sendMediaToWhatsapp; // <-- ربطنا دي
window.showRequestForm = showRequestForm;         // <-- ربطنا دي

document.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    
    if (urlParams.get('mode') === 'client') {
        console.log("Portal Mode Activated");
        initPortalUI();
        
        setupEnterKey('cpPhone', checkClientPhone);
        setupEnterKey('cpName', registerClientAndNext);
        setupEnterKey('cpRegisterPhone', registerClientAndNext);
        setupEnterKey('cpAddr', registerClientAndNext);
        setupEnterKey('cpDeviceType', submitClientRequest);
        setupEnterKey('cpDesc', submitClientRequest);
    }
});