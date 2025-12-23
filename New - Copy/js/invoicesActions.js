// js/invoicesActions.js
import { enforcePermission } from './permissions.js';
import { nav } from './navigation.js';
import { resetInv } from './invoicesUI.js';
import { escapeHtml } from './utils.js';

// --- SAVE INVOICE ---
export async function saveInv() {
    const editId = document.getElementById('invEditId').value;
    
    if(editId) {
        if (!enforcePermission('edit_invoice')) return;
    } else {
        if (!enforcePermission('create_invoice')) return;
    }

    const cid = document.getElementById('invClient').value;
    if(!cid) return alert('اختر عميل');
    
    const items = [];
    document.querySelectorAll('#invItems tr').forEach(r => {
        items.push({
            n: r.querySelector('.iName').value,
            p: r.querySelector('.iPrice').value,
            q: r.querySelector('.iQty').value
        });
    });
    
    let finalInvNum = "00001";
    const allInvoices = window.invoices || [];

    if(editId) {
        const oldInv = allInvoices.find(i => i.id === editId);
        finalInvNum = oldInv && oldInv.invNum ? oldInv.invNum : "00001";
    } else {
        const max = allInvoices.reduce((m, i) => Math.max(m, parseInt(i.invNum || 0)), 0);
        finalInvNum = String(max + 1).padStart(5, '0');
    }

    const client = (window.clients || []).find(c => c.id == cid);
    const data = {
        clientId: cid, 
        clientName: client?.name,
        phone: document.getElementById('invPhone').value,
        items, 
        tax: document.getElementById('invTax').value,
        disc: document.getElementById('invDisc').value,
        total: document.getElementById('invTotal').innerText,
        date: new Date().toLocaleDateString('ar-EG'),
        invNum: finalInvNum, 
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    
    try {
        if(editId) {
            await window.db.collection('invoices').doc(editId).update(data);
        } else {
            await window.db.collection('invoices').add(data);
        }
        alert('تم حفظ الفاتورة رقم #' + finalInvNum); 
        resetInv(); 
        nav('archive');
    } catch(e) { 
        alert(e.message); 
    }
}

// --- DELETE INVOICE ---
export function delInv(id) {
    if (!enforcePermission('delete_invoice')) return;

    if(confirm('هل أنت متأكد من حذف هذه الفاتورة؟')) {
        window.db.collection('invoices').doc(id).delete();
    }
}

// --- PRINT INVOICE ---
export function printInv(id) {
    if (!enforcePermission('print_invoice')) return;

    try {
        const inv = (window.invoices || []).find(x => x.id === id);
        if (!inv) return alert("عفواً، لم يتم العثور على بيانات الفاتورة!");

        let clientAddr = '';
        if (inv.clientId) {
            const clientObj = (window.clients || []).find(c => c.id === inv.clientId);
            if (clientObj && clientObj.addr) clientAddr = clientObj.addr;
        }

        const sysConf = window.systemConfig || {};
        let logoHtml = sysConf.logo ? 
            `<img src="${sysConf.logo}" style="max-height:80px; max-width:150px; object-fit:contain;">` : 
            `<div style="font-size:50px">🛡️</div>`;
        
        let subTotal = 0;
        let rows = '';
        if (inv.items && Array.isArray(inv.items)) {
            rows = inv.items.map(i => {
                const p = parseFloat(i.p) || 0; 
                const q = parseFloat(i.q) || 0; 
                const itemTotal = p * q;
                subTotal += itemTotal;
                return `
                <tr>
                    <td style="padding:12px; border-bottom:1px solid #ddd">${escapeHtml(i.n)}</td>
                    <td style="padding:12px; border-bottom:1px solid #ddd; text-align:center">${q}</td>
                    <td style="padding:12px; border-bottom:1px solid #ddd; text-align:center">${p}</td>
                    <td style="padding:12px; border-bottom:1px solid #ddd; text-align:center">${itemTotal.toFixed(2)}</td>
                </tr>`;
            }).join('');
        }
        
        const taxPercent = parseFloat(inv.tax) || 0;
        const taxValue = subTotal * (taxPercent / 100);
        const discValue = parseFloat(inv.disc) || 0;
        let totalsHtml = '';
        
        if (taxPercent > 0 || discValue > 0) {
            totalsHtml += `<div style="display:flex; justify-content:space-between; padding:5px 0; color:#64748b"><span>المجموع الفرعي</span> <span>${subTotal.toFixed(2)}</span></div>`;
            if (taxPercent > 0) totalsHtml += `<div style="display:flex; justify-content:space-between; padding:5px 0; color:#64748b"><span>ضريبة (${taxPercent}%)</span> <span>+${taxValue.toFixed(2)}</span></div>`;
            if (discValue > 0) totalsHtml += `<div style="display:flex; justify-content:space-between; padding:5px 0; color:#ef4444"><span>خصم</span> <span>-${discValue.toFixed(2)}</span></div>`;
            totalsHtml += `<div style="border-top:1px solid #eee; margin:5px 0"></div>`;
        }
        
        totalsHtml += `<div style="display:flex; justify-content:space-between; padding:5px 0; font-weight:bold; font-size:1.1em; color:#0f172a"><span>الإجمالي</span> <span>${inv.total} ج.م</span></div>`;

        const iframe = document.createElement('iframe');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        document.body.appendChild(iframe);

        const doc = iframe.contentWindow.document;
        doc.open();
        doc.write(`
            <html dir="rtl">
            <head>
                <title>فاتورة</title>
                <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700&display=swap" rel="stylesheet">
            </head>
            <body style="font-family:'Tajawal', sans-serif; padding:20px; color:#333; margin:0;">
                <div style="border:1px solid #ddd; padding:40px; max-width:800px; margin:auto; background:white;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:40px; border-bottom:4px solid #0f172a; padding-bottom:20px">
                        <div style="display:flex; align-items:center; gap:15px;">
                            ${logoHtml}
                            <div>
                                <h1 style="margin:0; color:#0f172a; font-size:1.8em">${escapeHtml(sysConf.name)}</h1>
                                <p style="margin:5px 0; color:#64748b">${escapeHtml(sysConf.slogan)}</p>
                            </div>
                        </div>
                        <div style="text-align:left">
                            <h2 style="color:#2563eb; margin:0">فاتورة</h2>
                            <p style="margin:5px 0">رقم: #${inv.invNum || (inv.id ? inv.id.substring(0,6) : '---')}</p>
                            <p style="margin:0">التاريخ: ${inv.date}</p>
                        </div>
                    </div>
                    <div style="background:#f8fafc; padding:20px; border-radius:10px; margin-bottom:30px">
                        <div style="display:flex; justify-content:space-between; align-items:center">
                            <div>
                                <small style="color:#64748b">بيانات العميل</small>
                                <div style="font-size:1.2em; font-weight:bold; margin-top:5px">${escapeHtml(inv.clientName)}</div>
                                <div style="font-size:0.9em; color:#475569; margin-top:5px;">${escapeHtml(clientAddr)}</div>
                            </div>
                            <div style="text-align:left">
                                <small style="color:#64748b">رقم الهاتف</small>
                                <div style="font-size:1.2em; font-weight:bold; margin-top:5px; direction:ltr">${escapeHtml(inv.phone)}</div>
                            </div>
                        </div>
                    </div>
                    <table style="width:100%; border-collapse:collapse; margin-bottom:30px">
                        <tr style="background:#0f172a; color:white">
                            <th style="padding:15px; text-align:right">الصنف</th>
                            <th style="padding:15px; text-align:center">الكمية</th>
                            <th style="padding:15px; text-align:center">السعر</th>
                            <th style="padding:15px; text-align:center">الإجمالي</th>
                        </tr>
                        ${rows}
                    </table>
                    <div style="display:flex; justify-content:flex-end">
                        <div style="width:300px; background:#f8fafc; padding:15px; border-radius:8px;">
                            ${totalsHtml}
                        </div>
                    </div>
                </div>
            </body>
            </html>
        `);
        doc.close();

        setTimeout(() => {
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
            setTimeout(() => { 
                document.body.removeChild(iframe); 
            }, 5000);
        }, 500);

    } catch (err) { 
        alert("خطأ في الطباعة: " + err.message); 
    }
}