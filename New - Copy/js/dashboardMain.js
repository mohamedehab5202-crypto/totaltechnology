// js/dashboardMain.js
import * as UI from './dashboardUI.js';

window.updateDashboard = UI.updateDashboard;
window.switchActTab = UI.switchActTab;
window.renderRecentActivity = UI.renderRecentActivity;
window.goToActivity = UI.goToActivity;
// initDashboardMap و renderStatusChart دوال داخلية تستدعى بواسطة updateDashboard، لكن يمكن ربطها لو احتجنا
window.initDashboardMap = UI.initDashboardMap;

console.log("Dashboard module loaded.");