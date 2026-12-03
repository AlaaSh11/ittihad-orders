// ============================================================
// featureFlags.js — Global Feature Switch Toggles
//
// Toggle any flag to true/false to enable or disable entire
// subsystems cleanly without modifying underlying logic.
// ============================================================

export const ENABLE_FACTORY_SYSTEM = true; // Set to false to hide KDS buttons and step-by-step production stages; set true to reveal when ready

// Set to true to split the KDS into Production / Packing sections.
// When false, the existing order-level single-stage KDS is used unchanged.
export const ENABLE_FACTORY_SECTIONS = false;

// Set to true to enable packing-section logins (packing / packingwed).
// When true: factory login = production only (no packing flag), packing logins see only flagged orders.
// When false: all factory users see all orders (legacy behaviour unchanged).
export const ENABLE_SECTION_LOGINS = true;

export const ENABLED_ORDER_TYPES = {
  cake: true,
  chocolate: true,
  occasion: true,
  simple: true,
};
