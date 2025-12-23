// js/permissions.js

export const availablePermissions = {
    'view_dashboard': 'مشاهدة لوحة القيادة والإحصائيات',
    'view_employees': 'مشاهدة قائمة الموظفين',
    'use_chat': 'استخدام المحادثة (Chat)',
    'view_clients': 'دخول صفحة العملاء',
    'add_client': 'إضافة عميل جديد',
    'edit_client': 'تعديل بيانات العميل',
    'delete_client': 'حذف عميل',
    'export_data': 'تصدير التقارير (Excel)',
    'view_requests': 'مشاهدة سجل الصيانات',
    'create_request': 'تسجيل طلب صيانة جديد',
    'change_req_status': 'تغيير حالة الطلب (إصلاح/إلغاء...)',
    'delete_request': 'حذف طلب صيانة',
    'view_invoices': 'مشاهدة أرشيف الفواتير',
    'create_invoice': 'إنشاء فاتورة جديدة',
    'edit_invoice': 'تعديل فاتورة سابقة',
    'delete_invoice': 'حذف فاتورة',
    'print_invoice': 'طباعة الفواتير'
};

export function hasPermission(key) {
    if (!window.currentUser) return false;
    if (window.currentUserRole === 'admin') return true; 
    return window.currentUserPermissions[key] !== false;
}

export function enforcePermission(key) {
    if (hasPermission(key)) return true;
    alert('⛔ عذراً، ليس لديك صلاحية للقيام بهذا الإجراء: \n(' + (availablePermissions[key] || key) + ')');
    return false;
}