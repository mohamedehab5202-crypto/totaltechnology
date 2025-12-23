// logs.js
export function saveLoginLog(email, device, locationData) {
    db.collection('logs').add({
        empEmail: email,
        action: 'تسجيل دخول',
        details: `الجهاز: ${device}`,
        location: locationData, 
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
}