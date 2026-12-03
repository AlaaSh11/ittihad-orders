import { useEffect, useMemo, useState } from 'react';
import { subscribeOperationalOrders, updateProductionStatus, localDateString } from '../lib/ordersStore';
import { useToday } from '../lib/useToday';
import { compareDeliveryTimes } from '../constants/timeSlots';
import { CAKE_ADDONS } from '../constants/cakeOrderFields';
import { HOSPITALITY_TYPES, WEDDING_KINDS } from '../constants/occasionCatalog';
import { describeChocolateQuantity } from '../constants/chocolateLookup';
import Modal from '../components/ui/Modal';

// ============================================================
// PackingView — screen for the packing teams.
//   packing     → every order except weddings / engagements
//   packingwed  → wedding (عرس) and engagement (خطوبة) orders
// Shows what to pack for each order by delivery date; "تم التغليف"
// moves the order to "جاهزة للتسليم".
// ============================================================

const TYPE_LABELS = { cake: '🎂 كيك', chocolate: '🍫 شوكولا', occasion: '🎁 مناسبة', simple: '🛒 طلب بسيط' };

/** All items of an order (new multi-item orders and old single-item ones). */
function orderItems(order) {
  if (Array.isArray(order.items) && order.items.length > 0) return order.items;
  return order.orderType && order.body ? [{ orderType: order.orderType, body: order.body }] : [];
}

/** Wedding / engagement order: any occasion item marked عرس or خطوبة. */
function isWeddingOrder(order) {
  return orderItems(order).some((it) => it.orderType === 'occasion' && WEDDING_KINDS.includes(it.body?.occasionKind));
}

/** Label/value pairs a packer needs for one item; empty values are left out. */
function packingRows(item) {
  const b = item.body || {};
  const rows = [];
  const add = (label, value) => {
    const v = Array.isArray(value) ? value.join('، ') : value;
    if (v !== undefined && v !== null && String(v).trim() !== '') rows.push([label, String(v)]);
  };
  if (item.orderType === 'cake') {
    add('القالب', [b.cakeShape, b.cakeType].filter(Boolean).join(' · '));
    add('القياس', [b.cakeSize, b.serves ? `${b.serves} شخص` : ''].filter(Boolean).join(' · '));
    add('الكتابة', b.inscription);
    const addons = (b.addons || []).map((id) => CAKE_ADDONS.find((a) => a.id === id)?.label).filter(Boolean);
    add('إضافات', addons);
    add('ملاحظات', b.notes);
  } else if (item.orderType === 'chocolate') {
    add('الشوكولا', [b.chocolateType, b.fillingType].filter(Boolean).join(' · '));
    add('الكمية', describeChocolateQuantity(b.fillingType, b.chocolateType, b.quantity));
    add('لون ورق اللف', b.wrappingMethod);
    add('المواصفات', b.specifications);
    add('ملاحظات', b.notes);
  } else if (item.orderType === 'occasion') {
    add('المناسبة', b.occasionKind);
    const unit = HOSPITALITY_TYPES.find((t) => t.label === b.hospitalityType)?.unit || '';
    add('الضيافة', [b.hospitalityType, b.quantity ? `${b.quantity} ${unit}`.trim() : ''].filter(Boolean).join(' · '));
    add('طريقة اللف', b.wrappingMethod);
    add('لون التغليف', b.wrappingColor);
    add('لون الوردة', b.flowerColor);
    add('عدد السلال', b.basketCount);
    add('عدد المحارم', b.tissueCount);
    add('عدد الوايبس', b.napkinHolderCount);
    add('الشوكولا', [b.chocolateType, b.chocolateFilling].filter(Boolean).join(' · '));
    add('كمية الشوكولا', describeChocolateQuantity(b.chocolateFilling, b.chocolateType, b.chocolateQuantity));
    add('مصدر الشوكولا', b.chocolateSource);
    add('عدد الصواني', b.trayCount);
    add('لون ورق اللف', b.wrappingPaperColor);
    add('المواصفات', b.specifications);
    add('ملاحظات', b.notes);
  } else if (item.orderType === 'simple') {
    const list = Array.isArray(b.items) && b.items.length > 0 ? b.items : [b];
    list.forEach((si) => {
      const qty = [si.pieces ? `${si.pieces} حبة` : '', si.weight ? `${si.weight} كيلو` : ''].filter(Boolean).join(' · ');
      add(si.itemName || 'صنف', qty || '—');
      if (si.notes) add('ملاحظات', si.notes);
    });
  }
  return rows;
}

function dayLabel(dateStr, today, tomorrow) {
  if (!dateStr) return 'بدون تاريخ';
  if (dateStr < today) return `⚠️ متأخرة (${dateStr})`;
  if (dateStr === today) return `🔴 اليوم (${dateStr})`;
  if (dateStr === tomorrow) return `🟡 غداً (${dateStr})`;
  return dateStr;
}

export default function PackingView({ currentUser, onLogout }) {
  const weddingTeam = currentUser?.username === 'packingwed';
  const staffName = currentUser?.arabicName || currentUser?.username || 'التغليف';
  const today = useToday();
  const tomorrow = localDateString(1);

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('todo'); // 'todo' | 'done'
  const [dayFilter, setDayFilter] = useState('all'); // 'all' | 'today' | 'tomorrow'
  const [updatingId, setUpdatingId] = useState(null);
  const [subscription, setSubscription] = useState(0);

  // Live list (same source as the factory screen; no timed re-reads).
  useEffect(() => subscribeOperationalOrders(
    { recentCount: 150 },
    (data) => { setOrders(data); setLoading(false); setError(''); },
    () => { setLoading(false); setError('تعذر تحديث القائمة. تحقق من الإنترنت.'); },
  ), [subscription, today]);

  const mine = useMemo(() => orders.filter((o) =>
    !o.isCancelled
    && o.productionStatus !== 'delivered'
    && isWeddingOrder(o) === weddingTeam), [orders, weddingTeam]);

  const visible = useMemo(() => {
    let list = mine.filter((o) => (tab === 'done'
      ? o.productionStatus === 'ready'
      : o.productionStatus !== 'ready'));
    if (dayFilter === 'today') {
      list = list.filter((o) => (o.header?.deliveryDate || '') <= today);
    } else if (dayFilter === 'tomorrow') {
      list = list.filter((o) => o.header?.deliveryDate === tomorrow);
    }
    return [...list].sort((a, b) => {
      const da = a.header?.deliveryDate || '9999';
      const db = b.header?.deliveryDate || '9999';
      return da !== db ? da.localeCompare(db) : compareDeliveryTimes(a.header?.deliveryTime, b.header?.deliveryTime);
    });
  }, [mine, tab, dayFilter, today, tomorrow]);

  const todoCount = mine.filter((o) => o.productionStatus !== 'ready').length;
  const doneCount = mine.length - todoCount;

  const setStatus = async (order, status) => {
    setUpdatingId(order.id);
    try {
      await updateProductionStatus(order.id, status, staffName, order);
    } catch {
      setError('فشل تحديث حالة الطلبية. تحقق من الإنترنت وحاول مجدداً.');
    } finally {
      setUpdatingId(null);
    }
  };

  // Group by delivery day for headings.
  const groups = [];
  for (const o of visible) {
    const key = o.header?.deliveryDate || '';
    if (!groups.length || groups[groups.length - 1].key !== key) groups.push({ key, orders: [] });
    groups[groups.length - 1].orders.push(o);
  }

  return (
    <div className="min-h-screen bg-slate-100 font-cairo" dir="rtl">
      <header className="bg-[#1b2740] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 sticky top-0 z-10 shadow">
        <div>
          <h1 className="text-base sm:text-lg font-black">
            📦 {weddingTeam ? 'تغليف طلبيات الأعراس والخطوبة' : 'قسم التغليف'}
          </h1>
          <p className="text-[11px] text-white/70">{staffName}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { setLoading(true); setSubscription((n) => n + 1); }} className="bg-white/15 hover:bg-white/25 text-sm font-bold px-3 py-1.5 rounded-lg" aria-label="تحديث">🔄</button>
          <button onClick={onLogout} className="bg-rose-600 hover:bg-rose-700 text-sm font-bold px-3 py-1.5 rounded-lg">خروج</button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTab('todo')}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold border ${tab === 'todo' ? 'bg-amber-500 text-white border-amber-500' : 'bg-white text-slate-700 border-slate-200'}`}
          >
            📦 للتغليف ({todoCount})
          </button>
          <button
            onClick={() => setTab('done')}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold border ${tab === 'done' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200'}`}
          >
            ✅ تم التغليف ({doneCount})
          </button>
          <div className="flex gap-1 mr-auto">
            {[['all', 'كل المواعيد'], ['today', 'اليوم والمتأخرة'], ['tomorrow', 'غداً']].map(([k, label]) => (
              <button
                key={k}
                onClick={() => setDayFilter(k)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border ${dayFilter === k ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading && <p className="text-sm font-bold text-slate-600">⏳ جارِ التحميل...</p>}
        {!loading && visible.length === 0 && (
          <p className="text-sm font-bold text-slate-500 bg-white rounded-xl p-6 text-center border border-slate-200">
            {tab === 'todo' ? '🙌 لا توجد طلبيات للتغليف حالياً.' : 'لا توجد طلبيات مغلّفة بانتظار التسليم.'}
          </p>
        )}

        {groups.map((g) => (
          <section key={g.key} className="flex flex-col gap-3">
            <h2 className="text-sm font-extrabold text-slate-800">{dayLabel(g.key, today, tomorrow)}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {g.orders.map((order) => (
                <article key={order.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-base font-black text-slate-900">{order.header?.customerName || 'زبون'}</div>
                      <div className="text-xs text-slate-500 font-bold" dir="ltr">{order.id}</div>
                    </div>
                    <div className="text-left text-xs font-bold text-slate-600">
                      <div>⏰ {order.header?.deliveryTime || '—'}</div>
                      <div>🚚 {order.header?.deliveryMethod || '—'}</div>
                    </div>
                  </div>

                  {orderItems(order).map((item, idx) => (
                    <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div className="text-xs font-extrabold text-indigo-800 mb-1.5">{TYPE_LABELS[item.orderType] || item.orderType}</div>
                      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                        {packingRows(item).map(([label, value], i) => (
                          <div key={i} className="contents">
                            <dt className="text-slate-500 font-bold text-xs pt-0.5">{label}</dt>
                            <dd className={`font-extrabold ${label === 'ملاحظات' ? 'text-amber-800 whitespace-pre-line' : 'text-slate-900'}`}>{value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))}

                  {order.productionStatus === 'ready' ? (
                    <button
                      onClick={() => setStatus(order, 'in_progress')}
                      disabled={updatingId === order.id}
                      className="border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-bold py-2 rounded-xl disabled:opacity-50"
                    >
                      ↩️ إرجاع للتغليف
                    </button>
                  ) : (
                    <button
                      onClick={() => setStatus(order, 'ready')}
                      disabled={updatingId === order.id}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold py-2.5 rounded-xl shadow disabled:opacity-50"
                    >
                      {updatingId === order.id ? '⏳ ...' : '✅ تم التغليف'}
                    </button>
                  )}
                </article>
              ))}
            </div>
          </section>
        ))}
      </main>

      <Modal
        isOpen={!!error}
        type="alert"
        title="تنبيه"
        message={error}
        confirmText="حسناً"
        onConfirm={() => setError('')}
        onCancel={() => setError('')}
      />
    </div>
  );
}
