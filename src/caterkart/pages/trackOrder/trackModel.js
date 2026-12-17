/**
 * Everything the tracking screens need to know about an order, derived once.
 *
 * The Figma set (272:25424 / 25696 / 25923 / 26127) is four pages, but it is
 * really one page with two axes: WHAT was ordered (meal boxes, a group order
 * across restaurants, an Instamart run) and HOW FAR along it is. Rather than
 * four components that drift, each screen reads the shape this module returns.
 *
 * Stages are deliberately a list, not a status string: the timeline needs to
 * know which steps exist for this kind of order, which are done, which one is
 * live, and when each happened.
 */

const inner = (o) => o?.order || o || {};

export const num = (v) => {
  const n = Number(String(v ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
};
export const inr = (n) =>
  `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const at = (raw) => {
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
};
/**
 * "1:20 PM".
 *
 * en-IN renders the meridiem lowercase ("1:20 pm"); every frame sets it in
 * caps, and a lowercase "am" beside a 44px numeral reads as a typo, so it is
 * upper-cased here rather than at each of the dozen call sites.
 */
export const timeOf = (raw) =>
  at(raw)
    ?.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })
    .replace(/\b(am|pm)\b/i, (m) => m.toUpperCase()) ?? '';
export const dayOf = (raw) =>
  at(raw)?.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) ?? '';
/** "Nov 2026" — the floor of a history, not a date in it. */
export const monthShortOf = (raw) =>
  at(raw)?.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) ?? '';
export const dayTimeOf = (raw) => {
  const d = at(raw);
  if (!d) return '';
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return `${sameDay ? 'Today' : dayOf(raw)}, ${timeOf(raw)}`;
};

/** mealbox | group | instamart — what the customer actually bought. */
export const kindOf = (o) => {
  const t = String(inner(o).mealType || o?.kind || '').toLowerCase();
  if (t === 'instamart') return 'instamart';
  if (t === 'group' || t === 'celebration') return 'group';
  return 'mealbox';
};

export const KIND_LABEL = { mealbox: 'Meal Boxes', group: 'Group Ordering', instamart: 'Instamart' };

export const statusOf = (o) => String(o?.status || inner(o).status || 'new').toLowerCase();

/** Terminal states never appear under "Ongoing". */
export const isPast = (o) => ['delivered', 'cancelled', 'closed'].includes(statusOf(o));
export const isCancelled = (o) => statusOf(o) === 'cancelled';

export const orderRefOf = (o) => {
  const id = inner(o).orderNumber || o?._id || '';
  const tag = { mealbox: 'MB', group: 'GO', instamart: 'IM' }[kindOf(o)];
  return id ? `#CK-${tag}-${String(id).slice(-5).toUpperCase()}` : '—';
};

export const guestsOf = (o) => Number(inner(o).people || 0) || 0;
export const totalOf = (o) => {
  const p = inner(o).price || o?.price || {};
  return num(p._numeric?.finalPrice ?? p.finalPrice);
};
export const paidOf = (o) => num(o?.paidAmount);
export const addressOf = (o) => {
  const c = inner(o).customerData || {};
  return [c.name, [c.address, c.area, c.pincode].filter(Boolean).join(', ')]
    .filter(Boolean)
    .join(' · ');
};
export const vendorsOf = (o) => {
  const oi = inner(o);
  const list = Array.isArray(oi.vendors) ? oi.vendors : oi.vendor ? [oi.vendor] : [];
  return [...new Set(list.filter(Boolean))];
};
export const packagingOf = (o) => inner(o).eventType || 'Standard packaging';
export const placedAtOf = (o) => o?.createdAt || o?.createdDate || inner(o).date;
export const dueAtOf = (o) => inner(o).date || o?.date;

/**
 * The timeline. Each kind names its own steps because the work genuinely
 * differs — a meal box is cooked and packed, an Instamart run is picked off a
 * shelf — and a shared vocabulary would describe neither honestly.
 */
const STEPS = {
  mealbox: [
    ['placed', 'Order placed', "We've received your order."],
    ['confirmed', 'Order confirmed', 'Vendors accepted your order.'],
    ['preparing', 'Preparing your order', 'Your meal boxes are being cooked.'],
    ['packed', 'Packed & ready for pickup', 'Boxes sealed in {packaging}.'],
    ['out', 'Out for delivery', 'On the way to your venue.'],
    ['delivered', 'Delivered', 'Enjoy your event!'],
  ],
  group: [
    ['placed', 'Order placed', "We've received your group order."],
    ['confirmed', 'Restaurants confirmed', 'All restaurants accepted.'],
    ['preparing', 'Preparing your order', 'Kitchens prepared your dishes.'],
    ['packed', 'Ready for pickup', 'Packed for staggered handoff.'],
    ['out', 'Out for delivery', 'Orders are timed to arrive together.'],
    ['delivered', 'Delivered', 'Enjoy your feast!'],
  ],
  instamart: [
    ['placed', 'Order placed', 'Instamart order received.'],
    ['confirmed', 'Order confirmed', 'Store confirmed item availability.'],
    ['packing', 'Packing your items', 'Picking and sealing your items.'],
    ['out', 'Out for delivery', 'Arriving ~15 min before your food.'],
    ['delivered', 'Delivered', 'Handed over at your doorstep.'],
  ],
};

/** Which step a stored status corresponds to, per kind. */
const STATUS_STEP = {
  new: 'placed',
  quoted: 'placed',
  contacted: 'placed',
  confirmed: 'confirmed',
  'advance paid': 'confirmed',
  'payment done': 'preparing',
  preparing: 'preparing',
  packing: 'packing',
  packed: 'packed',
  'out for delivery': 'out',
  delivered: 'delivered',
};

export function timelineOf(o) {
  const kind = kindOf(o);
  const steps = STEPS[kind] || STEPS.mealbox;
  const packaging = packagingOf(o).toLowerCase();
  const wanted = STATUS_STEP[statusOf(o)] || 'placed';
  // `packing` only exists for Instamart; a meal box in that state is preparing.
  const currentKey = steps.some(([k]) => k === wanted)
    ? wanted
    : wanted === 'packing'
      ? 'preparing'
      : 'placed';
  const currentIdx = steps.findIndex(([k]) => k === currentKey);

  // Timestamps: the two we genuinely know are when it was placed and, once
  // delivered, when that happened. The rest are left blank rather than
  // invented — a made-up "12:56 PM" on a step that never reported is worse
  // than no time at all.
  const placedAt = placedAtOf(o);

  // A finished order has no step "in progress" — the last one is done like the
  // rest. A cancelled one stopped where it stopped: what it reached is done,
  // but nothing is running, so nothing is live either.
  const finished = statusOf(o) === 'delivered';
  const stopped = isCancelled(o);
  return steps.map(([key, title, body], i) => ({
    key,
    title,
    body: body.replace('{packaging}', packaging),
    state: finished || i < currentIdx ? 'done' : i === currentIdx ? (stopped ? 'done' : 'live') : 'idle',
    at: key === 'placed' ? placedAt : key === 'delivered' && isPast(o) ? dueAtOf(o) : null,
  }));
}

/** The big line at the top of the detail page and the list row. */
export function headlineOf(o) {
  const t = timelineOf(o);
  const live = t.find((s) => s.state === 'live') || t[t.length - 1];
  if (isCancelled(o)) return { label: 'Cancelled', body: 'This order was cancelled.', tone: 'idle' };
  if (statusOf(o) === 'delivered')
    return { label: 'Delivered', body: live.body, tone: 'done' };
  return { label: live.title, body: live.body, tone: 'live' };
}

/** 0–1, for the segmented bar on the status card and the list row. */
export function progressOf(o) {
  const t = timelineOf(o);
  const done = t.filter((s) => s.state === 'done').length;
  return { done, live: t.findIndex((s) => s.state === 'live') >= 0 ? 1 : 0, total: t.length };
}

/**
 * The bill, from the breakdown checkout stored rather than a guess.
 *
 * `price._numeric` carries every component — food, discounts, service and the
 * two fees — so the rail can show the same arithmetic the customer agreed to.
 * Older orders predate `_numeric`; those fall back to the total alone, and the
 * rows they cannot substantiate are simply not rendered.
 *
 * No tax row: the partner kitchen is the supplier and bills the customer
 * itself, so GST on the food is the kitchen's to charge and show. Orders
 * written before that change still carry a `gst` component — it is deliberately
 * not read back out here.
 */
export function billOf(o) {
  const p = inner(o).price || o?.price || {};
  const n = p._numeric || {};
  const has = Object.keys(n).length > 0;
  const food = num(n.totalFoodPrice);
  const discount = num(n.foodDiscount) + num(n.carrierDiscount) + num(n.serviceDiscount);
  const service = num(n.serviceCharge);
  const fees = num(n.platformFee) + num(n.deliveryFee);
  return {
    detailed: has,
    food,
    service,
    discount,
    fees,
    total: totalOf(o),
  };
}

/**
 * "NOVEMBER 2026" — the Past tab groups its cards by the month they were
 * placed in (Figma 505:18766), so the list reads as a history rather than one
 * undifferentiated run of cards.
 */
export const monthLabelOf = (raw) => {
  const d = at(raw);
  return d
    ? d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }).toUpperCase()
    : '';
};

/**
 * "in ~25 mins" — the relative half of the arrival time.
 *
 * Only for something genuinely imminent: beyond a couple of hours "in ~340
 * mins" is noise, and anything already past its slot gets nothing rather than
 * a negative countdown. The caller treats '' as "just print the clock time".
 */
export function etaOf(o) {
  const d = at(dueAtOf(o));
  if (!d || isPast(o)) return '';
  const mins = Math.round((d.getTime() - Date.now()) / 60000);
  if (mins <= 0 || mins > 120) return '';
  return `in ~${mins < 5 ? 5 : Math.round(mins / 5) * 5} mins`;
}

/**
 * The status pill on a card and at the top of the detail page.
 *
 * `tone` names the palette rather than the colour so the three product lines
 * can share one chip: Instamart's "Packing" is purple because the service is,
 * not because packing is a different kind of state.
 */
export function statusChipOf(o) {
  if (isCancelled(o)) return { label: 'Cancelled', tone: 'stop' };
  if (statusOf(o) === 'delivered') return { label: 'Delivered ✓', tone: 'done' };
  const step = timelineOf(o).find((s) => s.state === 'live');
  // The chip gets the short step name: "Packing", not "Packing your items".
  // The long form is the heading's job, and at chip size it wrapped.
  return { label: SHORT_STEP[step?.key] || step?.title || 'In progress', tone: 'live' };
}

/**
 * Step titles shortened to chip and grid width. The timeline says "Preparing
 * your order"; a pill says "Preparing" and means the same thing.
 */
export const SHORT_STEP = {
  placed: 'Placed',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  packing: 'Packing',
  packed: 'Packed',
  out: 'Out for delivery',
  delivered: 'Delivered',
};

/**
 * Who is bringing it, when the order says so.
 *
 * Returned only when the payload actually carries a partner — the frame shows
 * a named rider with a Call button, and inventing one would promise a number
 * that does not ring. No partner, no tile.
 */
export function partnerOf(o) {
  const p = inner(o).deliveryPartner || o?.deliveryPartner;
  if (!p || !p.name) return null;
  return { name: String(p.name), vehicle: p.vehicle || '', phone: p.phone || '' };
}
