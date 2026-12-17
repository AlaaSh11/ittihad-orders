// ============================================================
// whatsapp.js — WhatsApp message builder
//
// Called from the "send whatsapp" button handler in OrderFormView.
// All message composition lives here so it can be tested/updated
// independently of the UI.
// ============================================================

import { CAKE_ADDONS } from '../constants/cakeOrderFields';
import { CHOCOLATE_PIECES_PER_KILO, describeChocolateQuantity } from '../constants/chocolateLookup';

/**
 * Format a date string (YYYY-MM-DD) to a readable Arabic format.
 * @param {string} dateStr
 * @returns {string}
 */
function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
  } catch {
    return dateStr;
  }
}

/**
 * Build an order-type-specific body summary for the WhatsApp message.
 * @param {string} orderType
 * @param {Object} body
 * @returns {string}
 */
function buildBodySummary(orderType, body) {
  if (!body) return '';
  const lines = [];

  if (orderType === 'cake') {
    if (body.cakeShape)   lines.push(`الشكل: ${body.cakeShape}`);
    if (body.cakeType)    lines.push(`نوع القالب: ${body.cakeType}`);
    if (body.cakeFlavor)  lines.push(`النكهة: ${body.cakeFlavor}`);
    if (body.cakeFilling) lines.push(`الحشوة: ${body.cakeFilling}`);
    if (body.cakeSize)    lines.push(`القياس: ${body.cakeSize}`);
    if (body.serves)      lines.push(`عدد الأشخاص: ${body.serves}`);
    if (body.cakeColor)   lines.push(`لون القالب: ${body.cakeColor}`);
    if (body.cakeSideColor) lines.push(`جنب القالب: ${body.cakeSideColor}`);
    if (body.cakeTopColor)  lines.push(`وجه القالب: ${body.cakeTopColor}`);
    if (body.age)         lines.push(`العمر: ${body.age}`);
    if (body.inscription) lines.push(`الكتابة: ${body.inscription}`);
    if (body.photoSize)   lines.push(`حجم الصورة: ${body.photoSize}`);
    if (body.photoSource) lines.push(`مصدر الصورة: ${body.photoSource}`);
    // Add-ons: resolve IDs to labels (replaced the old body.notes field)
    if (Array.isArray(body.addons) && body.addons.length > 0) {
      const addonLabels = body.addons
        .map((id) => CAKE_ADDONS.find((a) => a.id === id)?.label)
        .filter(Boolean)
        .join('، ');
      if (addonLabels) lines.push(`إضافات / اكسسوارات: ${addonLabels}`);
    }
    if (body.notes)       lines.push(`ملاحظات: ${body.notes}`);

  } else if (orderType === 'chocolate') {
    if (body.chocolateType) lines.push(`نوع الشوكولا: ${body.chocolateType}`);
    if (body.wrappingMethod) lines.push(`لون الورق: ${body.wrappingMethod}`);   // was "طريقة التغليف"
    if (body.fillingType)   lines.push(`اسم الشوكولا: ${body.fillingType}`);   // was "نوع الحشو"
    if (body.quantity)      lines.push(`الكمية: ${describeChocolateQuantity(body.fillingType, body.chocolateType, body.quantity)}`);
    if (body.specifications) lines.push(`المواصفات: ${body.specifications}`);
    if (body.notes)         lines.push(`ملاحظات: ${body.notes}`);

  } else if (orderType === 'occasion') {
    if (body.occasionKind)    lines.push(`المناسبة: ${body.occasionKind}`);
    if (body.hospitalityType) lines.push(`نوع الضيافة: ${body.hospitalityType}`);
    if (body.quantity)        lines.push(`الكمية: ${body.quantity}`);
    if (body.wrappingMethod)  lines.push(`طريقة اللف: ${body.wrappingMethod}`);
    if (body.wrappingColor)   lines.push(`لون التغليف: ${body.wrappingColor}`);
    if (body.flowerColor)     lines.push(`لون الوردة: ${body.flowerColor}`);
    if (body.basketCount)     lines.push(`عدد السلال: ${body.basketCount}`);
    if (body.tissueCount)       lines.push(`عدد المحارم: ${body.tissueCount}`);
    if (body.napkinHolderCount) lines.push(`عدد الوايبس: ${body.napkinHolderCount}`);
    if (body.chocolateType)     lines.push(`نوع الشوكولا: ${body.chocolateType}`);
    if (body.chocolateFilling)  lines.push(`الحشوة: ${body.chocolateFilling}`);
    if (body.chocolateQuantity) lines.push(`كمية الشوكولا: ${describeChocolateQuantity(body.chocolateFilling, body.chocolateType, body.chocolateQuantity)}`);
    if (body.chocolateSource)   lines.push(`مصدر الشوكولا: ${body.chocolateSource}`);
    if (body.trayCount)         lines.push(`عدد الصواني: ${body.trayCount}`);
    if (body.wrappingPaperColor) lines.push(`لون ورق اللف: ${body.wrappingPaperColor}`);
    if (body.specifications)    lines.push(`المواصفات: ${body.specifications}`);
    if (body.notes)             lines.push(`ملاحظات: ${body.notes}`);

  } else if (orderType === 'simple') {
    if (Array.isArray(body.items) && body.items.length > 0) {
      body.items.forEach((item, index) => {
        if (body.items.length > 1) {
          lines.push(`🔸 طلب فرعي ${index + 1}:`);
        }
        if (item.itemName)      lines.push(`الصنف: ${item.itemName}`);
        if (item.pieces)        lines.push(`${item.unit === 'دزينة' ? 'دزينة' : 'حبة'}: ${item.pieces}`);
        if (item.weight)        lines.push(`كيلو: ${item.weight}`);
        if (item.notes)         lines.push(`ملاحظات: ${item.notes}`);
        if (body.items.length > 1 && index < body.items.length - 1) {
          lines.push(`- - - - - -`);
        }
      });
    } else {
      // Legacy simple orders
      if (body.itemName)      lines.push(`اسم الصنف: ${body.itemName}`);
      if (body.chocolateName) lines.push(`اسم الشوكولا: ${body.chocolateName}`);
      if (body.pieces)        lines.push(`عدد الحبات: ${body.pieces}`);
      const pieces = parseInt(body.pieces, 10) || 0;
      const ratio = CHOCOLATE_PIECES_PER_KILO[body.chocolateName];
      if (pieces > 0 && ratio) {
        lines.push(`الوزن بالكيلو: ${(pieces / ratio).toFixed(3)} كغ`);
      }
      if (body.notes) lines.push(`ملاحظات: ${body.notes}`);
    }
  }

  return lines.join('\n');
}

function normalizeWhatsAppPhone(phone) {
  if (!phone) return '';
  let digits = String(phone).replace(/\D/g, '');
  if (!digits) return '';

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  if (digits.startsWith('961')) {
    return digits;
  }

  if (digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  if (digits.length >= 7 && digits.length <= 8) {
    return '961' + digits;
  }

  return digits;
}

/**
 * Build a wa.me URL with a pre-filled, URL-encoded order summary.
 *
 * @param {Object} order  Full order object per the data model (Section 8)
 * @returns {string}  Complete wa.me URL ready to open in a new tab
 */
export function buildWhatsAppUrl(order) {
  const { id, header, footer, items, orderType, body } = order;

  // Format phone number to international standard without + or spaces
  const rawPhone = normalizeWhatsAppPhone(header?.customerPhone);

  const getOrderTypeLabel = (type) => ({
    cake:      'كيك',
    chocolate: 'شوكولا',
    occasion:  'مناسبة',
    simple:    'طلبات متنوعة',
  }[type] ?? type);

  const lines = [
    `🛒 *تأكيد طلبية — إيصال موحد*`,
    '━━━━━━━━━━━━━━━━━',
    `📋 رقم الطلبية: ${id}`,
    `👤 اسم الزبون: ${header?.customerName || '—'}`,
    '━━━━━━━━━━━━━━━━━',
  ];

  // If new cart architecture (items array)
  if (Array.isArray(items) && items.length > 0) {
    items.forEach((item, index) => {
      lines.push(`📦 الصنف ${index + 1}: *${getOrderTypeLabel(item.orderType)}*`);
      lines.push(buildBodySummary(item.orderType, item.body));
      lines.push('─────────────────');
    });
  } 
  // Legacy backward-compatibility (single item)
  else if (orderType && body) {
    lines.push(`📦 صنف: *${getOrderTypeLabel(orderType)}*`);
    lines.push(buildBodySummary(orderType, body));
    lines.push('─────────────────');
  }

  lines.push(
    `📅 تاريخ التسليم: ${formatDate(header?.deliveryDate)}`,
    `🕐 الوقت: ${header?.deliveryTime || '—'}`,
    `📍 التسليم: ${header?.deliveryMethod || '—'}`,
    header?.deliveryAddress ? `📍 عنوان التوصيل: ${header.deliveryAddress}` : null,
    `💰 السعر الإجمالي: $${footer?.price || '—'}`,
    footer?.depositPaid ? `📋 المتبقي عند تسليم الطلبية: $${footer?.remaining || '0'}` : null,
    '━━━━━━━━━━━━━━━━━',
    'شكراً لطلبكم! 🙏'
  );

  const message = lines.filter(Boolean).join('\n');
  const encoded = encodeURIComponent(message);

  if (rawPhone && rawPhone.length >= 6) {
    return `https://wa.me/${rawPhone}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}
