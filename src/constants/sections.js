// ============================================================
// sections.js — Factory Section Definitions & Item State Machine
//
// Defines the three factory sections and the status transitions
// for items flowing through Production → Packing.
//
// STAGE 1: production      — الإنتاج
// STAGE 2: packing_general — قسم التوضيب          (cake / chocolate / simple)
// STAGE 2: packing_occasion— قسم توضيب الأفراح   (occasion only)
//
// sectionStatus lifecycle:
//   production:       received → in_progress → ready
//   packing_*:        ready → packed → delivered
// ============================================================

// ── Section registry ─────────────────────────────────────────
export const SECTIONS = [
  { key: 'production',       label: 'الإنتاج',               icon: '🏭', stage: 1 },
  { key: 'packing_general',  label: 'قسم التوضيب',          icon: '📦', stage: 2 },
  { key: 'packing_occasion', label: 'قسم توضيب الأفراح',    icon: '🎁', stage: 2 },
];

export const SECTION_LABELS = Object.fromEntries(SECTIONS.map(s => [s.key, s.label]));
export const SECTION_ICONS  = Object.fromEntries(SECTIONS.map(s => [s.key, s.icon]));

// ── Order Type Prefixes & Titles ──────────────────────────────
export const ORDER_TYPE_PREFIXES = {
  cake:      'CAKE',
  chocolate: 'CHOCO',
  occasion:  'OCCASION',
  simple:    'SIMPLE',
};

export const ORDER_TYPE_TITLES = {
  cake:      'طلبية قالب كايك',
  chocolate: 'طلبية شوكولا',
  occasion:  'طلبية مناسبة',
  simple:    'طلبية بسيطة',
};

/**
 * Returns the prefix for an order type.
 * @param {string} orderType
 * @returns {string} e.g. 'CAKE', 'CHOCO', 'OCCASION', 'SIMPLE'
 */
export function getOrderTypePrefix(orderType) {
  return ORDER_TYPE_PREFIXES[orderType] || 'CAKE';
}

/**
 * Returns formatted Order ID for a given type and serial.
 * @param {string} orderType
 * @param {number|string} serial
 * @returns {string} e.g. 'CAKE-1218', 'CHOCO-1219'
 */
export function formatOrderId(orderType, serial) {
  const prefix = getOrderTypePrefix(orderType);
  return `${prefix}-${serial}`;
}

/**
 * Returns formatted Item ID / Code for an item within an order.
 * If totalItems > 1, appends index: e.g. 'CAKE-1218-1', 'CHOCO-1218-2'.
 * If totalItems <= 1, returns the order-level ID: e.g. 'CHOCO-1218'.
 *
 * @param {string} orderType
 * @param {number|string} serial
 * @param {number} [index=1] - 1-based index
 * @param {number} [totalItems=1]
 * @returns {string}
 */
export function formatItemId(orderType, serial, index = 1, totalItems = 1) {
  const prefix = getOrderTypePrefix(orderType);
  if (totalItems > 1) {
    return `${prefix}-${serial}-${index}`;
  }
  return `${prefix}-${serial}`;
}

/**
 * Helper to display the appropriate code for an item on cards and tickets.
 * Handles both new orders (with itemCode) and legacy orders (derives prefix from type).
 *
 * @param {Object} item
 * @param {Object} order
 * @returns {string}
 */
export function getItemDisplayId(item, order) {
  if (!item) return order?.id || '—';
  if (item.itemCode) return item.itemCode;

  // If item.id is already formatted as a code (like CHOCO-1218 or CAKE-1218-1)
  if (item.id && !item.id.includes('_') && item.id.length < 25 && /^[A-Z]+-\d+/.test(item.id)) {
    return item.id;
  }

  // Derive from order serial + item's orderType
  const orderId = order?.id || '';
  const serialMatch = orderId.match(/\d+/);
  if (serialMatch && item.orderType) {
    const prefix = getOrderTypePrefix(item.orderType);
    return `${prefix}-${serialMatch[0]}`;
  }
  return orderId || item.id || '—';
}

// ── Status labels & colours ───────────────────────────────────
export const SECTION_STATUS_LABELS = {
  received:    '📥 مستلمة',
  in_progress: '👨‍🍳 قيد التنفيذ',
  ready:       '✅ جاهز',
  packed:      '📦 تم التوضيب',
  delivered:   '🚚 تم التسليم',
};

export const SECTION_STATUS_COLORS = {
  received:    'bg-blue-50 text-blue-800 border-blue-200',
  in_progress: 'bg-amber-50 text-amber-800 border-amber-300 animate-pulse',
  ready:       'bg-emerald-50 text-emerald-800 border-emerald-300',
  packed:      'bg-indigo-50 text-indigo-800 border-indigo-300',
  delivered:   'bg-slate-100 text-slate-700 border-slate-200',
};

// Statuses that count as "active" (pending work) in each section
export const PRODUCTION_ACTIVE_STATUSES  = ['received', 'in_progress'];
export const PACKING_ACTIVE_STATUSES     = ['ready', 'packed'];
export const SECTION_TERMINAL_STATUS     = 'delivered';

// ── Routing helper ────────────────────────────────────────────
/**
 * Returns the packing section key for a given orderType.
 * @param {'cake'|'chocolate'|'occasion'|'simple'} orderType
 * @returns {'packing_occasion'|'packing_general'}
 */
export function getPackingSection(orderType) {
  return orderType === 'occasion' ? 'packing_occasion' : 'packing_general';
}

// ── State-machine helpers ─────────────────────────────────────
/**
 * Compute the next { section, sectionStatus } for an item.
 * Returns null if the item is already at its final state.
 *
 * Production path:   received → in_progress → ready → [advance to packing, status = ready]
 * Packing path:      ready → packed → delivered
 *
 * @param {{ section: string, sectionStatus: string, orderType: string }} item
 * @returns {{ section: string, sectionStatus: string } | null}
 */
export function getNextItemState(item) {
  const { section, sectionStatus, orderType } = item;

  if (section === 'production') {
    if (sectionStatus === 'received')    return { section: 'production',           sectionStatus: 'in_progress' };
    if (sectionStatus === 'in_progress') return { section: 'production',           sectionStatus: 'ready'       };
    if (sectionStatus === 'ready')       return { section: getPackingSection(orderType), sectionStatus: 'ready' };
  }

  if (section === 'packing_general' || section === 'packing_occasion') {
    if (sectionStatus === 'ready')   return { section, sectionStatus: 'packed'    };
    if (sectionStatus === 'packed')  return { section, sectionStatus: 'delivered' };
  }

  return null; // already terminal
}

/**
 * Compute the previous { section, sectionStatus } for a one-step undo.
 * Returns null if the item is already at its initial state.
 *
 * @param {{ section: string, sectionStatus: string, orderType: string }} item
 * @returns {{ section: string, sectionStatus: string } | null}
 */
export function getPrevItemState(item) {
  const { section, sectionStatus } = item;

  if (section === 'production') {
    if (sectionStatus === 'in_progress') return { section: 'production', sectionStatus: 'received'    };
    if (sectionStatus === 'ready')       return { section: 'production', sectionStatus: 'in_progress' };
    return null; // already at start of production
  }

  if (section === 'packing_general' || section === 'packing_occasion') {
    if (sectionStatus === 'ready')     return { section: 'production', sectionStatus: 'ready'      };
    if (sectionStatus === 'packed')    return { section,               sectionStatus: 'ready'      };
    if (sectionStatus === 'delivered') return { section,               sectionStatus: 'packed'     };
  }

  return null;
}

// ── Backward-compatibility normaliser ────────────────────────
/**
 * Ensure an item has section fields, deriving defaults from the
 * order-level productionStatus when the fields are absent.
 * Safe to call on items that already have section fields (no-op).
 *
 * @param {Object} item                   - raw item from items[]
 * @param {string} orderProductionStatus  - order.productionStatus fallback
 * @returns {Object}  item with guaranteed section / sectionStatus / sectionHistory
 */
export function normalizeItemSection(item, orderProductionStatus = 'received') {
  if (item.section && item.sectionStatus !== undefined) return item;

  const ps = orderProductionStatus || 'received';

  let section = 'production';
  let sectionStatus = 'received';

  // Map order-level status to a sensible per-item default
  if (ps === 'delivered') {
    section       = getPackingSection(item.orderType);
    sectionStatus = 'delivered';
  } else if (ps === 'ready') {
    section       = getPackingSection(item.orderType);
    sectionStatus = 'ready';
  } else if (ps === 'in_progress') {
    section       = 'production';
    sectionStatus = 'in_progress';
  } else {
    section       = 'production';
    sectionStatus = 'received';
  }

  return {
    ...item,
    section,
    sectionStatus,
    sectionHistory: item.sectionHistory || [],
  };
}

// ── Order-level status derived from items ─────────────────────
/**
 * Derive an order-level productionStatus from the aggregate of all item
 * section states. Used to keep the existing productionStatus field in
 * sync after each advanceSection call.
 *
 * @param {Array} items
 * @returns {string} 'received'|'in_progress'|'ready'|'delivered'
 */
export function deriveOrderProductionStatus(items) {
  if (!Array.isArray(items) || items.length === 0) return 'received';

  const allDelivered = items.every(i => i.sectionStatus === 'delivered');
  if (allDelivered) return 'delivered';

  const anyInPacking   = items.some(i => i.section && i.section !== 'production');
  const anyInProgress  = items.some(i => i.sectionStatus === 'in_progress');
  const allProductionDone = items.every(
    i => !i.section || i.section !== 'production' || i.sectionStatus === 'ready'
  );

  if (anyInPacking && allProductionDone) return 'ready';
  if (anyInProgress || anyInPacking)     return 'in_progress';

  return 'received';
}
