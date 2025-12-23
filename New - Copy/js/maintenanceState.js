// js/maintenanceState.js

export const maintState = {
    currentReqFilter: 'all'
};

export function setReqFilterState(val) {
    maintState.currentReqFilter = val;
}