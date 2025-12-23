// js/notificationsState.js

export const notifState = {
    allNotifications: [],
    sessionStart: new Date(),
    isSystemInitialized: false,
    sound: new Audio("https://actions.google.com/sounds/v1/alarms/beep_short.ogg")
};

export function setNotifications(arr) {
    notifState.allNotifications = arr;
}

export function setInitialized(val) {
    notifState.isSystemInitialized = val;
}