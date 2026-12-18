import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit,
  startAfter,
  runTransaction,
  writeBatch,
  serverTimestamp,
  collectionGroup,
  onSnapshot,
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { uploadPhotoDataUrl } from './storageHelper';
import { getCurrentUser } from './auth';

const ORDERS_KEY = 'ittihad_orders_backup';
const QUEUE_KEY = 'ittihad_offline_queue';
const COUNTER_KEY = 'ittihad_order_counter';
const STARTING_SERIAL = 1217;
const ORDERS_COLLECTION = 'orders';
const COUNTER_DOC = doc(db, 'metadata', 'orderCounter');

// ── Local failover & queue helpers ────────────────────────────────

function readLocalOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

// Photos saved inline (data: URLs) would fill the browser's ~5 MB storage
// after a few dozen orders, silently stopping the backup and the offline
// queue. The backup keeps everything except those inline photos (the queue
// keeps them, so nothing is lost before it syncs).
function withoutInlinePhotos(order) {
  const strip = (body) => (body?.referencePhoto?.startsWith?.('data:')
    ? { ...body, referencePhoto: null }
    : body);
  return {
    ...order,
    body: order.body ? strip(order.body) : order.body,
    items: Array.isArray(order.items) ? order.items.map((it) => ({ ...it, body: strip(it.body) })) : order.items,
  };
}

function writeLocalOrders(orders) {
  try {
    const trimmed = orders.slice(-150).map(withoutInlinePhotos);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(trimmed));
  } catch (e) {
    console.warn('LocalStorage quota limit reached for backup:', e);
  }
}

/** True when this device has changes waiting to be sent. */
export function hasPendingOfflineWork() {
  return readOfflineQueue().length > 0;
}

function readOfflineQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** @returns {boolean} false if the queue could not be stored (device storage full). */
function writeOfflineQueue(queue) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    return true;
  } catch (e) {
    console.warn('LocalStorage error writing offline queue:', e);
    return false;
  }
}

/** Queue a change for later; throws if it cannot be kept, so the UI reports a failed save. */
function enqueue(item) {
  const queue = readOfflineQueue();
  queue.push(item);
  if (!writeOfflineQueue(queue)) {
    throw new Error('لا يمكن حفظ الطلبية على هذا الجهاز بدون إنترنت (ذاكرة الجهاز ممتلئة).');
  }
}

const queueKey = (item) => `${item.type}|${item.timestamp}|${item.id || item.order?.id}`;

export function normalizeArabic(text) {
  if (!text) return '';
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[\u064B-\u065F\u0670]/g, '') // Remove tashkeel / vowels
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

function buildSearchFields(order) {
  const name = normalizeArabic(order.header?.customerName || '');
  const phone = (order.header?.customerPhone || '').replace(/\D/g, '');
  const serialId = (order.id || '').toLowerCase().trim();
  return {
    searchName: name,
    searchPhone: phone,
    searchId: serialId,
  };
}

// ── Change history & payments ─────────────────────────────────
//
// Every order write goes through a batch that also adds a history entry
// (orders/{id}/history/{changeId}) and, when money changes hands, a
// /payments document. firestore.rules rejects order writes that skip it.

// Fields that change on every write and are not worth showing in history.
const HISTORY_SKIP = new Set(['updatedAt', 'syncedAt', 'savedAt', 'searchName', 'searchPhone', 'searchId', 'lastChangeId']);

function shortValue(v) {
  if (v === undefined || v === null || v === '') return '';
  const str = typeof v === 'string' ? v : JSON.stringify(v);
  return str.length > 200 ? str.slice(0, 197) + '...' : str;
}

/**
 * Human-readable list of what a patch changes compared to `before`:
 * [{ f: 'footer.price', from: '50', to: '35' }, ...]. Header/footer are
 * compared field by field; items are summarised.
 */
export function describeChanges(before, patch) {
  const out = [];
  const old = before || {};
  for (const [key, value] of Object.entries(patch)) {
    if (HISTORY_SKIP.has(key)) continue;
    const prev = old[key];
    if (key === 'items') {
      const a = Array.isArray(prev) ? prev : [];
      const b = Array.isArray(value) ? value : [];
      if (JSON.stringify(a) !== JSON.stringify(b)) {
        out.push({ f: 'items', from: `${a.length}`, to: `${b.length}` });
      }
    } else if (value && typeof value === 'object' && !Array.isArray(value) && (key === 'header' || key === 'footer')) {
      const p = prev && typeof prev === 'object' ? prev : {};
      for (const k of new Set([...Object.keys(p), ...Object.keys(value)])) {
        if (shortValue(p[k]) !== shortValue(value[k])) {
          out.push({ f: `${key}.${k}`, from: shortValue(p[k]), to: shortValue(value[k]) });
        }
      }
    } else if (shortValue(prev) !== shortValue(value)) {
      out.push({ f: key, from: shortValue(prev), to: shortValue(value) });
    }
  }
  return out;
}

/** The signed-in user, as recorded in history and payments. */
function actor() {
  const u = getCurrentUser();
  return {
    uid: auth.currentUser?.uid || '',
    by: u?.arabicName || u?.username || '',
    role: u?.role || '',
  };
}

function historyDoc(action, fields, changes, meta) {
  const a = actor();
  return {
    action,
    fields,
    changes: changes || [],
    uid: a.uid,
    by: a.by,
    role: a.role,
    at: serverTimestamp(),
    clientAt: meta.clientAt,
    day: localDateString(0, new Date(meta.clientAt)),
  };
}

function paymentDoc(orderId, changeId, payment, meta) {
  const a = actor();
  return {
    orderId,
    changeId,
    kind: payment.kind,
    usd: Number(payment.usd) || 0,
    lbp: Number(payment.lbp) || 0,
    uid: a.uid,
    by: a.by,
    at: serverTimestamp(),
    clientAt: meta.clientAt,
    day: localDateString(0, new Date(meta.clientAt)),
    customerName: payment.customerName || '',
  };
}

// On a weak connection Firestore can take minutes to confirm a write. The
// write is already stored on the device (persistent cache) and is sent
// automatically when the connection recovers, so after this long the save
// is reported as done-but-pending instead of leaving the screen spinning.
const WRITE_CONFIRM_TIMEOUT_MS = 12000;

/** Resolves 'done' when the write is confirmed, or 'pending' after the timeout. Rejects if it fails first. */
function settleWithin(write, ms = WRITE_CONFIRM_TIMEOUT_MS) {
  let timer;
  const timeout = new Promise((resolve) => { timer = setTimeout(() => resolve('pending'), ms); });
  write.catch((e) => console.error('Delayed write was rejected:', e?.message));
  return Promise.race([write.then(() => 'done'), timeout]).finally(() => clearTimeout(timer));
}

/** Write an order update together with its history entry (and payment). */
async function commitUpdate(id, patch, meta) {
  const batch = writeBatch(db);
  const orderRef = doc(db, ORDERS_COLLECTION, id);
  const histRef = doc(collection(orderRef, 'history'));
  batch.update(orderRef, { ...patch, lastChangeId: histRef.id });
  batch.set(histRef, historyDoc(meta.action || 'update', Object.keys(patch), meta.changes, meta));
  for (const payment of meta.payments || []) {
    batch.set(doc(collection(db, 'payments')), paymentDoc(id, histRef.id, payment, meta));
  }
  await batch.commit();
}

/** Write a new order together with its 'create' history entry. */
async function commitCreate(order, meta) {
  const batch = writeBatch(db);
  const orderRef = doc(db, ORDERS_COLLECTION, order.id);
  const histRef = doc(collection(orderRef, 'history'));
  batch.set(orderRef, { ...order, lastChangeId: histRef.id });
  batch.set(histRef, historyDoc('create', [], [], meta));
  await batch.commit();
}

// ── Offline Queue Sync Engine ─────────────────────────────────────

// Only one sync at a time: app start and the browser's "online" event can
// fire together, and two parallel runs would send the same offline order
// twice (as two orders with different numbers).
let syncInFlight = null;

export function syncOfflineQueue() {
  if (!syncInFlight) {
    syncInFlight = runOfflineSync().finally(() => { syncInFlight = null; });
  }
  return syncInFlight;
}

async function runOfflineSync() {
  const queue = readOfflineQueue();
  if (!queue || queue.length === 0) return;

  console.log(`[Offline Sync] Processing ${queue.length} pending offline operation(s)...`);
  const remainingQueue = [];
  // Keys taken before processing: a synced order's temporary number is replaced below.
  const processed = new Set(queue.map(queueKey));

  for (const item of queue) {
    try {
      if (item.type === 'CREATE' && item.created) {
        // Order already saved on an earlier attempt; only its payments are left.
        await syncPendingPayments(item);
      } else if (item.type === 'CREATE') {
        let order = { ...item.order };

        // 1. Upload photo if still Base64
        if (order.body?.referencePhoto && order.body.referencePhoto.startsWith('data:image')) {
          const storageUrl = await uploadPhotoDataUrl(order.body.referencePhoto);
          if (storageUrl) {
            order.body.referencePhoto = storageUrl;
          }
        }
        if (Array.isArray(order.items)) {
          for (const it of order.items) {
            if (it.body?.referencePhoto && it.body.referencePhoto.startsWith('data:image')) {
              const storageUrl = await uploadPhotoDataUrl(it.body.referencePhoto);
              if (storageUrl) {
                it.body.referencePhoto = storageUrl;
              }
            }
          }
        }

        // 2. Resolve temporary ID if order was placed offline with TEMP-OFFLINE-
        let oldId = order.id;
        if (order.id && order.id.startsWith('TEMP-OFFLINE-')) {
          const officialId = await getNextOrderId(); // Fetch atomic cloud serial
          order.id = officialId;
        }

        // 3. Attach search fields
        const searchFields = buildSearchFields(order);
        const orderToStore = { ...order, ...searchFields, syncedAt: new Date().toISOString() };
        if (oldId !== order.id) orderToStore.offlineTempId = oldId;

        // 4. Save to Firestore (with its history entry), then any payments
        //    taken while it was still offline.
        const meta = { clientAt: item.clientAt || order.createdAt || new Date().toISOString() };
        await commitCreate(orderToStore, meta);
        // From here on a retry must not create the order again (it would get a new number).
        item.order = orderToStore;
        item.created = true;

        // 5. Update local storage: swap old TEMP-OFFLINE ID with new official ID
        const localOrders = readLocalOrders();
        const idx = localOrders.findIndex(o => o.id === oldId || o.id === orderToStore.id);
        if (idx !== -1) {
          localOrders[idx] = orderToStore;
        } else {
          localOrders.push(orderToStore);
        }
        writeLocalOrders(localOrders);

        await syncPendingPayments(item);
        console.log(`[Offline Sync] Successfully synced order ${orderToStore.id} (was ${oldId})`);
      } else if (item.type === 'UPDATE') {
        await commitUpdate(item.id, { ...item.patch, syncedAt: new Date().toISOString() }, {
          action: item.action || 'update',
          changes: item.changes || [],
          payments: item.payments || [],
          clientAt: item.clientAt || new Date(item.timestamp || Date.now()).toISOString(),
        });
      }
    } catch (err) {
      console.warn(`[Offline Sync] Failed to sync operation for order ${item.id || item.order?.id}:`, err?.message);
      remainingQueue.push(item); // Keep in queue for next retry
    }
  }

  // Keep anything queued while this sync was running.
  const addedMeanwhile = readOfflineQueue().filter((i) => !processed.has(queueKey(i)));
  writeOfflineQueue([...remainingQueue, ...addedMeanwhile]);
}

/** Payments taken on an order while it was still offline; removed one by one as they sync. */
async function syncPendingPayments(item) {
  while (item.pendingPayments?.length) {
    const p = item.pendingPayments[0];
    await commitUpdate(item.order.id, {}, { action: p.action, clientAt: p.clientAt, payments: [p.payment] });
    item.pendingPayments.shift();
  }
}

// ── Public API ────────────────────────────────────────────────────

export function peekCurrentOrderId() {
  const current = parseInt(localStorage.getItem(COUNTER_KEY) ?? STARTING_SERIAL, 10);
  return `CAKE-${current + 1}`;
}

export async function syncCounterFromCloud() {
  try {
    const snap = await getDoc(COUNTER_DOC);
    if (snap.exists()) {
      const cloudSerial = snap.data().serial ?? STARTING_SERIAL;
      localStorage.setItem(COUNTER_KEY, cloudSerial);
    } else {
      const currentLocal = parseInt(localStorage.getItem(COUNTER_KEY) ?? STARTING_SERIAL, 10);
      await setDoc(COUNTER_DOC, { serial: currentLocal });
    }
  } catch (e) {
    console.warn('Offline or unable to fetch cloud counter:', e?.message);
  }
}

// Several devices saving at the same moment race for the same next number.
// The rules accept only "current + 1", so the loser's write is rejected
// (permission-denied / aborted) — that is a lost race, not a lost
// connection: read the counter again and retry with the new next number.
const COUNTER_RETRIES = 6;
const isCounterRace = (err) => ['permission-denied', 'aborted', 'failed-precondition', 'already-exists']
  .includes(err?.code);

export async function getNextOrderId() {
  for (let attempt = 0; attempt < COUNTER_RETRIES; attempt++) {
    try {
      if (!navigator.onLine) throw Object.assign(new Error('Client is offline'), { code: 'unavailable' });
      const nextSerial = await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(COUNTER_DOC);
        let newSerial = STARTING_SERIAL + 1;
        if (snap.exists()) {
          newSerial = (snap.data().serial ?? STARTING_SERIAL) + 1;
        }
        transaction.set(COUNTER_DOC, { serial: newSerial });
        return newSerial;
      });
      localStorage.setItem(COUNTER_KEY, nextSerial);
      return `CAKE-${nextSerial}`;
    } catch (cloudErr) {
      if (isCounterRace(cloudErr) && attempt < COUNTER_RETRIES - 1) {
        // Short random pause so the racing devices don't collide again.
        await new Promise((r) => setTimeout(r, 80 + Math.random() * 220 * (attempt + 1)));
        continue;
      }
      console.warn('Cloud counter unavailable (offline mode). Generating temporary offline ID:', cloudErr?.message);
      break;
    }
  }
  const rand = Math.random().toString(36).substring(2, 7);
  return `TEMP-OFFLINE-${Date.now()}-${rand}`;
}

export async function createOrder(order) {
  const searchFields = buildSearchFields(order);
  const saved = { 
    ...order, 
    ...searchFields, 
    savedAt: new Date().toISOString() 
  };

  // 1. Mirror to local storage
  const localOrders = readLocalOrders();
  localOrders.push(saved);
  writeLocalOrders(localOrders);

  // 2. Write to Firestore if online, or add to offline queue
  try {
    if (!navigator.onLine) throw new Error('Client is offline');
    if (saved.id.startsWith('TEMP-OFFLINE-')) throw new Error('No official order number yet');
    if (await settleWithin(commitCreate(saved, { clientAt: saved.savedAt })) === 'pending') {
      return { ...saved, pendingSync: true };
    }
  } catch (error) {
    console.warn('Enqueued order for offline sync:', saved.id, error?.message);
    enqueue({ type: 'CREATE', order: saved, timestamp: Date.now(), clientAt: saved.savedAt });
    // Queued while the internet works (e.g. a brief server hiccup): send it
    // shortly instead of waiting for a reload or an "online" event.
    if (navigator.onLine) setTimeout(() => { syncOfflineQueue(); }, 5000);
    return { ...saved, pendingSync: true };
  }

  return saved;
}

export async function getOrdersByVisit(customerVisitId) {
  try {
    const q = query(collection(db, ORDERS_COLLECTION), where('customerVisitId', '==', customerVisitId));
    const snap = await getDocs(q);
    return snap.docs.map(d => normalizeOrder(d.data()));
  } catch {
    return readLocalOrders().filter((o) => o.customerVisitId === customerVisitId).map(normalizeOrder);
  }
}

/**
 * Update an order and record the change in its history.
 * @param {string} id
 * @param {Object} patch      top-level fields to set
 * @param {Object} [options]
 * @param {Object} [options.before]   the order as currently shown (for the change description)
 * @param {string} [options.action]   e.g. 'edit', 'payment', 'cancel'
 * @param {Object} [options.payment]  { kind: 'deposit'|'final'|'void', usd, lbp, customerName }
 */
export async function updateOrder(id, patch, { before, action = 'update', payment } = {}) {
  const updatedAt = new Date().toISOString();

  // Keep the search index in sync when the customer details change.
  if (patch.header) {
    const { searchName, searchPhone } = buildSearchFields({ header: patch.header });
    patch = { ...patch, searchName, searchPhone };
  }

  // Order saved offline with a temporary ID.
  if (id.startsWith('TEMP-OFFLINE-')) {
    const queue = readOfflineQueue();
    const pending = queue.find((q) => q.type === 'CREATE' && !q.created && q.order?.id === id);
    if (pending) {
      // Not synced yet: amend the queued creation instead of queueing an update
      // for a document that does not exist. Payments are written after it syncs.
      pending.order = { ...pending.order, ...patch, updatedAt };
      if (payment) {
        pending.pendingPayments = [...(pending.pendingPayments || []), { action, payment, clientAt: updatedAt }];
      }
      if (!writeOfflineQueue(queue)) {
        throw new Error('لا يمكن حفظ التعديل على هذا الجهاز بدون إنترنت (ذاكرة الجهاز ممتلئة).');
      }
      const localOrders = readLocalOrders();
      const i = localOrders.findIndex((o) => o.id === id);
      if (i !== -1) {
        localOrders[i] = pending.order;
        writeLocalOrders(localOrders);
      }
      return normalizeOrder(pending.order);
    }
    // Already synced: switch to the official ID it received.
    const synced = readLocalOrders().find((o) => o.offlineTempId === id);
    if (synced) id = synced.id;
  }

  // Update local
  const localOrders = readLocalOrders();
  const idx = localOrders.findIndex((o) => o.id === id);
  const changes = describeChanges(before || localOrders[idx], patch);
  const payments = payment ? [payment] : [];
  if (idx !== -1) {
    localOrders[idx] = { ...localOrders[idx], ...patch, updatedAt };
    writeLocalOrders(localOrders);
  }

  // Update Firestore / queue
  try {
    if (!navigator.onLine) throw new Error('Offline');
    const orderRef = doc(db, ORDERS_COLLECTION, id);
    const write = commitUpdate(id, { ...patch, updatedAt }, { action, changes, payments, clientAt: updatedAt });
    if (await settleWithin(write) === 'pending') {
      return normalizeOrder({ ...(before || localOrders[idx] || {}), ...patch, updatedAt, pendingSync: true });
    }
    const updatedSnap = await getDoc(orderRef);
    return updatedSnap.exists() ? normalizeOrder(updatedSnap.data()) : null;
  } catch (e) {
    console.warn('Update queued offline:', id, e?.message);
    enqueue({ type: 'UPDATE', id, patch: { ...patch, updatedAt }, action, changes, payments, clientAt: updatedAt, timestamp: Date.now() });
    return idx !== -1 ? normalizeOrder(localOrders[idx]) : null;
  }
}

/**
 * Cashier collected the deposit: records the amount(s) actually received.
 * @param {Object} order
 * @param {{ usd: number, lbp: number }} amounts
 * @param {string} collectedBy
 */
export async function collectDeposit(order, amounts, collectedBy) {
  const at = new Date().toISOString();
  const by = collectedBy || 'الكاشير';
  return updateOrder(order.id, {
    depositCollected: true,
    depositCollectedAt: at,
    depositCollectedBy: by,
    depositPayment: { usd: Number(amounts.usd) || 0, lbp: Number(amounts.lbp) || 0, at, by },
  }, {
    before: order,
    action: 'deposit',
    payment: { kind: 'deposit', ...amounts, customerName: order.header?.customerName },
  });
}

/** Undo a deposit collection; reverses the recorded amount in /payments. */
export async function undoDeposit(order) {
  const prev = order.depositPayment;
  return updateOrder(order.id, {
    depositCollected: false,
    depositCollectedAt: null,
    depositCollectedBy: null,
    depositPayment: null,
  }, {
    before: order,
    action: 'undo_deposit',
    payment: prev && (prev.usd || prev.lbp)
      ? { kind: 'void', usd: -(prev.usd || 0), lbp: -(prev.lbp || 0), customerName: order.header?.customerName }
      : undefined,
  });
}

/**
 * Cashier collected the final payment: records the amount(s) received
 * and marks the order fully paid.
 */
export async function markPaid(order, amounts, paidBy) {
  const at = new Date().toISOString();
  const by = paidBy || 'الكاشير';
  return updateOrder(order.id, {
    isPaid: true,
    paidAt: at,
    paidBy: by,
    depositCollected: true,
    depositCollectedBy: order.depositCollectedBy || by,
    finalPayment: { usd: Number(amounts.usd) || 0, lbp: Number(amounts.lbp) || 0, at, by },
  }, {
    before: order,
    action: 'payment',
    payment: { kind: 'final', ...amounts, customerName: order.header?.customerName },
  });
}

/** Undo "fully paid"; reverses the recorded final payment in /payments. */
export async function undoPaid(order) {
  const prev = order.finalPayment;
  const patch = {
    isPaid: false,
    paidAt: null,
    paidBy: null,
    finalPayment: null,
  };
  // Paid in one go (no separate deposit was collected): "paid" also marked the
  // deposit as collected, so undoing must reopen the deposit too — otherwise
  // the order would show a deposit that was never received.
  // (Only for payments recorded by this system: older orders have no finalPayment.)
  if (prev && order.footer?.depositPaid && !order.depositPayment) {
    Object.assign(patch, { depositCollected: false, depositCollectedAt: null, depositCollectedBy: null });
  }
  return updateOrder(order.id, patch, {
    before: order,
    action: 'undo_payment',
    payment: prev && (prev.usd || prev.lbp)
      ? { kind: 'void', usd: -(prev.usd || 0), lbp: -(prev.lbp || 0), customerName: order.header?.customerName }
      : undefined,
  });
}

function normalizeOrder(data) {
  if (!data) return data;
  const remainingVal = parseFloat(data.footer?.remaining) || 0;
  const isOldLegacy = data.isPaid === undefined && (remainingVal === 0 || !data.createdAt || (Date.now() - new Date(data.createdAt).getTime() > 14 * 24 * 60 * 60 * 1000));
  return {
    ...data,
    isPaid: data.isPaid !== undefined ? data.isPaid : isOldLegacy ? true : false,
    depositCollected: data.depositCollected !== undefined ? data.depositCollected : false,
    productionStatus: data.productionStatus || 'received',
    isCancelled: data.isCancelled || false,
  };
}

export async function updateProductionStatus(id, newStatus, updatedBy, before) {
  return updateOrder(id, {
    productionStatus: newStatus,
    productionStatusUpdatedAt: new Date().toISOString(),
    productionStatusUpdatedBy: updatedBy || 'المصنع',
  }, { before, action: 'production' });
}

export async function cancelOrder(id, reason, cancelledBy, before) {
  return updateOrder(id, {
    isCancelled: true,
    cancelledReason: reason || 'إلغاء من قبل الزبون / الإدارة',
    cancelledAt: new Date().toISOString(),
    cancelledBy: cancelledBy || 'الموظف',
  }, { before, action: 'cancel' });
}

export async function uncancelOrder(id, before) {
  return updateOrder(id, {
    isCancelled: false,
    cancelledReason: null,
    cancelledAt: null,
    cancelledBy: null,
  }, { before, action: 'uncancel' });
}

export async function listOrders(maxCount = 150) {
  try {
    const q = query(
      collection(db, ORDERS_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => normalizeOrder(d.data()));
  } catch {
    return [...readLocalOrders()].reverse().slice(0, maxCount).map(normalizeOrder);
  }
}

/** YYYY-MM-DD in the device's local time zone (the shop's). */
export { localDateString };

function localDateString(offsetDays = 0, from = new Date()) {
  const d = new Date(isNaN(from.getTime()) ? Date.now() : from.getTime());
  d.setDate(d.getDate() + offsetDays);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/**
 * Orders that still need attention regardless of when they were created:
 * every order due from `daysBack` days ago onwards (e.g. weddings booked
 * months ahead) and, optionally, every unpaid order. The "latest N" lists
 * alone miss these once enough newer orders have been entered.
 * @param {{ includeUnpaid?: boolean, daysBack?: number }} options
 * @returns {Promise<Object[]>}
 */
export async function listOpenOrders({ includeUnpaid = false, includeUpcoming = true, daysBack = 3 } = {}) {
  const queries = [];
  if (includeUpcoming) {
    queries.push(query(collection(db, ORDERS_COLLECTION), where('header.deliveryDate', '>=', localDateString(-daysBack))));
  }
  if (includeUnpaid) {
    // Not cancelled: cancelled orders that were never paid would pile up forever.
    queries.push(query(collection(db, ORDERS_COLLECTION), where('isPaid', '==', false), where('isCancelled', '==', false)));
  }
  const results = await Promise.allSettled(queries.map((q) => getDocs(q)));
  const lists = results.map((r) => {
    if (r.status === 'fulfilled') return r.value.docs.map((d) => normalizeOrder(d.data()));
    console.warn('Open-orders query failed:', r.reason?.message);
    return [];
  });
  return mergeOrders(...lists);
}

/**
 * Live view of the orders the factory / oversight screens need: the newest
 * `recentCount` orders plus every order due from `daysBack` days ago onwards.
 * Firestore sends the full lists once, then only the orders that change,
 * which keeps reads far below the free plan's daily quota (a 45-second
 * re-read of 300 orders costs ~360k reads/day per open screen).
 * @returns {() => void} unsubscribe
 */
export function subscribeOperationalOrders({ recentCount = 300, daysBack = 3 } = {}, onData, onError) {
  let recent = null;
  let upcoming = null;
  const emit = () => {
    if (recent && upcoming) onData(mergeOrders(recent, upcoming));
  };
  const toOrders = (snap) => snap.docs.map((d) => normalizeOrder(d.data()));

  const stopRecent = onSnapshot(
    query(collection(db, ORDERS_COLLECTION), orderBy('createdAt', 'desc'), limit(recentCount)),
    (snap) => { recent = toOrders(snap); emit(); },
    (err) => onError?.(err),
  );
  const stopUpcoming = onSnapshot(
    query(collection(db, ORDERS_COLLECTION), where('header.deliveryDate', '>=', localDateString(-daysBack))),
    (snap) => { upcoming = toOrders(snap); emit(); },
    (err) => onError?.(err),
  );
  return () => { stopRecent(); stopUpcoming(); };
}

// ── Shared live list for the order-list screen ────────────────────
//
// The order list used to re-download its whole working set (newest 50,
// every unpaid order, every upcoming order) each time it was opened —
// ~1,400 reads per open on a busy day. Now one set of live listeners is
// shared by every opening of the screen: Firestore sends the set once,
// then only the orders that change. The listeners stay open while the
// staff switch to the order form and back, and close 15 minutes after
// the last screen using them is gone, or at logout.

const WORKING_KEEP_ALIVE_MS = 15 * 60 * 1000;
const working = {
  stop: null,        // closes the Firestore listeners
  day: null,         // date the "upcoming" window was computed for
  data: null,        // last result delivered
  error: null,
  listeners: new Set(),
  stopTimer: null,
};

function startWorkingOrders() {
  working.day = localDateString();
  working.data = null;
  working.error = null;
  let recent = null;
  let recentCursor = null;
  let recentFull = false;
  let upcoming = null;
  let unpaid = null;
  const emit = () => {
    if (!recent || !upcoming || !unpaid) return;
    working.data = {
      orders: mergeOrders(recent, upcoming, unpaid),
      recentCursor,
      hasMore: recentFull,
      updatedAt: new Date(),
    };
    working.error = null;
    working.listeners.forEach((l) => l(working.data, null));
  };
  // One failing query (e.g. an index still building) must not leave the
  // whole list stuck: show what the other queries returned, and report it.
  const failed = (which) => (err) => {
    console.warn(`Order list live update error (${which}):`, err?.message);
    if (which === 'recent' && !recent) recent = [];
    if (which === 'upcoming' && !upcoming) upcoming = [];
    if (which === 'unpaid' && !unpaid) unpaid = [];
    emit();
    working.error = err;
    working.listeners.forEach((l) => l(working.data, err));
  };
  const toOrders = (snap) => snap.docs.map((d) => normalizeOrder(d.data()));
  const pageSize = 50;
  const stops = [
    onSnapshot(
      query(collection(db, ORDERS_COLLECTION), orderBy('createdAt', 'desc'), limit(pageSize)),
      (snap) => {
        recent = toOrders(snap);
        recentCursor = snap.docs[snap.docs.length - 1] || null;
        recentFull = snap.docs.length === pageSize;
        emit();
      },
      failed('recent'),
    ),
    onSnapshot(
      query(collection(db, ORDERS_COLLECTION), where('header.deliveryDate', '>=', localDateString(-3))),
      (snap) => { upcoming = toOrders(snap); emit(); },
      failed('upcoming'),
    ),
    // Unpaid and not cancelled: cancelled orders that were never paid would
    // otherwise pile up in this set forever.
    onSnapshot(
      query(collection(db, ORDERS_COLLECTION), where('isPaid', '==', false), where('isCancelled', '==', false)),
      (snap) => { unpaid = toOrders(snap); emit(); },
      failed('unpaid'),
    ),
  ];
  working.stop = () => stops.forEach((s) => s());
}

/**
 * Live working set for the order list: newest 50 orders, every order due
 * from 3 days ago onwards, and every unpaid (not cancelled) order.
 * Calls `listener(data, error)` now with the last known data (if any) and on
 * every change. `data` = { orders, recentCursor, hasMore, updatedAt }.
 * @returns {() => void} unsubscribe
 */
export function watchWorkingOrders(listener) {
  clearTimeout(working.stopTimer);
  working.stopTimer = null;
  // New day: the "upcoming" window moves, so start fresh.
  if (working.stop && working.day !== localDateString()) stopWorkingOrders();
  if (!working.stop) startWorkingOrders();
  working.listeners.add(listener);
  if (working.data || working.error) listener(working.data, working.error);
  return () => {
    working.listeners.delete(listener);
    if (working.listeners.size === 0) {
      clearTimeout(working.stopTimer);
      working.stopTimer = setTimeout(stopWorkingOrders, WORKING_KEEP_ALIVE_MS);
    }
  };
}

/** Close the shared order-list listeners (logout, or a manual refresh). */
export function stopWorkingOrders() {
  clearTimeout(working.stopTimer);
  working.stopTimer = null;
  working.stop?.();
  working.stop = null;
  working.data = null;
  working.error = null;
}

/** Restart the shared listeners (the screen's 🔄 button). */
export function refreshWorkingOrders() {
  const listeners = [...working.listeners];
  stopWorkingOrders();
  if (listeners.length) {
    startWorkingOrders();
  }
}

/**
 * Merge order lists, dropping duplicates (first occurrence wins),
 * newest created first.
 */
export function mergeOrders(...lists) {
  const map = new Map();
  for (const list of lists) {
    for (const o of list || []) {
      if (o?.id && !map.has(o.id)) map.set(o.id, o);
    }
  }
  return [...map.values()].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

/**
 * Return paginated list of orders for infinite scrolling or load-more.
 * @param {Object} options { pageSize: 50, lastDocSnap: null }
 * @returns {Promise<{ orders: Object[], lastDocSnap: Object|null, hasMore: boolean }>}
 */
export async function listOrdersPaginated({ pageSize = 50, lastDocSnap = null }) {
  try {
    let qConstraints = [
      collection(db, ORDERS_COLLECTION),
      orderBy('createdAt', 'desc'),
    ];
    if (lastDocSnap) {
      qConstraints.push(startAfter(lastDocSnap));
    }
    qConstraints.push(limit(pageSize));

    const q = query(...qConstraints);
    const snap = await getDocs(q);
    const orders = snap.docs.map(d => normalizeOrder(d.data()));
    const newLastDoc = snap.docs[snap.docs.length - 1] || null;
    const hasMore = snap.docs.length === pageSize;

    return { orders, lastDocSnap: newLastDoc, hasMore };
  } catch (e) {
    console.warn('Paginated fetch fallback to local:', e?.message);
    const local = readLocalOrders().reverse();
    return { orders: local.slice(0, pageSize).map(normalizeOrder), lastDocSnap: null, hasMore: false };
  }
}

/**
 * The same phone number written the ways staff type it:
 * "+961 70123456", "70123456", "070123456" → all variants as stored digits.
 */
function phoneVariants(phone) {
  const d = String(phone || '').replace(/\D/g, '');
  const local = d.startsWith('961') ? d.slice(3) : d.startsWith('0') ? d.slice(1) : d;
  if (local.length < 7) return [];
  return [...new Set([`961${local}`, local, `0${local}`])];
}

/**
 * Earlier orders of a customer by phone number, newest first (for the
 * order form: fill in the name and show what they ordered before).
 * @param {string} phone
 * @param {number} [max=5]
 * @returns {Promise<Object[]>} [] when the number is too short or unknown
 */
export async function findCustomerOrders(phone, max = 5) {
  const variants = phoneVariants(phone);
  if (variants.length === 0) return [];
  const snap = await getDocs(query(
    collection(db, ORDERS_COLLECTION),
    where('searchPhone', 'in', variants),
    orderBy('createdAt', 'desc'),
    limit(max),
  ));
  return snap.docs.map((d) => normalizeOrder(d.data()));
}

/**
 * Perform server-side scalar prefix range queries across customer name, phone, or order ID.
 * @param {string} searchInput
 * @returns {Promise<Object[]>}
 */
export async function searchOrders(searchInput) {
  if (!searchInput || !searchInput.trim()) return [];
  const qStr = searchInput.trim().toLowerCase();
  const normalizedName = normalizeArabic(searchInput);
  const digitsOnly = qStr.replace(/\D/g, '');

  try {
    const queries = [];
    
    // 1. Prefix query on searchName
    queries.push(query(
      collection(db, ORDERS_COLLECTION),
      where('searchName', '>=', normalizedName),
      where('searchName', '<=', normalizedName + '\uf8ff'),
      limit(30)
    ));

    // 2. Prefix query on searchId
    queries.push(query(
      collection(db, ORDERS_COLLECTION),
      where('searchId', '>=', qStr),
      where('searchId', '<=', qStr + '\uf8ff'),
      limit(30)
    ));

    // 3. Prefix query on searchPhone (if numbers typed)
    if (digitsOnly.length > 2) {
      queries.push(query(
        collection(db, ORDERS_COLLECTION),
        where('searchPhone', '>=', digitsOnly),
        where('searchPhone', '<=', digitsOnly + '\uf8ff'),
        limit(30)
      ));
    }

    const resultsMap = new Map();
    for (const q of queries) {
      const snap = await getDocs(q);
      snap.docs.forEach(docSnap => {
        const order = normalizeOrder(docSnap.data());
        if (order && order.id) {
          resultsMap.set(order.id, order);
        }
      });
    }

    return Array.from(resultsMap.values());
  } catch (e) {
    console.warn('Search query error, falling back to local filter:', e?.message);
    const local = readLocalOrders().map(normalizeOrder);
    return local.filter(o => 
      (o.header?.customerName || '').toLowerCase().includes(qStr) ||
      (o.header?.customerPhone || '').includes(digitsOnly) ||
      (o.id || '').toLowerCase().includes(qStr)
    );
  }
}

// ── Admin report ──────────────────────────────────────────────────

/** Change-history entries for one order, oldest first (admin only). */
export async function getOrderHistory(orderId) {
  const snap = await getDocs(collection(db, ORDERS_COLLECTION, orderId, 'history'));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.clientAt || '').localeCompare(b.clientAt || ''));
}

/**
 * Everything the daily report needs for one day (YYYY-MM-DD, shop time):
 * payments taken, orders created, order changes made that day, and all
 * currently unpaid orders. Admin only.
 */
/**
 * History entries the daily report uses: order creation (count per
 * employee) and the changes it lists for review. Status changes, payments
 * (read from /payments) and other edits are not downloaded.
 */
export const REPORT_HISTORY_ACTIONS = [
  'create', 'edit', 'price', 'deposit_amount', 'undo_payment', 'undo_deposit', 'cancel', 'uncancel',
];

export async function getDailyReportData(day) {
  const [y, m, d] = day.split('-').map(Number);
  const start = new Date(y, m - 1, d).toISOString();
  const end = new Date(y, m - 1, d + 1).toISOString();
  const [paySnap, createdSnap, histSnap, open] = await Promise.all([
    getDocs(query(collection(db, 'payments'), where('day', '==', day))),
    getDocs(query(collection(db, ORDERS_COLLECTION), where('createdAt', '>=', start), where('createdAt', '<', end))),
    getDocs(query(collectionGroup(db, 'history'), where('day', '==', day), where('action', 'in', REPORT_HISTORY_ACTIONS))),
    listOpenOrders({ includeUnpaid: true, includeUpcoming: false }),
  ]);
  return {
    payments: paySnap.docs.map((x) => ({ id: x.id, ...x.data() })),
    createdOrders: createdSnap.docs.map((x) => normalizeOrder(x.data())),
    changes: histSnap.docs.map((x) => ({ id: x.id, orderId: x.ref.parent.parent?.id, ...x.data() })),
    unpaidOrders: open.filter((o) => !o.isPaid && !o.isCancelled),
  };
}
