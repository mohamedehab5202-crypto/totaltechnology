// clientState.js
export const clientState = {
    currentClientId: null,
    currentClientPhone: null
};

export function setClientData(id, phone) {
    if(id) clientState.currentClientId = id;
    if(phone) clientState.currentClientPhone = phone;
}