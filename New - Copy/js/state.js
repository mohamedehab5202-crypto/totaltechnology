// state.js
export let authState = {
    tempLoginPosition: null
};

export function setTempLoginPosition(pos) {
    authState.tempLoginPosition = pos;
}