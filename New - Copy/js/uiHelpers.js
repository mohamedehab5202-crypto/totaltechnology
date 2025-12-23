// js/uiHelpers.js

export function togglePass() { 
    const i = document.getElementById('loginPass'); 
    if(i) i.type = i.type === 'password' ? 'text' : 'password'; 
}

export function closeSidebar() { 
    const sb = document.getElementById('sidebar');
    const ov = document.getElementById('overlay');
    if(sb) sb.classList.remove('active'); 
    if(ov) ov.classList.remove('active'); 
}

export function openSidebar() { 
    const sb = document.getElementById('sidebar');
    const ov = document.getElementById('overlay');
    if(sb) sb.classList.add('active'); 
    if(ov) ov.classList.add('active'); 
}

export function closeModals() { 
    const overlay = document.getElementById('modalOverlay');
    if(overlay) overlay.style.display='none'; 
    document.querySelectorAll('.modal').forEach(m => m.style.display='none'); 
}