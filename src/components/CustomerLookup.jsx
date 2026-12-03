import { useEffect, useRef, useState } from 'react';
import { findCustomerOrders } from '../lib/ordersStore';

const TYPE_LABELS = { cake: 'كيك', chocolate: 'شوكولا', occasion: 'مناسبة', simple: 'طلب بسيط' };

function itemsSummary(order) {
  const items = Array.isArray(order.items) && order.items.length > 0
    ? order.items
    : (order.orderType ? [{ orderType: order.orderType }] : []);
  return items.map((i) => TYPE_LABELS[i.orderType] || i.orderType).join('، ') || '—';
}

function shortDate(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

/**
 * Shown under the customer fields of a new order. Looks up earlier orders by
 * the phone number typed; fills in the name when it is still empty and shows
 * the customer's recent orders.
 *
 * Props:
 *   phone       {string}  phone as typed
 *   name        {string}  current customer name
 *   onUseName   {fn}      (name) => void
 */
export default function CustomerLookup({ phone, name, onUseName }) {
  const [orders, setOrders] = useState(null); // null = nothing looked up
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const autoFilledFor = useRef('');
  const nameRef = useRef(name);
  nameRef.current = name;

  useEffect(() => {
    const digits = (phone || '').replace(/\D/g, '');
    if (digits.replace(/^961|^0/, '').length < 7) {
      setOrders(null);
      return undefined;
    }
    let alive = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const found = await findCustomerOrders(phone);
        if (!alive) return;
        setOrders(found);
        const knownName = found[0]?.header?.customerName?.trim();
        // Fill the name once per number, and only if staff haven't typed one.
        if (knownName && !nameRef.current?.trim() && autoFilledFor.current !== digits) {
          autoFilledFor.current = digits;
          onUseName(knownName);
        }
      } catch (e) {
        console.warn('Customer lookup failed:', e?.message);
        if (alive) setOrders(null);
      } finally {
        if (alive) setLoading(false);
      }
    }, 500);
    return () => { alive = false; clearTimeout(timer); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone]);

  if (loading) {
    return <p className="text-xs text-slate-500 font-cairo mb-2">🔎 البحث عن الزبون...</p>;
  }
  if (!orders) return null;
  if (orders.length === 0) {
    return <p className="text-xs text-slate-500 font-cairo mb-2">🆕 زبون جديد — لا توجد طلبات سابقة بهذا الرقم.</p>;
  }

  const knownName = orders[0].header?.customerName?.trim() || '';
  const count = orders.length >= 5 ? '5+ طلبات' : orders.length === 1 ? 'طلب واحد' : `${orders.length} طلبات`;

  return (
    <div className="mb-3 bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-2 font-cairo" data-testid="customer-lookup">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-extrabold text-indigo-900">
          👤 زبون سابق: {knownName || '—'} <span className="text-xs font-bold text-indigo-700">({count})</span>
        </span>
        <div className="flex gap-2">
          {knownName && knownName !== (name || '').trim() && (
            <button type="button" onClick={() => onUseName(knownName)} className="text-xs font-bold bg-indigo-600 text-white px-2.5 py-1 rounded-lg">
              استخدام الاسم
            </button>
          )}
          <button type="button" onClick={() => setOpen((v) => !v)} className="text-xs font-bold text-indigo-700 underline">
            {open ? 'إخفاء الطلبات' : 'الطلبات السابقة'}
          </button>
        </div>
      </div>
      {open && (
        <ul className="mt-2 flex flex-col gap-1 text-xs text-slate-700">
          {orders.map((o) => (
            <li key={o.id} className="flex flex-wrap gap-x-3 gap-y-0.5 border-t border-indigo-100 pt-1">
              <span className="font-bold" dir="ltr">{o.id}</span>
              <span>{shortDate(o.createdAt)}</span>
              <span>{itemsSummary(o)}</span>
              {o.footer?.price && <span className="font-bold" dir="ltr">${o.footer.price}</span>}
              {o.isCancelled && <span className="text-rose-600 font-bold">ملغاة</span>}
              {!o.isCancelled && !o.isPaid && <span className="text-amber-700 font-bold">غير مدفوعة</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
