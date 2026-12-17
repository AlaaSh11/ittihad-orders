import { CAKE_ADDONS } from '../constants/cakeOrderFields';
import { CHOCOLATE_PIECES_PER_KILO, describeChocolateQuantity } from '../constants/chocolateLookup';

/**
 * PrintLayout — A5 compact print output
 *
 * Architecture: This component renders its own self-contained compact DOM
 * using inline mm-based styles. It does NOT reuse the screen components
 * (OrderHeader, CakeOrderBody, etc.) because:
 *   1. Those components use Tailwind gap/padding sized for touch targets.
 *   2. @media print CSS overrides on flex/grid layouts behave
 *      inconsistently across iOS Safari and Android Chrome print dialogs.
 *   3. Absolute mm values on print elements are honoured by all major
 *      mobile browser print implementations.
 *
 * Two pages rendered sequentially:
 *   Page 1: Showroom copy — all fields including price/deposit/remaining
 *   Page 2: Factory copy — all fields EXCEPT footer (replaced with a
 *            blank dashed box of identical dimensions for handwritten sketches)
 *
 * Page size: A5 (148mm × 210mm), margin: 8mm → usable 132mm × 194mm
 */

// ── Helper: render a single compact field box ─────────────────────────────────

function PField({ label, value = '', dir = 'rtl', isTextarea = false }) {
  const cls = isTextarea ? 'pf-textarea' : 'pf-input';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
      <span className="pf-label">{label}</span>
      {isTextarea ? (
        <div
          className={cls}
          dir={dir}
          style={{ overflow: 'hidden', wordBreak: 'break-word' }}
        >
          {value}
        </div>
      ) : (
        <div className={cls} dir={dir}>{value}</div>
      )}
    </div>
  );
}

// ── Helper: 2-column field row ───────────────────────────────────────────────

function Row2({ left, right }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2mm', marginBottom: '1.5mm' }}>
      {left}
      {right}
    </div>
  );
}

// ── Helper: 3-column field row ───────────────────────────────────────────────

function Row3({ cols }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '2mm', marginBottom: '1.5mm' }}>
      {cols.map((c, i) => <div key={i}>{c}</div>)}
    </div>
  );
}

// ── Compact header section ───────────────────────────────────────────────────

// Receipt title by what the order contains.
const TITLE_BY_TYPE = {
  cake: 'طلبية قالب كايك',
  chocolate: 'طلبية شوكولا',
  occasion: 'طلبية مناسبة',
  simple: 'طلبية',
};
function receiptTitle(order) {
  const types = Array.isArray(order.items) && order.items.length > 0
    ? [...new Set(order.items.map((i) => i.orderType))]
    : [order.orderType];
  return types.length === 1 ? (TITLE_BY_TYPE[types[0]] || 'طلبية') : 'طلبية';
}

function PrintHeader({ id, title, header, createdAt }) {
  // Saved without internet: the real number is assigned when it syncs.
  const isTemp = typeof id === 'string' && id.startsWith('TEMP-OFFLINE-');
  const displayDate = (() => {
    const d = createdAt ? new Date(createdAt) : new Date();
    const validDate = isNaN(d.getTime()) ? new Date() : d;
    return `${String(validDate.getDate()).padStart(2,'0')}/${String(validDate.getMonth()+1).padStart(2,'0')}/${validDate.getFullYear()}`;
  })();

  return (
    <div style={{ marginBottom: '2mm' }}>
      {/* Title row */}
      <div style={{ display: 'grid', gridTemplateColumns: '28mm 1fr 28mm', gap: '2mm', alignItems: 'flex-start', marginBottom: '1.5mm' }}>
        {/* Date — left */}
        <div>
          <span className="pf-label">التاريخ</span>
          <div className="pf-input" dir="ltr">{displayDate}</div>
        </div>
        {/* Title + order ID — center */}
        <div style={{ textAlign: 'center' }}>
          <div className="pf-main-title">{title}</div>
          {isTemp ? (
            <div className="pf-order-id" style={{ fontSize: '7pt' }}>
              رقم مؤقت (بدون إنترنت): {id.slice(-5).toUpperCase()}
            </div>
          ) : (
            <div className="pf-order-id">{id}</div>
          )}
        </div>
        {/* Spacer right */}
        <div />
      </div>

      {/* Customer: phone + name */}
      <Row2
        left={<PField label="رقم الزبون" value={header?.customerPhone} dir="ltr" />}
        right={<PField label="اسم الزبون" value={header?.customerName} />}
      />

      {/* Delivery: day + date + time */}
      <Row3
        cols={[
          <PField key="day" label="اليوم" value={header?.dayName} />,
          <PField key="date" label="تاريخ تسليم الطلبية" value={header?.deliveryDate} dir="ltr" />,
          <PField key="time" label="الوقت" value={header?.deliveryTime} />,
        ]}
      />

      {/* Branch + Recipient */}
      <Row2
        left={<PField label="التسليم" value={header?.deliveryMethod} />}
        right={<PField label="مستلم الطلبية" value={header?.recipient} />}
      />
      {header?.deliveryAddress && (
        <div style={{ marginBottom: '1.5mm' }}>
          <PField label="عنوان التوصيل" value={header.deliveryAddress} />
        </div>
      )}
    </div>
  );
}

// ── Compact body: Cake ───────────────────────────────────────────────────────

function PrintCakeBody({ body }) {
  // Resolve addon IDs to their labels for print display
  const selectedAddons = Array.isArray(body?.addons) && body.addons.length > 0
    ? body.addons
        .map((id) => CAKE_ADDONS.find((a) => a.id === id)?.label)
        .filter(Boolean)
        .join('، ')
    : null;

  return (
    <div style={{ marginBottom: '1mm' }}>
      <Row2
        left={<PField label="الشكل" value={body?.cakeShape} />}
        right={<PField label="نوع القالب" value={body?.cakeType} />}
      />
      <Row2
        left={<PField label="النكهة" value={body?.cakeFlavor} />}
        right={<PField label="الحشوة" value={body?.cakeFilling} />}
      />
      <Row2
        left={<PField label="القياس" value={body?.cakeSize} dir="ltr" />}
        right={<PField label="عدد الأشخاص" value={body?.serves} dir="ltr" />}
      />
      <Row2
        left={<PField label="لون القالب" value={body?.cakeColor} />}
        right={<PField label="الكتابة على" value={body?.writeOn} />}
      />
      <Row2
        left={<PField label="حجم الصورة" value={body?.photoSize} />}
        right={<PField label="مصدر الصورة" value={body?.photoSource} />}
      />
      {/* Inscription — full width */}
      <div style={{ marginBottom: '1.5mm' }}>
        <PField label="الكتابة" value={body?.inscription} />
      </div>
      {(body?.cakeSideColor || body?.cakeTopColor || body?.age) && (
        <Row3
          cols={[
            <PField key="side" label="جنب القالب" value={body?.cakeSideColor} />,
            <PField key="top" label="وجه القالب" value={body?.cakeTopColor} />,
            <PField key="age" label="العمر" value={body?.age} dir="ltr" />,
          ]}
        />
      )}
      {/* Add-ons */}
      {selectedAddons && (
        <div style={{ marginBottom: '1.5mm' }}>
          <PField label="إضافات / اكسسوارات" value={selectedAddons} />
        </div>
      )}
      {body?.notes && (
        <div style={{ marginBottom: '1.5mm' }}>
          <PField label="ملاحظات" value={body.notes} isTextarea />
        </div>
      )}
      {/* Reference Photo */}
      {body?.referencePhoto && (
        <div style={{ marginBottom: '1.5mm', textAlign: 'center', border: '1px dashed #aaa', padding: '1mm', borderRadius: '4px' }}>
          <span className="pf-label" style={{ display: 'block', marginBottom: '1mm' }}>📸 صورة التصميم المرجعية</span>
          <img src={body.referencePhoto} alt="مرجع التصميم" style={{ maxHeight: '42mm', maxWidth: '100%', objectFit: 'contain', margin: '0 auto' }} />
        </div>
      )}
    </div>
  );
}

// ── Compact body: Chocolate (UNCONFIRMED) ────────────────────────────────────

function PrintChocolateBody({ body }) {
  return (
    <div style={{ marginBottom: '1mm' }}>
      <Row2
        left={<PField label="نوع الشوكولا" value={body?.chocolateType} />}
        right={<PField label="لون الورق" value={body?.wrappingMethod} />}
      />
      <Row2
        left={<PField label="اسم الشوكولا" value={body?.fillingType} />}
        right={<PField label="الكمية" value={describeChocolateQuantity(body?.fillingType, body?.chocolateType, body?.quantity)} />}
      />
      <div style={{ marginBottom: '1.5mm' }}>
        <PField label="المواصفات" value={body?.specifications} isTextarea />
      </div>
      <div style={{ marginBottom: '1.5mm' }}>
        <PField label="ملاحظات" value={body?.notes} isTextarea />
      </div>
    </div>
  );
}

// ── Compact body: Occasion ──────────────────────────────────────────────────

function PrintOccasionBody({ body }) {
  const basketDisplay = Array.isArray(body?.basketCount)
    ? body.basketCount.join('، ')
    : (body?.basketCount || '');

  const hasChocolate = body?.chocolateType || body?.chocolateFilling || body?.chocolateQuantity || body?.chocolateSource || body?.trayCount || body?.wrappingPaperColor;

  return (
    <div style={{ marginBottom: '1mm' }}>
      {body?.occasionKind && (
        <div style={{ marginBottom: '1.5mm' }}>
          <PField label="المناسبة" value={body.occasionKind} />
        </div>
      )}
      <Row2
        left={<PField label="نوع الضيافة" value={body?.hospitalityType} />}
        right={<PField label="الكمية" value={body?.quantity} dir="ltr" />}
      />
      <Row2
        left={<PField label="طريقة اللف" value={body?.wrappingMethod} />}
        right={<PField label="لون التغليف" value={body?.wrappingColor} />}
      />
      <Row2
        left={<PField label="لون الوردة" value={body?.flowerColor} />}
        right={<PField label="عدد السلال" value={basketDisplay} />}
      />
      <Row2
        left={<PField label="عدد المحارم" value={body?.tissueCount} dir="ltr" />}
        right={<PField label="عدد الوايبس" value={body?.napkinHolderCount} dir="ltr" />}
      />
      {hasChocolate && (
        <div style={{ marginTop: '1.5mm', paddingTop: '1.5mm', borderTop: '0.5px dashed #ccc' }}>
          <div className="pf-section-title" style={{ fontSize: '8pt', marginBottom: '1mm', color: '#4338ca' }}>تفاصيل الشوكولا:</div>
          <Row2
            left={<PField label="نوع الشوكولا" value={body?.chocolateType} />}
            right={<PField label="الحشوة" value={body?.chocolateFilling} />}
          />
          <Row2
            left={<PField label="كمية الشوكولا" value={describeChocolateQuantity(body?.chocolateFilling, body?.chocolateType, body?.chocolateQuantity)} />}
            right={<PField label="مصدر الشوكولا" value={body?.chocolateSource} />}
          />
          <Row2
            left={<PField label="عدد الصواني" value={body?.trayCount} dir="ltr" />}
            right={<PField label="لون ورق اللف" value={body?.wrappingPaperColor} />}
          />
        </div>
      )}
      {body?.specifications && (
        <div style={{ marginBottom: '1.5mm', marginTop: '1mm' }}>
          <PField label="المواصفات" value={body.specifications} isTextarea />
        </div>
      )}
      {body?.notes && (
        <div style={{ marginBottom: '1.5mm' }}>
          <PField label="ملاحظات" value={body.notes} isTextarea />
        </div>
      )}
    </div>
  );
}

// ── Compact body: Simple ────────────────────────────────────────────────────

function PrintSimpleBody({ body }) {
  if (Array.isArray(body?.items) && body.items.length > 0) {
    return (
      <div style={{ marginBottom: '1mm' }}>
        {body.items.map((item, idx) => (
          <div key={idx} style={{ marginBottom: '1.5mm', paddingBottom: idx < body.items.length - 1 ? '1.5mm' : '0', borderBottom: idx < body.items.length - 1 ? '0.5px dashed #eee' : 'none' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '2mm', marginBottom: '1mm' }}>
              <PField label={idx === 0 ? "الصنف" : undefined} value={item.itemName} />
              <PField label={idx === 0 ? "العدد" : undefined} value={item.pieces ? `${item.pieces} ${item.unit === 'دزينة' ? 'دزينة' : 'حبة'}` : ''} />
              <PField label={idx === 0 ? "الوزن بالكيلو" : undefined} value={item.weight} dir="ltr" />
            </div>
            {item.notes && (
              <div style={{ marginBottom: '1mm' }}>
                <PField label="ملاحظات الصنف" value={item.notes} />
              </div>
            )}
          </div>
        ))}
        {body.notes && (
          <div style={{ marginBottom: '1.5mm' }}>
            <PField label="ملاحظات عامة" value={body.notes} isTextarea />
          </div>
        )}
      </div>
    );
  }

  // Fallback for legacy single-item simple orders
  const pieces = parseInt(body?.pieces, 10) || 0;
  const ratio = CHOCOLATE_PIECES_PER_KILO[body?.chocolateName];
  const weightDisplay = body?.weight || (pieces > 0 && ratio ? (pieces / ratio).toFixed(3) + ' كغ' : '');

  return (
    <div style={{ marginBottom: '1mm' }}>
      <Row2
        left={<PField label="اسم الصنف" value={body?.itemName} />}
        right={body?.chocolateName ? <PField label="اسم الشوكولا" value={body?.chocolateName} /> : <div />}
      />
      <Row2
        left={<PField label="عدد الحبات" value={body?.pieces} dir="ltr" />}
        right={<PField label="الوزن بالكيلو" value={weightDisplay} dir="ltr" />}
      />
      {body?.notes && (
        <div style={{ marginBottom: '1.5mm' }}>
          <PField label="ملاحظات" value={body.notes} isTextarea />
        </div>
      )}
    </div>
  );
}

// ── Compact footer: showroom ─────────────────────────────────────────────────

function PrintFooterShowroom({ footer }) {
  const depositLabel = footer?.depositPaid
    ? `✓ عربون مطلوب — $${footer?.depositAmount || ''}`
    : '☐ عربون مطلوب';

  return (
    <div style={{ borderTop: '1px solid #ccc', paddingTop: '2mm', marginTop: '1mm' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '3mm', alignItems: 'flex-end' }}>
        <PField label="السعر الإجمالي" value={footer?.price ? `$${footer.price}` : ''} dir="ltr" />
        {/* Deposit checkbox display */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingBottom: '1mm' }}>
          <span className="pf-label" style={{ fontWeight: 'bold' }}>{depositLabel}</span>
          {footer?.depositPaid && footer?.depositAmount && (
            <div className="pf-input" dir="ltr" style={{ width: '22mm', textAlign: 'center', fontWeight: 'bold' }}>
              ${footer.depositAmount}
            </div>
          )}
        </div>
        <div>
          <PField label="المتبقي (عند التسليم لدى الكاشير)" value={footer?.remaining ? `$${footer.remaining}` : ''} dir="ltr" />
        </div>
      </div>
      {footer?.depositPaid && (
        <div style={{ marginTop: '2mm', padding: '1.5mm', border: '1px solid #d97706', backgroundColor: '#fffbeb', borderRadius: '4px', fontSize: '7.5pt', color: '#78350f', textAlign: 'center', fontWeight: 'bold' }}>
          ℹ️ تنويه: يرجى التوجه إلى الصندوق (الكاشير) لتسديد العربون المُقَرَّر (${footer?.depositAmount || '0'}) وتأكيد تثبيت الطلبية. المبلغ المتبقي عند التسليم النهائي: ${footer?.remaining || '0'}.
        </div>
      )}
    </div>
  );
}

// ── Compact footer: factory (blank sketch box) ───────────────────────────────

function PrintFooterFactory() {
  return (
    <div style={{ borderTop: '1px solid #ccc', paddingTop: '2mm', marginTop: '1mm' }}>
      {/* Blank dashed box — same height as showroom footer, for handwritten sketches */}
      <div className="pf-factory-box" aria-label="مساحة رسم للمصنع" />
    </div>
  );
}

// ── Body component map ────────────────────────────────────────────────────────

const PRINT_BODY_MAP = {
  cake:      PrintCakeBody,
  chocolate: PrintChocolateBody,
  occasion:  PrintOccasionBody,
  simple:    PrintSimpleBody,
};

const ORDER_TYPE_LABELS = {
  cake:      'طلب كيك',
  chocolate: 'طلب شوكولا',
  occasion:  'طلب مناسبة',
  simple:    'طلب بسيط',
};

// ── Single print page ────────────────────────────────────────────────────────

function PrintPage({ order, variant }) {
  const { id, header, footer, items, orderType, body } = order;
  const isFactory = variant === 'factory';

  return (
    <section
      className={`print-page ${isFactory ? 'print-page-break' : ''}`}
      dir="rtl"
      style={{
        /* Explicit A5 usable dimensions — guarantees correct sizing on
           iOS Safari and Android Chrome which may not apply @page to
           the element layout in the same way as desktop browsers.
           132mm wide (148 - 2×8mm margins), auto height → fills page. */
        width: '132mm',
        minHeight: '194mm',
        background: '#fff',
        fontFamily: "'Cairo', Arial, sans-serif",
        fontSize: '8pt',
        color: '#000',
        padding: 0,
        margin: '0 auto',
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {/* Copy watermark */}
      <div className="pf-copy-label">
        {isFactory ? '[ نسخة المصنع ]' : '[ نسخة الشوروم ]'}
      </div>

      {/* Header */}
      <PrintHeader id={id} title={receiptTitle(order)} header={header} createdAt={order?.createdAt} />

      {/* Divider */}
      <div style={{ borderTop: '0.5px solid #ccc', marginBottom: '1.5mm' }} />

      {/* Body / Cart Items */}
      {Array.isArray(items) && items.length > 0 ? (
        items.map((item, idx) => {
          const ItemBody = PRINT_BODY_MAP[item.orderType] || PrintCakeBody;
          return (
            <div key={idx} style={{ marginBottom: '1.5mm', paddingBottom: '1.5mm', borderBottom: idx < items.length - 1 ? '1px dashed #ccc' : 'none' }}>
              <div className="pf-section-title">
                صنف {idx + 1}: {ORDER_TYPE_LABELS[item.orderType]}
                {/* Item price on the showroom copy only; the factory copy has no prices */}
                {!isFactory && (item.priceUSD || item.priceLBP) && ' — '}
                {!isFactory && (item.priceUSD || item.priceLBP) && (
                  <span dir="ltr" style={{ fontWeight: 'normal' }}>
                    {item.priceUSD ? `$${Number(item.priceUSD).toLocaleString('en-US')}` : ''}
                    {item.priceUSD && item.priceLBP ? ' / ' : ''}
                    {item.priceLBP ? `${Number(item.priceLBP).toLocaleString('en-US')} L.L` : ''}
                  </span>
                )}
              </div>
              <ItemBody body={item.body} />
            </div>
          );
        })
      ) : (
        <>
          <div className="pf-section-title">{ORDER_TYPE_LABELS[orderType]}</div>
          {(() => {
            const SingleBody = PRINT_BODY_MAP[orderType] || PrintCakeBody;
            return <SingleBody body={body} />;
          })()}
        </>
      )}

      {/* Footer */}
      {isFactory
        ? <PrintFooterFactory />
        : <PrintFooterShowroom footer={footer} />
      }
    </section>
  );
}

// ── Main export ──────────────────────────────────────────────────────────────

/**
 * PrintLayout renders two A5 pages when window.print() is triggered.
 * Hidden on screen; shown only via @media print.
 *
 * Props:
 *   order       {Object|null}  Saved order object — null = render nothing
 *   currentUser {Object}       Not used in print DOM (kept for API consistency)
 */
export default function PrintLayout({ order }) {
  if (!order) return null;

  return (
    <div className="print-container">
      <PrintPage order={order} variant="showroom" />
      <PrintPage order={order} variant="factory" />
    </div>
  );
}
