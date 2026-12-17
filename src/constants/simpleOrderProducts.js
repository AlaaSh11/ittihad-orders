// ============================================================
// simpleOrderProducts.js — items for "طلب بسيط" (simple orders)
//
// Generated from the shop's POS product list (system_alaa.xlsx):
// active items tagged "طلب بسيط", grouped by POS category, with the
// unit they are sold in and the POS unit price in L.L (per piece,
// per kg or per dozen, matching the unit). Items that are not listed can still be typed
// in with the "أخرى" option.
//
// HOW TO UPDATE: add, remove or rename items below (keep the quotes).
// ============================================================

export const SIMPLE_PRODUCT_GROUPS = [
  { category: "قطع غربي 2", items: [
    { name: "اكلير فواكة", unit: "حبة", priceLBP: 150000 },
    { name: "بابا روم قطعة", unit: "حبة", priceLBP: 200000 },
    { name: "تارت فواكه قطعة", unit: "حبة", priceLBP: 150000 },
    { name: "تشيز كايك قطعة", unit: "حبة", priceLBP: 250000 },
    { name: "دونتس سادة", unit: "حبة", priceLBP: 150000 },
    { name: "كيك فرنوار قطعة", unit: "حبة", priceLBP: 150000 },
    { name: "موس اوريو قطعة", unit: "حبة", priceLBP: 250000 },
    { name: "موس سنيكرز قطعة", unit: "حبة", priceLBP: 250000 },
    { name: "موس شوكولا قطعة", unit: "حبة", priceLBP: 250000 },
  ] },
  { category: "قطع غربي 3", items: [
    { name: "Tres Leches Plain", unit: "حبة", priceLBP: 250000 },
    { name: "تيراميسو", unit: "حبة", priceLBP: 250000 },
    { name: "Tres Leches Caramel", unit: "حبة", priceLBP: 250000 },
    { name: "Tres Leches Kinder Bueno", unit: "حبة", priceLBP: 250000 },
    { name: "Tres Leches Lotus", unit: "حبة", priceLBP: 250000 },
    { name: "Tres Leches Pistachio Mix", unit: "حبة", priceLBP: 350000 },
    { name: "Tres Leches Pistachio", unit: "حبة", priceLBP: 400000 },
    { name: "المن والسلوة قطعة", unit: "حبة", priceLBP: 150000 },
    { name: "دونتس محشي", unit: "حبة", priceLBP: 200000 },
    { name: "رد فلفت قطعة", unit: "حبة", priceLBP: 250000 },
    { name: "كيكة دبي قطعة", unit: "حبة", priceLBP: 250000 },
    { name: "موس أوريو قطعة", unit: "حبة", priceLBP: 250000 },
    { name: "موس بستاشيو قطعة", unit: "حبة", priceLBP: 250000 },
    { name: "موس فريز قطعة", unit: "حبة", priceLBP: 250000 },
    { name: "موس لوتس قطعة", unit: "حبة", priceLBP: 250000 },
    { name: "اوبيرا قطعة", unit: "حبة", priceLBP: 250000 },
  ] },
  { category: "اضافات", items: [
    { name: "عجين عثملية", unit: "كيلو", priceLBP: 400000 },
    { name: "فركة كنافة", unit: "كيلو", priceLBP: 500000 },
    { name: "زهر الليمون", unit: "حبة", priceLBP: 350000 },
    { name: "علبة سفر", unit: "حبة", priceLBP: 100000 },
    { name: "علبة سفر غير مطبوع", unit: "حبة", priceLBP: 150000 },
    { name: "علبة محارم 50 حبة", unit: "حبة", priceLBP: 100000 },
    { name: "قطر صغير", unit: "حبة", priceLBP: 35000 },
    { name: "قطر كبير", unit: "حبة", priceLBP: 50000 },
    { name: "قطر للسكري كبير", unit: "حبة", priceLBP: 250000 },
    { name: "كعكة كنافة فارغة", unit: "حبة", priceLBP: 25000 },
    { name: "علبة فستق حلبي ناعم", unit: "حبة", priceLBP: 350000 },
  ] },
  { category: "أقراص و كرابيج", items: [
    { name: "أقراص تمر", unit: "دزينة", priceLBP: 700000 },
    { name: "أقراص ج ت", unit: "دزينة", priceLBP: 750000 },
    { name: "أقراص جوز", unit: "دزينة", priceLBP: 800000 },
    { name: "أقراص ف ت", unit: "دزينة", priceLBP: 1000000 },
    { name: "أقراص ف ج", unit: "دزينة", priceLBP: 1050000 },
    { name: "أقراص فستق", unit: "دزينة", priceLBP: 1300000 },
    { name: "أقراص مشكّل", unit: "دزينة", priceLBP: 950000 },
    { name: "كرابيج تمر", unit: "دزينة", priceLBP: 600000 },
    { name: "كرابيج جوز", unit: "دزينة", priceLBP: 700000 },
    { name: "كرابيج ف ج", unit: "دزينة", priceLBP: 800000 },
    { name: "كرابيج فستق", unit: "دزينة", priceLBP: 900000 },
    { name: "كرابيج مشكّل", unit: "دزينة", priceLBP: 750000 },
    { name: "معمول أقراص سواريه تمر", unit: "كيلو", priceLBP: 900000 },
    { name: "معمول أقراص سواريه جوز", unit: "كيلو", priceLBP: 1000000 },
    { name: "معمول أقراص سواريه فستق", unit: "كيلو", priceLBP: 1500000 },
    { name: "معمول أقراص سواريه مشكل", unit: "كيلو", priceLBP: 1150000 },
    { name: "كربوجي مشكّل", unit: "كيلو", priceLBP: 1200000 },
    { name: "كربوجي فستق", unit: "كيلو", priceLBP: 1600000 },
    { name: "قرص معمول تمر", unit: "حبة", priceLBP: 60000 },
    { name: "قرص معمول جوز", unit: "حبة", priceLBP: 70000 },
    { name: "قرص معمول فستق", unit: "حبة", priceLBP: 120000 },
    { name: "ناطف", unit: "حبة", priceLBP: 250000 },
  ] },
  { category: "حلويات اخرى", items: [
    { name: "بيتي فور مشكّل", unit: "كيلو", priceLBP: 1300000 },
    { name: "سنيورة سادة", unit: "كيلو", priceLBP: 1500000 },
    { name: "سنيورة سواريه", unit: "كيلو", priceLBP: 1500000 },
    { name: "سنيورة فستق", unit: "كيلو", priceLBP: 2000000 },
    { name: "بيتي فور محشي", unit: "كيلو", priceLBP: 1400000 },
    { name: "بسكوت مقرمش مع كراميل", unit: "حبة", priceLBP: 800000 },
    { name: "تمر بدبس", unit: "حبة", priceLBP: 650000 },
    { name: "تمرية 800غ", unit: "حبة", priceLBP: 800000 },
    { name: "عيون المها 500غ", unit: "حبة", priceLBP: 600000 },
    { name: "غريبة سواريه", unit: "حبة", priceLBP: 800000 },
    { name: "غريبة شوكولا", unit: "حبة", priceLBP: 800000 },
    { name: "كرسبي بول", unit: "حبة", priceLBP: 600000 },
    { name: "كعك مالح صغير 350غ", unit: "حبة", priceLBP: 600000 },
    { name: "كعك مالح صغير 750غ", unit: "حبة", priceLBP: 1200000 },
    { name: "كوكيز", unit: "حبة", priceLBP: 600000 },
    { name: "كوكيز بالشوفان", unit: "حبة", priceLBP: 600000 },
    { name: "كوكيز شوكولا", unit: "حبة", priceLBP: 600000 },
    { name: "لوزية بدون سكر 1ك", unit: "حبة", priceLBP: 1350000 },
    { name: "لوزية صغير بدون سكر", unit: "حبة", priceLBP: 1000000 },
    { name: "لوزية صغير عادي", unit: "حبة", priceLBP: 850000 },
    { name: "لوزية عادي 1ك", unit: "حبة", priceLBP: 1100000 },
    { name: "نوازات", unit: "حبة", priceLBP: 600000 },
    { name: "هلالات تمر", unit: "حبة", priceLBP: 600000 },
    { name: "برازق 600غ", unit: "حبة", priceLBP: 750000 },
    { name: "علبة بيتي فور مستطيل 1", unit: "حبة", priceLBP: 1200000 },
    { name: "بيتي فور علبة كبيرة", unit: "حبة", priceLBP: 2000000 },
    { name: "علبة بيتي فور بلاستيك", unit: "حبة", priceLBP: 1100000 },
    { name: "علبة بيتي فور مربع", unit: "حبة", priceLBP: 1400000 },
    { name: "علبة بيتي فور مستطيل 2", unit: "حبة", priceLBP: 1600000 },
  ] },
  { category: "حلويات شرقية", items: [
    { name: "زلابي", unit: "كيلو", priceLBP: 600000 },
    { name: "صفوف", unit: "كيلو", priceLBP: 600000 },
    { name: "عربي مشكّل", unit: "كيلو", priceLBP: 600000 },
    { name: "عوّام", unit: "كيلو", priceLBP: 600000 },
    { name: "غريبة", unit: "كيلو", priceLBP: 1000000 },
    { name: "قطايف مقلي بجوز", unit: "كيلو", priceLBP: 600000 },
    { name: "قطايف مقلي بقشطة", unit: "كيلو", priceLBP: 600000 },
    { name: "كعك العيد", unit: "كيلو", priceLBP: 1000000 },
    { name: "كعك بدبس", unit: "كيلو", priceLBP: 1000000 },
    { name: "كعك مالح", unit: "كيلو", priceLBP: 500000 },
    { name: "كنافة بالجبن - ك", unit: "كيلو", priceLBP: 1800000 },
    { name: "مد - ج ت", unit: "كيلو", priceLBP: 800000 },
    { name: "مد - ج ف", unit: "كيلو", priceLBP: 1150000 },
    { name: "مد - ف ت", unit: "كيلو", priceLBP: 1000000 },
    { name: "مد تمر", unit: "كيلو", priceLBP: 700000 },
    { name: "مد ج ت ف", unit: "كيلو", priceLBP: 1000000 },
    { name: "مد ج ت ف ق", unit: "كيلو", priceLBP: 1000000 },
    { name: "مد جوز", unit: "كيلو", priceLBP: 900000 },
    { name: "مد فستق", unit: "كيلو", priceLBP: 1400000 },
    { name: "مشبّك", unit: "كيلو", priceLBP: 600000 },
    { name: "مشبّك حلبي", unit: "كيلو", priceLBP: 600000 },
    { name: "معكرون", unit: "كيلو", priceLBP: 600000 },
    { name: "نمورة", unit: "كيلو", priceLBP: 600000 },
    { name: "هريسة شامية", unit: "كيلو", priceLBP: 1500000 },
    { name: "جوز الهند", unit: "حبة", priceLBP: 600000 },
    { name: "صحن كنافة", unit: "حبة", priceLBP: 400000 },
    { name: "كعكة كنافة", unit: "حبة", priceLBP: 300000 },
  ] },
  { category: "صدورة كنافة", items: [
    { name: "صدر كنافة 2 كيلو", unit: "حبة", priceLBP: 3600000 },
    { name: "صدر كنافة 3 كيلو", unit: "حبة", priceLBP: 5400000 },
    { name: "صدر كنافة 4 كيلو", unit: "حبة", priceLBP: 7200000 },
    { name: "صدر كنافة 5 كيلو", unit: "حبة", priceLBP: 9000000 },
    { name: "صدر كنافة 6 كيلو", unit: "حبة", priceLBP: 10800000 },
    { name: "صدر كنافة 7 كيلو", unit: "حبة", priceLBP: 12600000 },
    { name: "صدر كنافة 8 كيلو", unit: "حبة", priceLBP: 14400000 },
  ] },
  { category: "قشطيات", items: [
    { name: "ثوب الملك", unit: "دزينة", priceLBP: 1400000 },
    { name: "كلاج بجبنة دزينة", unit: "دزينة", priceLBP: 2000000 },
    { name: "كلاج دزينة", unit: "دزينة", priceLBP: 1100000 },
    { name: "ورد الشام دزينة", unit: "دزينة", priceLBP: 900000 },
    { name: "زنود الست", unit: "دزينة", priceLBP: 650000 },
    { name: "اصابع بقلاوة بالقشطة", unit: "كيلو", priceLBP: 1000000 },
    { name: "تاج الملك بالقشطة", unit: "كيلو", priceLBP: 1200000 },
    { name: "شعيبيات", unit: "كيلو", priceLBP: 650000 },
    { name: "عثملية", unit: "كيلو", priceLBP: 700000 },
    { name: "قشطة أصلية", unit: "كيلو", priceLBP: 800000 },
    { name: "قطايف عجين", unit: "كيلو", priceLBP: 400000 },
    { name: "مد بقشطة", unit: "كيلو", priceLBP: 850000 },
    { name: "حلاوة الرز", unit: "كيلو", priceLBP: 1100000 },
    { name: "ثوب الملك حبة", unit: "حبة", priceLBP: 125000 },
    { name: "كلاج بجبنة حبة", unit: "حبة", priceLBP: 175000 },
    { name: "كلاج حبة", unit: "حبة", priceLBP: 100000 },
    { name: "كلاج ني حبة", unit: "حبة", priceLBP: 80000 },
    { name: "ورد الشام حبة", unit: "حبة", priceLBP: 75000 },
    { name: "حلاوة جبن طرابلسية", unit: "حبة", priceLBP: 1300000 },
    { name: "زنود الست حبة", unit: "حبة", priceLBP: 60000 },
    { name: "قطايف + قشطة + قطر", unit: "حبة", priceLBP: 800000 },
    { name: "مفروكة سمرة", unit: "حبة", priceLBP: 1100000 },
    { name: "مفروكة فستق", unit: "حبة", priceLBP: 2300000 },
    { name: "صينية قشطيات مشكلة", unit: "حبة", priceLBP: 900000 },
    { name: "كلاج بجبنة ني حبة", unit: "حبة", priceLBP: 150000 },
    { name: "صينية أصابع قشطة وزنود", unit: "حبة", priceLBP: 1100000 },
    { name: "صينية مد بقشطة وزنود", unit: "حبة", priceLBP: 1000000 },
    { name: "علبة حشوة جوز 400غ", unit: "حبة", priceLBP: 600000 },
  ] },
  { category: "اكلير دزينة", items: [
    { name: "اكلير دزينة", unit: "دزينة", priceLBP: 900000 },
    { name: "اكلير سواريه", unit: "دزينة", priceLBP: 450000 },
    { name: "اكلير هرم دزينة", unit: "دزينة", priceLBP: 700000 },
    { name: "اكلير وسط", unit: "دزينة", priceLBP: 700000 },
    { name: "دونتس+فناجين ورق", unit: "دزينة", priceLBP: 500000 },
    { name: "كركمبوش كبير", unit: "دزينة", priceLBP: 900000 },
    { name: "كيك سواريه دزينة", unit: "دزينة", priceLBP: 700000 },
    { name: "كيك جنواز قطعة اكسترا", unit: "حبة", priceLBP: 150000 },
    { name: "اكلير قطعة", unit: "حبة", priceLBP: 80000 },
    { name: "اكلير هرم 45 حبة", unit: "حبة", priceLBP: 2200000 },
    { name: "بول حليب", unit: "حبة", priceLBP: 100000 },
    { name: "بول شوكولا", unit: "حبة", priceLBP: 100000 },
    { name: "تارت شوكولا قطعة", unit: "حبة", priceLBP: 100000 },
    { name: "تارت لوز قطعة", unit: "حبة", priceLBP: 100000 },
    { name: "جوز الهند محشي", unit: "حبة", priceLBP: 100000 },
    { name: "دونتس شيش", unit: "حبة", priceLBP: 150000 },
    { name: "سوكسيه قطعة", unit: "حبة", priceLBP: 150000 },
    { name: "كرواسون", unit: "حبة", priceLBP: 250000 },
    { name: "كيك جنواز قطعة سوبر إكسترا", unit: "حبة", priceLBP: 200000 },
    { name: "كيك جنواز قطعة عادي", unit: "حبة", priceLBP: 100000 },
    { name: "لايزي كايك قطعة", unit: "حبة", priceLBP: 150000 },
    { name: "ميل فاي قطعة", unit: "حبة", priceLBP: 150000 },
    { name: "اكلير هرم 35 حبة", unit: "حبة", priceLBP: 1800000 },
    { name: "سيكار", unit: "حبة", priceLBP: 100000 },
    { name: "حبة دونتس مع فنجان ورق", unit: "حبة", priceLBP: 45000 },
  ] },
];

/** name → unit ('حبة' | 'كيلو' | 'دزينة') */
export const SIMPLE_PRODUCT_UNIT = Object.fromEntries(
  SIMPLE_PRODUCT_GROUPS.flatMap((g) => g.items.map((i) => [i.name, i.unit])),
);

/**
 * Quantity of one simple-order line as text: "10 حبة", "2 دزينة", "1.5 كيلو".
 * `pieces` holds the count in the item's unit (pieces or dozens).
 */
export function formatSimpleQty(si) {
  const parts = [];
  if (si?.pieces) parts.push(`${si.pieces} ${si.unit === 'دزينة' ? 'دزينة' : 'حبة'}`);
  if (si?.weight) parts.push(`${si.weight} كيلو`);
  return parts.join(' · ');
}

/** name → { unit, priceLBP } */
export const SIMPLE_PRODUCT_INFO = Object.fromEntries(
  SIMPLE_PRODUCT_GROUPS.flatMap((g) => g.items.map((i) => [i.name, i])),
);

/**
 * Price of one simple-order line from the product list, in L.L.
 * Pieces / dozens use the count, kg items use the weight.
 * @returns {{ priceLBP: number|null, reason: string }}
 *   priceLBP null when it cannot be worked out (reason says why).
 */
export function simpleLinePrice(si) {
  const info = SIMPLE_PRODUCT_INFO[si?.itemName];
  if (!si?.itemName) return { priceLBP: null, reason: 'empty' };
  if (!info) return { priceLBP: null, reason: 'not_listed' };
  const qty = parseFloat(info.unit === 'كيلو' ? si.weight : si.pieces);
  if (!(qty > 0)) return { priceLBP: null, reason: info.unit === 'كيلو' ? 'need_weight' : 'need_count' };
  return { priceLBP: Math.round(qty * info.priceLBP), reason: '' };
}
