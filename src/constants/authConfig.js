// ============================================================
// authConfig.js — User Metadata & Roles Definition
//
// Note: Plaintext passwords have been removed. Secure authentication
// is handled via Firebase Auth (Email/Password). This mapping provides
// display metadata and Arabic names for logged in usernames.
// ============================================================

export const USER_METADATA = {
  jawad:      { username: 'jawad',      arabicName: 'جواد',                role: 'staff'            },
  naja:       { username: 'naja',       arabicName: 'نجا',                 role: 'staff'            },
  adeeb:      { username: 'adeeb',      arabicName: 'أديب',                role: 'staff'            },
  alaa:       { username: 'alaa',       arabicName: 'علاء - الصندوق',      role: 'cashier'          },
  cashier:    { username: 'cashier',    arabicName: 'الصندوق (الكاشير)',   role: 'cashier'          },
  cashier1:   { username: 'cashier1',   arabicName: 'كاشير 1 (الصندوق)',   role: 'cashier'          },
  cashier2:   { username: 'cashier2',   arabicName: 'كاشير 2 (الصندوق)',   role: 'cashier'          },
  factory:    { username: 'factory',    arabicName: 'شاشة المصنع (المطبخ)', role: 'factory',  sectionRole: 'production'       },
  packing:    { username: 'packing',    arabicName: 'قسم التوضيب',          role: 'factory',  sectionRole: 'packing_general'  },
  packingwed: { username: 'packingwed', arabicName: 'قسم توضيب الأفراح',   role: 'factory',  sectionRole: 'packing_occasion' },
  orders:     { username: 'orders',     arabicName: 'المدير / المراقب',    role: 'boss'             },
  boss:       { username: 'boss',       arabicName: 'المدير / المراقب',    role: 'boss'             },
  admin:      { username: 'admin',      arabicName: 'ADMIN',               role: 'admin'            },
};

// Default fallback metadata for newly added Firebase users not explicitly listed above
export const DEFAULT_METADATA = {
  arabicName: 'موظف',
  role: 'staff',
};

// Role definitions
export const ROLES = {
  ADMIN:           'admin',
  STAFF:           'staff',
  CASHIER:         'cashier',
  FACTORY:         'factory',
  BOSS:            'boss',
};

// Section roles — which part of the factory this login is locked to
export const SECTION_ROLES = {
  PRODUCTION:       'production',
  PACKING_GENERAL:  'packing_general',
  PACKING_OCCASION: 'packing_occasion',
};

