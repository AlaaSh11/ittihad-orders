import { CHOCOLATE_PAPER_COLORS } from './chocolateOrderFields';

// ─────────────────────────────────────────────────────────────────────────────
// نوع الضيافة — Hospitality / Favor types with their quantity unit label.
// unit: 'حبة'  → quantity is measured in pieces
// unit: 'كيلو' → quantity is measured in kilograms
//
// To add a new type, append an entry here. No component changes needed.
// ─────────────────────────────────────────────────────────────────────────────
export const HOSPITALITY_TYPES = [
  { label: 'حلويات فردية',  unit: 'حبة'  },
  { label: 'كعك',           unit: 'حبة'  },
  { label: 'شوكولا',        unit: 'حبة'  },
  { label: 'مكسرات',        unit: 'كيلو' },
  { label: 'تمر',           unit: 'كيلو' },
  { label: 'ملبس',          unit: 'كيلو' },
  { label: 'بسكويت',        unit: 'حبة'  },
  { label: 'مشكل حلويات',   unit: 'كيلو' },
];

// المناسبة — what the order is for. Wedding/engagement orders are packed
// by the "packingwed" team (see WEDDING_KINDS), everything else by "packing".
export const OCCASION_KINDS = [
  'عرس',
  'خطوبة',
  'مولود',
  'عيد ميلاد',
  'أخرى',
];
export const WEDDING_KINDS = ['عرس', 'خطوبة'];

// لون التغليف — Wrapping color
export const OCCASION_WRAPPING_COLORS = [
  'ذهبي',
  'أبيض',
  'بوردو',
];

// طريقة التغليف/اللف — Wrapping method
export const OCCASION_WRAPPING_METHODS = [
  'لف سولوفان',
  'لف مكنة',
];

// عدد السلال — Basket count options (used for single-select)
export const OCCASION_BASKET_COUNTS = [
  'بدون صواني',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
];

// لون ورق اللف — Wrapping Paper Color (Shared Catalog with Chocolate)
export const OCCASION_WRAPPING_PAPER_COLORS = CHOCOLATE_PAPER_COLORS;
