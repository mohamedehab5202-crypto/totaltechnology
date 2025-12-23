// chatMain.js
import { setupChatListeners } from './chatListeners.js';
import * as UI from './chatUI.js';
import * as Actions from './chatActions.js';

// تصدير الدوال للـ Global Scope (Window) لكي تعمل مع HTML Attributes
// مثل onclick="toggleChat()"
window.toggleChat = UI.toggleChat;
window.renderEmployeesList = UI.renderEmployeesList;
window.openChatWindow = UI.openChatWindow;
window.renderMessages = UI.renderMessages;
window.minimizeWindow = UI.minimizeWindow;
window.restoreMinChat = UI.restoreMinChat;
window.closeWindow = UI.closeWindow;

window.sendMsgFromBtn = Actions.sendMsgFromBtn;
window.markAsRead = Actions.markAsRead;
window.updateUserStatus = Actions.updateUserStatus;

// جعل دالة الإعداد متاحة أيضاً إذا كنت تستدعيها يدوياً
window.setupChatListeners = setupChatListeners;

console.log("Chat system modules loaded.");

// ملاحظة: setupChatListeners يجب أن تُستدعى بعد التأكد من أن currentUser متاح
// عادة يتم استدعاؤها داخل مراقب الـ Auth في الملف السابق