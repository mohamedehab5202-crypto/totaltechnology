// js/clientUI.js

export function setupEnterKey(id, actionFunc) {
    const el = document.getElementById(id);
    if(el) {
        el.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (typeof actionFunc === 'function') actionFunc(); }
        });
    }
}

export function getPortalLocation(btn) {
    if(!navigator.geolocation) return alert('المتصفح لا يدعم GPS');
    const originalText = btn.innerText; btn.innerText = '⏳'; btn.disabled = true;
    navigator.geolocation.getCurrentPosition(
        (pos) => {
            const link = `https://www.google.com/maps?q=$${pos.coords.latitude},${pos.coords.longitude}`;
            document.getElementById('cpLocation').value = link;
            btn.innerText = '✅'; btn.disabled = false;
        },
        () => { alert('فشل تحديد الموقع'); btn.innerText = originalText; btn.disabled = false; },
        { enableHighAccuracy: true }
    );
}

export function initPortalUI() {
    document.body.classList.add('portal-mode'); 
    ['loginScreen', 'app'].forEach(id => { const el = document.getElementById(id); if(el) el.style.display = 'none'; });
    const chat = document.querySelector('.chat-widget'); if(chat) chat.style.display = 'none';
    
    ['cpPhone', 'cpRegisterPhone', 'cpName', 'cpAddr', 'cpLocation', 'cpDeviceType', 'cpDesc'].forEach(id => {
        const el = document.getElementById(id); if(el) el.value = '';
    });
    const portal = document.getElementById('clientPortal'); if (portal) portal.style.display = 'block';
    
    // ربط الدالة بالـ Window عشان clientActions يشوفها
    window.showSuccessScreen = showSuccessScreen;
}

export function showSuccessScreen(reqId) {
    const step4 = document.getElementById('cpStep4');
    const companyPhone = "201000000000"; // ⚠️ اكتب رقمك هنا
    const msg = `السلام عليكم، بخصوص طلب الصيانة رقم (#${reqId}).%0aمرفق الصور/الفيديو الخاص بالمشكلة:`;
    const waLink = `https://wa.me/${companyPhone}?text=${msg}`;

    step4.innerHTML = `
        <div style="text-align:center;">
            <div style="font-size:4em; margin-bottom:10px;">✅</div>
            <h2 style="color:#10b981;">تم تسجيل الطلب بنجاح!</h2>
            
            <div style="margin: 20px 0; padding: 10px; background: #e0f2fe; border-radius: 8px; display: inline-block;">
                <p style="margin:0; color:#0369a1; font-size:1.1em;">رقم الطلب / Ticket ID</p>
                <div style="font-size: 2.5em; font-weight: 800; color: #0284c7; letter-spacing: 2px;">${reqId}</div>
            </div>

            <div style="background:#f0fdf4; border:1px solid #bbf7d0; padding:15px; border-radius:12px; margin:20px 0;">
                <p style="font-weight:bold; color:#15803d; margin-bottom:10px;">📸 عندك صور أو فيديو للمشكلة؟</p>
                <a href="${waLink}" target="_blank" style="display:inline-block; background:#25D366; color:white; text-decoration:none; padding:10px 20px; border-radius:8px; font-weight:bold;">إرسال ميديا (واتساب) 📱</a>
            </div>
            <div style="margin-top:20px; border-top:1px dashed #ccc; padding-top:15px;">
                <div style="background:linear-gradient(135deg, #6366f1, #a855f7); color:white; padding:10px; border-radius:8px;">🔥 خصم 20% على استبدال الكاميرات القديمة!</div>
            </div>
            <button onclick="location.reload()" class="cp-btn" style="background:#64748b; margin-top:20px;">عودة للرئيسية 🏠</button>
        </div>`;
    step4.style.display = 'block';
}