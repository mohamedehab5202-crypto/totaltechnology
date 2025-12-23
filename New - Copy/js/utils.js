// js/utils.js

// --- SECURITY FIX: دالة الحماية ---
export function escapeHtml(text) {
    if (!text) return text;
    if (typeof text !== 'string') return text;
    return text
        .replace(/&/g, "&")
        .replace(/</g, "<")
        .replace(/>/g, ">")
        .replace(/"/g, '"')
        .replace(/'/g, "'");
}