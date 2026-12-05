import React, { useMemo } from "react";
import { ItemMark, comboContentsLabel, dietOf, groupOrderItems } from "../../utils/orderItems";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import Seo from "../../../components/Seo";
import CaterBoxHeader from "../../components/caterboxHeader";
import OccasionAmbience from "../../components/occasionAmbience";
import {
  IconCalendar,
  IconUsers,
  IconUtensils,
  IconMapPin,
  IconArrowRight,
} from "../../../components/icons/Icons";

// =====================================================
// Order placed — Figma 5:273.
//
// A page rather than the modal it replaced. The frame is a full screen: hero
// band, a summary card that overlaps it, actions and a support note — and it
// is the receipt a customer screenshots, so the detail (order id, menu, total)
// has to survive being looked at later, which a dismissible dialog does not.
//
// Everything it renders arrives through router state from the checkout. There
// is deliberately no fetch here: the order was just created and the response is
// in hand, so refetching would only add a spinner to a page whose whole job is
// to feel finished. A direct visit with no state has nothing to show and is
// sent to the tracker instead.
// =====================================================

/** A box glyph for the packaging tile — the shared set has no equivalent. */
const IconBox = ({ size = 18, className = "" }) => (
  <svg
    width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    className={className} aria-hidden="true"
  >
    <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z" />
    <path d="M3 7.5 12 12l9-4.5M12 12v9" />
  </svg>
);

/* ── Formatting ───────────────────────────────────────────────────────────
 * The order blob is assembled across several screens and reaches here with
 * loose types — prices as "₹1,234" strings or numbers, dates as ISO or not.
 * These coerce rather than assume.
 */

const rupees = (value) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  const text = String(value ?? "").trim();
  return text.startsWith("₹") ? text : text ? `₹${text}` : "₹0.00";
};

const rupeesShort = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n === 0) return "";
  return `₹${n.toLocaleString("en-IN")}`;
};

/** "Fri, 4 Dec 2026 · 9:00 AM" — drops the time when the value carries none. */
const formatEventDate = (value) => {
  if (!value) return "To be confirmed";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const day = d.toLocaleDateString("en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
  });
  const hasTime = d.getHours() || d.getMinutes();
  if (!hasTime) return day;
  return `${day} · ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
};

/**
 * The customer-facing order number.
 *
 * Mongo hands back a 24-char ObjectId, which is not something anyone reads out
 * on a phone call. Ops already label orders `orderNumber` where one exists, so
 * prefer it and fall back to the last five of the id — short enough to quote,
 * and unique enough to find the row.
 */
const orderReference = (saved) => {
  const explicit = saved?.order?.orderNumber || saved?.orderNumber;
  if (explicit) return `CK-${String(explicit).replace(/^CK-/i, "")}`;
  const id = String(saved?._id || "");
  return id ? `CK-${id.slice(-5).toUpperCase()}` : "CK-PENDING";
};

const MEAL_LABELS = { caterbox: "CaterBox (boxed catering)", buffet: "Buffet catering" };

/* ── Pieces ─────────────────────────────────────────────────────────────── */

/** One of the four peach tiles: 36px white icon circle, eyebrow, value. */
const Tile = ({ icon, label, value }) => (
  <div className="flex min-h-[58px] items-center gap-3 rounded-2xl bg-ck-ocTile px-3.5 py-2.5">
    <span className="grid h-9 w-9 min-w-[36px] place-items-center rounded-full bg-white text-ck-planOrange shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
      {icon}
    </span>
    <div className="min-w-0">
      <div className="text-[11px] font-bold uppercase leading-5 tracking-[0.44px] text-ck-ocLabel">
        {label}
      </div>
      <div className="truncate text-sm font-bold leading-5 text-ck-planInk">{value}</div>
    </div>
  </div>
);

/**
 * A menu line: the box, then what is inside it and what was added to it.
 *
 * The mark is read from the line's own diet track rather than assumed — a
 * non-veg box and the add-ons riding on it are red, which is a labelling
 * requirement and not a style choice.
 */
const MenuRow = ({ item, contents, children = [] }) => (
  <div className="flex flex-col gap-1 py-1">
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5">
          <ItemMark item={item} size={16} />
        </span>
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-[15px] font-semibold leading-5 text-ck-planInk">
              {item.name}
            </span>
            {dietOf(item) === null && (
              <span className="shrink-0 rounded-full bg-ck-ocPeach px-2 py-0.5 text-[10px] font-bold uppercase leading-5 tracking-[0.5px] text-ck-ocInkOr">
                Add-on
              </span>
            )}
            {item.quantity > 0 && (
              <span className="shrink-0 text-[13px] leading-5 text-ck-ocLabel">
                × {item.quantity}
              </span>
            )}
          </div>
          {(contents || children.length > 0) && (
            <div className="mt-0.5 flex flex-col gap-0.5">
              {contents && (
                <p className="text-[12px] leading-[17px] text-ck-ocLabel">{contents}</p>
              )}
              {children.map((c) => (
                <p key={c.id} className="text-[12px] leading-[17px] text-ck-ocLabel">
                  + {c.name}
                  {c.quantity > 0 && ` × ${c.quantity}`}
                  {c.price ? ` · ${c.price}` : ''}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
      {item.price && (
        <span className="shrink-0 text-[15px] font-bold leading-5 tracking-[-0.375px] text-ck-planInk">
          {item.price}
        </span>
      )}
    </div>
  </div>
);

/**
 * The confetti on the hero band.
 *
 * Positions are from the frame, but expressed as percentages so they stay
 * spread across the band at any width instead of clustering at the left edge
 * the way the design's fixed pixel offsets would below 1280px.
 */
const FLECKS = [
  { left: "4%", top: "18px", w: 20, h: 10, rot: 45, cream: true },
  { left: "9%", top: "63px", w: 12, h: 12, rot: -12 },
  { left: "3%", top: "96px", w: 24, h: 8, rot: 0, cream: true },
  { left: "13%", top: "47px", w: 10, h: 20, rot: -45 },
  { left: "5%", bottom: "78px", w: 16, h: 8, rot: 12, cream: true },
  { left: "11%", bottom: "40px", w: 24, h: 12, rot: 0 },
  { right: "5%", top: "25px", w: 24, h: 10, rot: -45, cream: true },
  { right: "10%", top: "79px", w: 14, h: 14, rot: 12 },
  { right: "4%", top: "112px", w: 20, h: 8, rot: 0, cream: true },
  { right: "15%", top: "56px", w: 12, h: 24, rot: 0 },
  { right: "6%", bottom: "96px", w: 16, h: 8, rot: 0, cream: true },
  { right: "12%", bottom: "32px", w: 20, h: 10, rot: 0 },
];

/**
 * A one-shot burst over the success badge, on arrival only.
 *
 * Distinct from the static flecks on the hero behind it: this fires once and
 * clears, because it marks the moment the order landed. Seeded from a fixed
 * table rather than Math.random so a re-render cannot reshuffle it mid-flight,
 * and hidden outright under prefers-reduced-motion — a burst of moving
 * confetti is exactly what that setting exists to stop.
 */
const BURST = [
  { x: -120, d: 0,    c: 'bg-white',        w: 8,  h: 14 },
  { x:  -82, d: 90,   c: 'bg-ck-ocFleck',   w: 10, h: 10 },
  { x:  -44, d: 40,   c: 'bg-white',        w: 7,  h: 16 },
  { x:  -16, d: 150,  c: 'bg-ck-ocPeach',   w: 9,  h: 9 },
  { x:   16, d: 60,   c: 'bg-white',        w: 8,  h: 15 },
  { x:   48, d: 180,  c: 'bg-ck-ocFleck',   w: 11, h: 11 },
  { x:   86, d: 30,   c: 'bg-white',        w: 7,  h: 13 },
  { x:  124, d: 120,  c: 'bg-ck-ocPeach',   w: 9,  h: 14 },
];

const ConfettiBurst = () => (
  <div
    className="pointer-events-none absolute left-1/2 top-24 hidden h-0 w-0 motion-safe:block"
    aria-hidden="true"
  >
    {BURST.map((f, i) => (
      <span
        key={i}
        className={`absolute rounded-[2px] ${f.c} animate-confetti`}
        style={{
          left: f.x,
          width: f.w,
          height: f.h,
          animationDelay: `${f.d}ms`,
          transform: `rotate(${(i * 37) % 180}deg)`,
        }}
      />
    ))}
  </div>
);

const Confetti = () => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-15" aria-hidden="true">
    {FLECKS.map((f, i) => (
      <span
        key={i}
        className={`absolute rounded-full ${f.cream ? "bg-white" : "bg-ck-ocFleck"}`}
        style={{
          left: f.left, right: f.right, top: f.top, bottom: f.bottom,
          width: f.w, height: f.h,
          transform: f.rot ? `rotate(${f.rot}deg)` : undefined,
        }}
      />
    ))}
  </div>
);

/* ── Page ───────────────────────────────────────────────────────────────── */

export default function OrderConfirmed() {
  const navigate = useNavigate();
  const { state } = useLocation();

  const saved = state?.saved || null;
  const order = state?.orderData || saved?.order || null;
  const customer = state?.customerData || order?.customerData || {};
  // Carried separately from checkout: order.eventType is the packaging
  // choice on the CaterBox path, not the occasion.
  const occasionFromState = state?.occasion || null;

  const model = useMemo(() => {
    if (!order) return null;

    const menu = Array.isArray(order.menu_sections) ? order.menu_sections : [];
    const services = Array.isArray(order.services) ? order.services : [];

    return {
      reference: orderReference(saved),
      eventDate: formatEventDate(order.date),
      guests: Number(order.people || 0) || "—",
      mealType: MEAL_LABELS[order.mealType] || order.mealType || "Catering",
      // For CaterBox the checkout stores the packaging choice in `eventType`
      // (see buildOrderData) — for buffet that field really is the event type,
      // so only the boxed flow can label this tile honestly.
      packaging: order.mealType === "caterbox"
        ? order.eventType || "Standard packaging"
        : order.eventType || "—",
      items: [
        ...menu.map((m) => ({
          id: m.id,
          key: `m-${m.id}`,
          name: m.name,
          quantity: Number(m.quantity || 0),
          price: rupeesShort(m.discountedPrice ?? m.price),
          // Saved with the line since the checkout change; absent on orders
          // filed before it, which simply fall back to the old behaviour.
          veg: m.veg,
          dietTrack: m.dietTrack,
          isAddOn: !!m.isAddOn,
          isCombo: !!m.isCombo,
          comboItems: m.comboItems,
          comboCommon: m.comboCommon,
        })),
        ...services.map((s, i) => ({
          id: s.id || `svc-${i}`,
          key: `s-${s.id || i}`,
          name: s.title,
          quantity: Number(order.people || 0),
          price: rupeesShort(s.price),
          isAddOn: true,
        })),
      ],
      address: [customer.address, customer.area, customer.pincode]
        .map((part) => String(part || "").trim())
        .filter(Boolean)
        .join(", "),
      total: rupees(order.price?._numeric?.finalPrice ?? order.price?.finalPrice),
    };
  }, [order, saved, customer]);

  // Reached by typing the URL, or after a refresh: there is no order in hand to
  // show, and inventing one would be worse than sending them somewhere useful.
  if (!model) return <Navigate to="/caterbox/track" replace />;

  return (
    <div className="min-h-screen bg-ck-cream">
      <Seo
        title="Order placed"
        description="Your CaterKart catering order has been confirmed."
        path="/caterbox/order-confirmed"
        noindex
      />

      <CaterBoxHeader backTo="/" backLabel="Home" trail="Order confirmed" note={null} />

      {/*
        ── Hero band ──
        Sizes here and in the card below are trimmed so the whole
        confirmation — hero, summary and both actions — lands in one laptop
        viewport. Same layout as before; only paddings, type sizes and the
        band height changed.
      */}
      <section className="relative flex min-h-[246px] flex-col items-center overflow-hidden bg-[linear-gradient(164deg,theme(colors.ck.planOrange)_0%,theme(colors.ck.ocHeroEnd)_100%)] px-4 pb-24 pt-5">
        <Confetti />
        <ConfettiBurst />

        <div className="relative flex max-w-[800px] flex-col items-center">
          <div className="relative pb-3">
            {/* A soft halo, not an outline. At `blur-[1px]` this rendered as a
                hard pale ring a few pixels off the circle — it read as a
                mis-drawn border rather than a glow. A real blur over a wider
                inset does what it was for. */}
            <span
              className="absolute -inset-5 rounded-full bg-white/30 blur-xl"
              aria-hidden="true"
            />
            <span className="relative grid h-[72px] w-[72px] animate-pop place-items-center rounded-full bg-white shadow-[0_8px_15px_rgba(56,47,43,0.18)]">
              <svg
                width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"
                className="text-ck-ocInkOr" aria-hidden="true"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </span>
          </div>

          <h1 className="pb-2 text-center text-[28px] font-extrabold leading-tight tracking-[-0.78px] text-ck-planInk drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)] sm:text-[34px] lg:text-[40px] lg:leading-[46px]">
            Your order has been placed! 🎉
          </h1>
          <p className="mt-1 max-w-[620px] rounded-2xl bg-white/45 px-5 py-2.5 text-center text-[15px] font-semibold leading-[22px] text-ck-planInk shadow-[0_2px_8px_rgba(56,47,43,0.08)] ring-1 ring-white/60">
            Our team will call you shortly to confirm the details and help with
            anything you need.
          </p>
        </div>
      </section>

      {/* ── Summary card, lifted 64px into the hero ── */}
      {/*
        `relative z-10` is load-bearing, not decoration. The hero above is
        position:relative, and a positioned element paints above a LATER
        sibling that is not positioned — so the card's -mt-16 overlap was
        rendering *behind* the gradient instead of lifting out of it.
      */}
      <OccasionAmbience occasion={occasionFromState} />

      <div className="relative z-10 mx-auto flex max-w-[1152px] flex-col items-center px-4 pb-4">
        <div className="-mt-16 w-full max-w-[720px] overflow-hidden rounded-3xl bg-white shadow-[0_16px_48px_rgba(56,47,43,0.12)]">
          <div className="flex flex-col gap-3.5 px-5 pb-3.5 pt-5 sm:px-8">
            <div>
              <div className="text-xs font-bold uppercase leading-5 tracking-[0.72px] text-ck-ocLabel">
                Order ID
              </div>
              <div className="text-[24px] font-extrabold leading-[30px] tracking-[-0.7px] text-ck-planInk">
                {model.reference}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Tile icon={<IconCalendar size={16} />} label="Event date & time" value={model.eventDate} />
              <Tile icon={<IconUsers size={16} />} label="Guests" value={model.guests} />
              <Tile icon={<IconUtensils size={16} />} label="Meal type" value={model.mealType} />
              <Tile icon={<IconBox size={16} />} label="Packaging" value={model.packaging} />
            </div>

            {model.items.length > 0 && (
              <div className="flex max-h-[176px] flex-col gap-2 overflow-y-auto border-y border-ck-ocHair py-3">
                {groupOrderItems(model.items).map(({ item, children }) => (
                  <MenuRow
                    key={item.key || item.id}
                    item={item}
                    contents={comboContentsLabel(item)}
                    children={children}
                  />
                ))}
              </div>
            )}

            {model.address && (
              <div className="flex flex-col gap-1.5">
                <div className="text-xs font-bold uppercase leading-5 tracking-[0.72px] text-ck-ocLabel">
                  Delivery address
                </div>
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 shrink-0 text-ck-planOrange">
                    <IconMapPin size={14} />
                  </span>
                  <span className="text-[15px] font-bold leading-[20.63px] text-ck-planInk">
                    {model.address}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Bleeds to the card edges; the card's overflow-hidden rounds it. */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 bg-ck-planInk px-5 py-3.5 sm:px-8">
            <div>
              <div className="text-base leading-5 text-ck-ocOnDark">Total payable</div>
              <div className="text-xs leading-5 text-ck-ocOnDarkMu">Taxes &amp; delivery included</div>
            </div>
            <div className="text-[28px] font-extrabold leading-9 tracking-[-0.8px] text-ck-planOrange sm:text-[32px]">
              {model.total}
            </div>
          </div>
        </div>

        <div className="flex w-full max-w-[720px] flex-col items-center gap-3 pt-5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => navigate("/caterbox/track")}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ck-planOrange text-[17px] font-bold text-ck-planInk shadow-[0_8px_24px_-4px_rgba(233,134,57,0.4)] transition hover:brightness-105 sm:w-[260px]"
          >
            View Order Details
            <IconArrowRight size={14} />
          </button>
          <Link
            to="/"
            className="inline-flex h-12 w-full items-center justify-center rounded-full bg-ck-ocPeach text-base font-bold text-ck-ocInkOr transition hover:brightness-95 sm:w-[260px]"
          >
            Back to Home
          </Link>
        </div>

      </div>
    </div>
  );
}
