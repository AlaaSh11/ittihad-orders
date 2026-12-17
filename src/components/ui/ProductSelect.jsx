import { useMemo, useState } from 'react';
import { SIMPLE_PRODUCT_GROUPS } from '../../constants/simpleOrderProducts';
import { normalizeArabic } from '../../lib/ordersStore';

const OTHER = '__other__';
const ALL_NAMES = new Set(SIMPLE_PRODUCT_GROUPS.flatMap((g) => g.items.map((i) => i.name)));

/**
 * Item picker for simple orders: a search box that filters a dropdown of the
 * shop's products (grouped by category), plus "أخرى" to type an item that is
 * not on the list.
 *
 * Props:
 *   id        {string}
 *   label     {string}   optional label above
 *   value     {string}   current item name
 *   onChange  {fn}       (name, unit|null) => void — unit is null for typed items
 */
export default function ProductSelect({ id, label, value = '', onChange }) {
  const [search, setSearch] = useState('');
  const [typing, setTyping] = useState(false);
  const isCustom = typing || (value && !ALL_NAMES.has(value));

  const groups = useMemo(() => {
    const q = normalizeArabic(search);
    if (!q) return SIMPLE_PRODUCT_GROUPS;
    return SIMPLE_PRODUCT_GROUPS
      .map((g) => ({ ...g, items: g.items.filter((i) => normalizeArabic(i.name).includes(q)) }))
      .filter((g) => g.items.length > 0);
  }, [search]);
  const matchCount = groups.reduce((n, g) => n + g.items.length, 0);

  const handleSelect = (e) => {
    const v = e.target.value;
    if (v === OTHER) {
      setTyping(true);
      onChange('', null);
      return;
    }
    setTyping(false);
    const unit = SIMPLE_PRODUCT_GROUPS.flatMap((g) => g.items).find((i) => i.name === v)?.unit || null;
    onChange(v, unit);
    setSearch('');
  };

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={id} className="text-xs font-bold text-[#1a1a2e] text-center">{label}</label>
      )}
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="🔍 ابحث عن الصنف..."
        aria-label="بحث عن الصنف"
        className="w-full bg-white border border-gray-300 rounded px-2 py-1 text-xs font-cairo text-[#222] focus:outline-none focus:border-[#e2495c]"
        dir="rtl"
      />
      <select
        id={id}
        value={isCustom ? OTHER : (value || '')}
        onChange={handleSelect}
        className="w-full bg-[#eceafa] border-2 border-[#e2495c] rounded px-2 py-1.5 text-sm font-cairo text-[#222] focus:outline-none focus:border-[#b01c2e]"
        dir="rtl"
      >
        <option value="" disabled>
          {search ? (matchCount ? `اختر (${matchCount} نتيجة)` : 'لا توجد نتائج') : 'اختر الصنف'}
        </option>
        {/* keep the current value selectable even when the search hides it */}
        {value && ALL_NAMES.has(value) && !groups.some((g) => g.items.some((i) => i.name === value)) && (
          <option value={value}>{value}</option>
        )}
        {groups.map((g) => (
          <optgroup key={g.category} label={g.category}>
            {g.items.map((i) => (
              <option key={i.name} value={i.name}>{i.name}</option>
            ))}
          </optgroup>
        ))}
        <option value={OTHER}>أخرى (اكتب اسم الصنف)</option>
      </select>
      {isCustom && (
        <input
          id={`${id}_custom`}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value, null)}
          placeholder="اكتب اسم الصنف..."
          autoFocus
          className="w-full bg-[#fff8f8] border-2 border-dashed border-[#e2495c] rounded px-2 py-1.5 text-sm font-cairo text-[#222] focus:outline-none"
          dir="rtl"
        />
      )}
    </div>
  );
}
