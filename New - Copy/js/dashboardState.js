// js/dashboardState.js

export const dashboardState = {
    currentActTab: 'reqs',
    mapInstance: null,      // لتخزين كائن الخريطة
    mapMarkers: [],         // لتخزين العلامات على الخريطة
    preventRefresh: false   // قفل التحديث عند التنقل
};

export function setPreventRefresh(val) {
    dashboardState.preventRefresh = val;
}

export function setCurrentTab(tab) {
    dashboardState.currentActTab = tab;
}