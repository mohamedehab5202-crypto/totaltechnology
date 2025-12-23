// chatUtils.js
export function sanitizeId(email) {
    return email.replace(/[^a-zA-Z0-9]/g, '_');
}

export function showToast(senderEmail, text) {
    // كود الإشعار (اختياري كما هو في المصدر)
    console.log(`New message from ${senderEmail}: ${text}`);
}