import React, { useRef, useState, useCallback, useEffect } from "react";
import { ButtonSpinner } from "../../components/skeleton";
import { useLocation, useNavigate } from "react-router-dom";
import Seo from "../../../components/Seo";
import CaterBoxHeader from "../../components/caterboxHeader";
import { OCCASIONS } from "../../data/occasions";
import { IconMinus, IconPlus } from "../../../components/icons/Icons";
import box3Img from "../../assets/box3.png";
import box8Img from "../../assets/box8.png";
import icCaret from "../../assets/configure/occasion-caret.svg";
import icMinus from "../../assets/configure/minus.svg";
import icPlus from "../../assets/configure/plus.svg";
import icGuestsHint from "../../assets/configure/guests-hint.svg";
import icPausedNote from "../../assets/configure/paused-note.svg";
import icSubscription from "../../assets/configure/subscription.svg";
import icSummary from "../../assets/configure/summary-receipt.svg";
import icFeeNote from "../../assets/configure/fee-note.svg";
import { checkServiceability } from "../../services/pincodes";
import { fetchComboAvailability } from "../../services/combos";
import GuestSplitModal from "../../components/guestSplitModal";
import OccasionAmbience from "../../components/occasionAmbience";
import { carrierSavingPerBox, CO_BRAND_PRICE, BIODEGRADABLE_PRICE } from "../../services/pricing";
import biodegradableImg from "../../assets/biodegradable.png";
import cobrandImg from "../../assets/cobrand3.png";
import carrierImg from "../../assets/carrier.png";
// Real food photography from the frame. The 3-item source was a screenshot of
// a web page with browser chrome baked in, so it is cropped to the food —
// worth replacing with a clean shot when one exists.

// =====================================================
// CaterBox — configure the order.
//
// This is an INNER page, arrived at from the landing page, so it opens with
// a back-link and a plain page title rather than a hero: the visitor has
// already decided what they want and is here to specify it.
//
// Presentation follows the app's Swiggy design system (wcard / wbtn /
// chip-*, navy ink, Plus Jakarta) and the layout convention every food
// delivery site uses for a configure step — a scrolling column of choices
// on the left, a sticky order summary on the right that keeps the running
// total and the primary action in view.
//
// The state, validation rules and the payload handed to /create-menu are
// carried over from the original page unchanged, so the rest of the
// migrated flow behaves exactly as before.
// =====================================================

const STORAGE_KEY = "celebration-services";

// The values are what the menu and the order record expect — only the icon
// and the time hint are new, so nothing downstream had to change.
/*
 * The three meal icons, from Figma 1:1570 / 1:1580 / 1:1590, inlined rather
 * than imported as files because the frame recolours them with the row: the
 * chosen one is amber, the rest are body brown. An <img> cannot be recoloured
 * by CSS, so the paths carry `currentColor` and the row sets it.
 *
 * Each keeps its own aspect ratio — the sun is square, the cutlery is 13.75 ×
 * 18.33 and the snacks glyph 20.17 × 12.83 — so none of them is squashed into
 * a shared box.
 */
const IconSunrise = (props) => (
  <svg viewBox="0 0 20.1667 20.1667" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M9.16667 3.66667V0H11V3.66667H9.16667V3.66667M15.2625 6.1875L14.0021 4.92708L16.5688 2.29167L17.8521 3.59792L15.2625 6.1875V6.1875M16.5 11V9.16667H20.1667V11H16.5V11M9.16667 20.1667V16.5H11V20.1667H9.16667V20.1667M4.90417 6.14167L2.29167 3.59792L3.59792 2.31458L6.1875 4.90417L4.90417 6.14167V6.14167M16.5458 17.875L14.0021 15.2396L15.2396 14.0021L17.8521 16.5229L16.5458 17.875V17.875M0 11V9.16667H3.66667V11H0V11M3.59792 17.875L2.31458 16.5688L4.88125 14.0021L5.54583 14.6208L6.21042 15.2625L3.59792 17.875V17.875M10.0833 15.5833C8.55556 15.5833 7.25694 15.0486 6.1875 13.9792C5.11806 12.9097 4.58333 11.6111 4.58333 10.0833C4.58333 8.55556 5.11806 7.25694 6.1875 6.1875C7.25694 5.11806 8.55556 4.58333 10.0833 4.58333C11.6111 4.58333 12.9097 5.11806 13.9792 6.1875C15.0486 7.25694 15.5833 8.55556 15.5833 10.0833C15.5833 11.6111 15.0486 12.9097 13.9792 13.9792C12.9097 15.0486 11.6111 15.5833 10.0833 15.5833V15.5833M10.0833 13.75C11.0917 13.75 11.9549 13.391 12.6729 12.6729C13.391 11.9549 13.75 11.0917 13.75 10.0833C13.75 9.075 13.391 8.21181 12.6729 7.49375C11.9549 6.77569 11.0917 6.41667 10.0833 6.41667C9.075 6.41667 8.21181 6.77569 7.49375 7.49375C6.77569 8.21181 6.41667 9.075 6.41667 10.0833C6.41667 11.0917 6.77569 11.9549 7.49375 12.6729C8.21181 13.391 9.075 13.75 10.0833 13.75V13.75" />
  </svg>
);
const IconCutlery = (props) => (
  <svg viewBox="0 0 13.75 18.3333" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M2.75 18.3333V9.94583C1.97083 9.73194 1.31771 9.30417 0.790625 8.6625C0.263542 8.02083 0 7.27222 0 6.41667V0H1.83333V6.41667H2.75V0H4.58333V6.41667H5.5V0H7.33333V6.41667C7.33333 7.27222 7.06979 8.02083 6.54271 8.6625C6.01562 9.30417 5.3625 9.73194 4.58333 9.94583V18.3333H2.75V18.3333M11.9167 18.3333V11H9.16667V4.58333C9.16667 3.31528 9.61354 2.23438 10.5073 1.34063C11.401 0.446875 12.4819 0 13.75 0V18.3333H11.9167V18.3333" />
  </svg>
);
const IconSnacks = (props) => (
  <svg viewBox="0 0 20.1667 12.8333" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M17.5083 10.9542C17.7681 11.0917 17.9972 11.0611 18.1958 10.8625C18.3944 10.6639 18.425 10.4347 18.2875 10.175L16.9583 7.7L15.9958 10.175L17.5083 10.9542V10.9542M12.925 10.0833H14.025L16.225 4.62917C16.2708 4.50694 16.2594 4.40382 16.1906 4.31979C16.1219 4.23576 16.0417 4.17083 15.95 4.125L14.1167 3.39167C13.9792 3.34583 13.8455 3.36111 13.7156 3.4375C13.5858 3.51389 13.5056 3.62083 13.475 3.75833L12.925 10.0833V10.0833M6.14167 10.0833H7.24167L6.69167 3.75833C6.66111 3.59028 6.5809 3.47569 6.45104 3.41458C6.32118 3.35347 6.1875 3.34583 6.05 3.39167L4.21667 4.125C4.09444 4.17083 4.0066 4.23576 3.95312 4.31979C3.89965 4.40382 3.89583 4.50694 3.94167 4.62917L6.14167 10.0833V10.0833M2.65833 10.9542L4.17083 10.175L3.20833 7.7L1.87917 10.175C1.74167 10.4347 1.77222 10.6639 1.97083 10.8625C2.16944 11.0611 2.39861 11.0917 2.65833 10.9542V10.9542M9.075 10.0833H11.0917L11.7792 2.3375C11.8097 2.2 11.7753 2.0816 11.676 1.98229C11.5767 1.88299 11.4583 1.83333 11.3208 1.83333H8.84583C8.72361 1.83333 8.61285 1.88299 8.51354 1.98229C8.41424 2.0816 8.37222 2.2 8.3875 2.3375L9.075 10.0833V10.0833M2.24583 12.8333C1.60417 12.8333 1.06944 12.5927 0.641667 12.1115C0.213889 11.6302 0 11.0611 0 10.4042C0 10.2208 0.0267361 10.0413 0.0802083 9.86563C0.133681 9.68993 0.198611 9.51806 0.275 9.35L2.29167 5.5C2.07778 4.88889 2.08542 4.28542 2.31458 3.68958C2.54375 3.09375 2.94861 2.67361 3.52917 2.42917L5.3625 1.69583C5.57639 1.61944 5.79028 1.56597 6.00417 1.53542C6.21806 1.50486 6.43194 1.5125 6.64583 1.55833C6.85972 1.11528 7.15764 0.744792 7.53958 0.446875C7.92153 0.148958 8.35695 0 8.84583 0H11.3208C11.8097 0 12.2451 0.148958 12.6271 0.446875C13.009 0.744792 13.3069 1.11528 13.5208 1.55833C13.7347 1.52778 13.9486 1.52396 14.1625 1.54688C14.3764 1.56979 14.5903 1.61944 14.8042 1.69583L16.6375 2.42917C17.2486 2.67361 17.6764 3.09375 17.9208 3.68958C18.1653 4.28542 18.15 4.87361 17.875 5.45417L19.8917 9.30417C19.9833 9.47222 20.0521 9.64792 20.0979 9.83125C20.1438 10.0146 20.1667 10.2056 20.1667 10.4042C20.1667 11.0917 19.9337 11.6684 19.4677 12.1344C19.0017 12.6003 18.425 12.8333 17.7375 12.8333C17.5694 12.8333 17.4014 12.8142 17.2333 12.776C17.0653 12.7378 16.8972 12.6806 16.7292 12.6042L15.3083 11.9167H4.8125L3.52917 12.6042C3.33056 12.7111 3.12049 12.776 2.89896 12.799C2.67743 12.8219 2.45972 12.8333 2.24583 12.8333V12.8333" />
  </svg>
);

/*
 * `v` is the value the order carries and combos are filtered by — do not
 * retitle it. `label` is what the frame prints, which differs for snacks.
 */
const MEALS = [
  { v: "Breakfast", label: "Breakfast", hint: "7:00 AM – 10:00 AM", Icon: IconSunrise, w: 20.17, h: 20.17 },
  { v: "Lunch/Dinner", label: "Lunch / Dinner", hint: "The main meal spread", Icon: IconCutlery, w: 13.75, h: 18.33 },
  { v: "Snacks", label: "High Tea & Snacks", hint: "4:00 PM – 7:00 PM", Icon: IconSnacks, w: 20.17, h: 12.83 },
];

/** 5-item box is paused; we serve 3 and 8. */
// The compartment boxes themselves, not a styled plate of food: this step
// asks which TRAY the guest's meal arrives in, and the 3- and 8-section
// renders answer that at a glance where a dressed photo cannot.
const BOX_OPTIONS = [
  { n: 3, blurb: "Two mains and a side", save: 7, img: box3Img, badge: "Popular" },
  { n: 8, blurb: "A full spread per guest", save: 15, img: box8Img, badge: "Feast" },
];

const PACKAGING_LABEL = {
  plain: "Standard",
  biodegradable: "Biodegradable",
  cobrand: "Customised",
  carrier: "Reusable carriers",
};

/**
 * The four packaging choices, priced from the pricing service.
 *
 * The Figma frame prints "+₹10/box" and "−₹7/box" as literals. The carrier
 * saving is a function of box size, so a literal would be wrong as soon as
 * somebody picks the 8-item box — these read the same constants the menu
 * step and checkout use, so the number quoted here is the number charged.
 */
const PACKAGING_OPTIONS = (boxType) => {
  const carrierOff = carrierSavingPerBox(boxType);
  return [
    { id: "plain", img: box3Img, title: "Standard packaging", price: "Included",
      desc: "Individually sealed disposable boxes — included, no extra cost." },
    { id: "biodegradable", img: biodegradableImg, title: "Biodegradable packaging",
      price: `+₹${BIODEGRADABLE_PRICE}/box`, eco: true,
      desc: "Compostable, plant-based boxes & wooden cutlery — better for the planet." },
    { id: "cobrand", img: cobrandImg, title: "Customized packaging",
      price: `+₹${CO_BRAND_PRICE}/box`,
      desc: "Add your brand or event details to every box's sleeve.",
      // The artwork is agreed after the order, not chosen here.
      followUp: "Our team will contact you to finalise the exact design." },
    { id: "carrier", img: carrierImg, title: "Reusable carriers",
      price: carrierOff > 0 ? `−₹${carrierOff}/box` : null, eco: true,
      desc: "Returnable carriers instead of disposables — lowers your per-box cost." },
  ];
};

const MIN_GUESTS = 30;
const MAX_GUESTS = 500;

const validateGuests = (value) => {
  if (value === "" || value === null || value === undefined) return "Please enter guest count.";
  if (isNaN(value)) return "Guests must be a number.";
  const n = Number(value);
  if (n < MIN_GUESTS) return `Minimum booking is ${MIN_GUESTS} guests.`;
  if (n > MAX_GUESTS) return `Maximum booking is ${MAX_GUESTS} guests.`;
  return "";
};

const validatePincode = (value) => {
  if (value === "" || value === null || value === undefined) return "Please enter your pincode.";
  if (!/^\d{6}$/.test(String(value).trim())) return "Pincode must be a 6-digit number.";
  return "";
};

const DEFAULT_DIET_CONFIG = {
  dietMode: "veg-only",
  vegGuests: "",
  nonVegGuests: "0",
  kidsCount: "0",
  eventTime: "",
};

/** CaterBox needs no event date here (requireDate = false), only a valid split. */
const validateDietConfig = (cfg, total) => {
  if (cfg.dietMode === "veg+nonveg") {
    const v = Number(cfg.vegGuests || 0);
    const nv = Number(cfg.nonVegGuests || 0);
    if (!cfg.vegGuests || !cfg.nonVegGuests) return "Enter the veg / non-veg guest split.";
    if (v + nv !== Number(total)) return `Veg + Non-veg must equal ${total} guests.`;
  }
  return "";
};

export default function CaterBoxConfigure() {
  const navigate = useNavigate();
  const location = useLocation();

  const [selectedEvent, setSelectedEvent] = useState(OCCASIONS[0].v);
  const [guests, setGuests] = useState(50);
  /*
   * Seeded from the route when checkout sends someone back here after they
   * changed the delivery pincode. Everything else restarts from scratch — the
   * menu depends on which kitchens serve the area, which is exactly why the
   * restart happens — but retyping the pincode they just entered would be
   * gratuitous. The debounced serviceability check below runs on it
   * immediately, so a seeded pincode is verified like a typed one.
   */
  const [pincode, setPincode] = useState(() =>
    String(location.state?.pincode ?? "").replace(/\D/g, "").slice(0, 6));
  const [errors, setErrors] = useState({});

  const [boxType, setBoxType] = useState(3);
  const [mealSlot, setMealSlot] = useState("Breakfast");
  // "plain" | "biodegradable" | "cobrand" | "carrier" — mutually exclusive,
  // the same four the menu step and the subscription flow offer.
  const [packaging, setPackaging] = useState("plain");
  const [mealError, setMealError] = useState("");
  // Live serviceability: "idle" | "checking" | "ok" | "no" | "unknown"
  const [pinCheck, setPinCheck] = useState({ status: "idle" });
  const [dietConfig, setDietConfig] = useState(DEFAULT_DIET_CONFIG);
  /*
   * Which meal slots and box sizes can actually be served, given where the
   * food is going and who is eating it: { "Lunch/Dinner": [3, 8] }.
   *
   * `null` means "not known yet" and gates nothing — a half-loaded page that
   * greys out every option looks broken, so the options only start closing
   * once there is an answer.
   */
  const [avail, setAvail] = useState(null);
  /* "Veg + Non veg" opens the split dialog rather than revealing two inline
     fields — see components/guestSplitModal. */
  const [splitOpen, setSplitOpen] = useState(false);
  /*
   * `proceed` re-checks serviceability over the network before it navigates,
   * so Continue could sit there for a second doing nothing visible. The flag
   * makes that wait legible and blocks a double-submit.
   */
  const [advancing, setAdvancing] = useState(false);



  // Fresh start: this screen begins a new order.
  useEffect(() => { localStorage.clear(); }, []);

  // Check the pincode as soon as it is complete, rather than making people
  // press Continue to find out we do not deliver there. Debounced so a fast
  // typist does not fire six requests.
  useEffect(() => {
    if (pincode.length !== 6) { setPinCheck({ status: "idle" }); return; }
    let live = true;
    setPinCheck({ status: "checking" });
    const t = setTimeout(async () => {
      try {
        const svc = await checkServiceability(pincode);
        if (!live) return;
        if (svc.notConfigured) setPinCheck({ status: "unknown" });
        else if (svc.serviceable) setPinCheck({ status: "ok", area: svc.area, vendors: svc.vendorCount });
        else setPinCheck({ status: "no" });
      } catch {
        if (live) setPinCheck({ status: "unknown" });
      }
    }, 400);
    return () => { live = false; clearTimeout(t); };
  }, [pincode]);

  /*
   * Re-asked whenever the destination or the diet changes, because both move
   * the answer: a pincode resolves to a region only some kitchens serve, and
   * a mixed order needs a slot to carry both a veg and a non-veg box.
   */
  const pinArea = pinCheck.status === "ok" ? pinCheck.area : "";
  const dietKind = dietConfig.dietMode === "veg+nonveg" ? "mixed" : "veg";
  useEffect(() => {
    let live = true;
    fetchComboAvailability({ area: pinArea || undefined, diet: dietKind })
      .then((a) => { if (live) setAvail(a || {}); })
      // A failed lookup must not lock the form: fall back to gating nothing.
      .catch(() => { if (live) setAvail(null); });
    return () => { live = false; };
  }, [pinArea, dietKind]);

  const mealOpen = (slot) => !avail || (avail[slot]?.length || 0) > 0;
  const boxOpen = (n) => !avail || !mealSlot || (avail[mealSlot] || []).includes(Number(n));

  /*
   * Move off an option that has just become unserviceable — changing the
   * pincode or flipping to mixed can invalidate a choice made two steps ago,
   * and silently carrying it forward lands on an empty menu.
   */
  useEffect(() => {
    if (!avail) return;
    if (mealSlot && !mealOpen(mealSlot)) {
      const first = MEALS.find((m) => mealOpen(m.v));
      setMealSlot(first ? first.v : "");
      return;
    }
    if (mealSlot && boxType && !boxOpen(boxType)) {
      const first = (avail[mealSlot] || [])[0];
      setBoxType(first || 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [avail, mealSlot, boxType]);


  const setGuestCount = (v) => {
    const next = v === "" ? "" : Math.min(MAX_GUESTS, Math.max(1, Number(v) || 0));
    setGuests(next);
    setErrors((p) => ({ ...p, guests: validateGuests(next) }));
  };

  const proceed = useCallback(async () => {
    if (advancing) return;
    const gErr = validateGuests(guests);
    const pErr = validatePincode(pincode);
    if (gErr || pErr) {
      setErrors({ guests: gErr, pincode: pErr });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // Resolve the pincode to a serviceable area. A backend that is unreachable
    // or has no pincodes configured must not block the order.
    let serviceArea = dietConfig.serviceArea || "";
    setAdvancing(true);
    try {
      const svc = await checkServiceability(String(pincode).trim());
      if (!svc.notConfigured && !svc.serviceable) {
        setErrors({ pincode: "Sorry, we don't deliver to this pincode yet." });
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (svc.area) serviceArea = svc.area;
    } catch {
      /* network issue — don't block the order */
    } finally {
      setAdvancing(false);
    }

    if (!boxType || !mealSlot) { setMealError("Please pick a meal and a box option."); return; }
    const cErr = validateDietConfig(dietConfig, guests);
    if (cErr) { setMealError(cErr); return; }
    setMealError("");

    try { localStorage.removeItem(STORAGE_KEY); } catch { /* quota */ }

    navigate("/caterbox/menu", {
      state: {
        products: [],
        guests: Number(guests),
        eventType: selectedEvent,
        pincode: String(pincode).trim(),
        mealType: "caterbox",
        boxType,
        mealSlot,
        packaging,
        // Kept for the menu and checkout steps, which read this boolean.
        reusableCarrier: packaging === "carrier",
        dietConfig: { ...dietConfig, serviceArea },
        date: null,
        needMeal: true,
      },
    });
  }, [advancing, guests, pincode, boxType, mealSlot, packaging, dietConfig, navigate, selectedEvent]);

  const splitTotal = (Number(dietConfig.vegGuests) || 0) + (Number(dietConfig.nonVegGuests) || 0);
  const splitRemaining = (Number(guests) || 0) - splitTotal;
  const splitPct = {
    veg: splitTotal ? ((Number(dietConfig.vegGuests) || 0) / splitTotal) * 100 : 0,
    nonVeg: splitTotal ? ((Number(dietConfig.nonVegGuests) || 0) / splitTotal) * 100 : 0,
  };

  /*
   * The pincode check was advisory: the step said "we don't deliver to this
   * pincode yet" and the Continue button stayed live underneath it, so an
   * out-of-area customer could configure, pick a menu and place an order we
   * cannot fulfil. A failed serviceability check now blocks the step like
   * any other invalid field.
   *
   * Only a definite `no` blocks — "checking" and a network failure leave the
   * button alone, so a slow or unreachable pincode service cannot strand
   * someone who is inside the area.
   */
  const blocked =
    !!validateGuests(guests) || !!validatePincode(pincode) || pinCheck.status === 'no';

  /**
   * The six steps, and whether each is answered — the stepper above reads
   * straight off this rather than claiming "Step 1 of 6" forever.
   *
   * Five of the six open with a sensible default (New Year, pure veg,
   * breakfast, a 3-item box, standard packaging), so they count as answered
   * from the start; that is honest, because submitting the untouched form
   * really does order exactly that. Only the delivery pincode has no default
   * it could invent, which is why it is the one outstanding step on load —
   * and why `blocked` is the same condition.
   */
  // Diet is asked THIRD, right after the head count — Figma 374:388 puts it
  // last, but the split feeds the box and menu choices that follow, so it is
  // kept early here deliberately.
  const steps = [
    { n: 1, title: "What's the occasion?", hint: "Pick what you're feeding people for", done: !!selectedEvent },
    {
      n: 2,
      title: "Guests & delivery",
      hint: "Head count and a Bengaluru pincode",
      done: !validateGuests(guests) && !validatePincode(pincode),
    },
    {
      n: 3,
      title: "Veg or mixed?",
      hint: "Diet preference for the table",
      done: !validateDietConfig(dietConfig, guests),
    },
    { n: 4, title: "Which meal?", hint: "Breakfast, the main meal or snacks", done: !!mealSlot },
    { n: 5, title: "Pick your box", hint: "How many compartments per guest", done: !!boxType },
    { n: 6, title: "Pick your packaging", hint: "Standard, eco, branded or returnable", done: !!packaging },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const current = steps.find((s) => !s.done) || null;


  const occasionLabel =
    OCCASIONS.find((o) => o.v === selectedEvent)?.label ?? selectedEvent;

  // One definition, rendered either in the rail (desktop) or inside the
  // collapsed disclosure above the steps (mobile).
  const orderSummary = (
        <div className="rounded-[32px] bg-ck-panel p-5 shadow-[0px_4px_6px_-1px_#0000001a,0px_2px_4px_-2px_#0000001a] lg:rounded-[24px] lg:shadow-[0px_16px_18px_rgba(54,47,43,0.22)]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-[17px] font-bold leading-[22px] tracking-[-0.17px] text-ck-cream2 lg:text-[24px] lg:font-extrabold lg:leading-[30px] lg:tracking-[-0.48px]">
              <img src={icSummary} alt="" aria-hidden="true" width={17} height={19} className="h-[18.333px] w-[16.5px] shrink-0 lg:hidden" />
              <span className="lg:hidden">Your order summary</span>
              <span className="hidden lg:inline">Your order</span>
            </h2>
            {/* Translucent, not a solid orange fill — the frame's chip sits
                INSIDE the dark card rather than shouting over it. Nothing is
                priced at this step, so the frame calls it a draft. */}
            <span className="shrink-0 rounded-full bg-[#fbeee71a] px-2.5 py-1 text-[10px] font-bold uppercase leading-[14px] tracking-[0.4px] text-[#ffdcc6] lg:text-ck-chipIdle">
              Draft
            </span>
          </div>

          <dl className="mt-4 flex flex-col gap-[10px] lg:gap-2.5">
            <SummaryRow k="Occasion" v={occasionLabel} />
            <SummaryRow k="Guest Count" v={guests ? `${guests} boxes` : '—'} />
            <SummaryRow k="Meal Timing" v={mealSlot} />
            <SummaryRow k="Selected Box" v={`${boxType}-item box`} />
            <SummaryRow k="Diet Preference" v={dietConfig.dietMode === 'veg-only' ? 'Pure veg' : 'Veg + Non veg'} />
            <SummaryRow k="Packaging" v={PACKAGING_LABEL[packaging]} />
            <SummaryRow k="Delivery Pincode" v={pincode || '—'} />
          </dl>

          {/*
            The frame ends this line with "Official invoice". CaterKart does
            not invoice — the partner kitchen bills the customer directly —
            so the claim is left off rather than restyled.
          */}
          <div className="mt-3 flex flex-col gap-2 pt-3 lg:mt-4 lg:gap-0 lg:pt-0">
            <p className="flex items-center gap-2 text-[12px] font-bold leading-4 tracking-[0.24px] text-[#ffdcc6] lg:justify-center lg:tracking-normal lg:text-ck-chipIdle">
              <img src={icFeeNote} alt="" aria-hidden="true" width={12} height={15} className="h-[15px] w-[12px] shrink-0 lg:hidden" />
              ₹0 platform fee · ₹0 delivery fee
            </p>
            <p className="text-[10px] font-bold leading-[14px] tracking-[0.4px] text-[#fbeee799] lg:mt-2 lg:tracking-normal lg:text-[rgba(251,238,231,0.6)]">
              No payment now — we call to confirm, then send payment details.
            </p>
          </div>

          {/* The phone frame carries no button here: the fixed bar below is
              the only Continue on that layout. */}
          <button
            type="button"
            onClick={proceed}
            disabled={blocked || advancing}
            aria-busy={advancing}
            className="mt-4 hidden w-full items-center justify-center gap-2 rounded-full bg-ck-orange px-6 py-3.5 text-[17px] font-bold tracking-[-0.17px] text-white transition disabled:cursor-not-allowed disabled:bg-[rgba(248,235,228,0.12)] disabled:text-ck-mute lg:flex"
          >
            {advancing && <ButtonSpinner size={16} />}
            {advancing ? 'Checking coverage…' : 'Continue to menu selection →'}
          </button>

          {/* Raised by `proceed`, so it belongs under the button that
              calls it rather than at the foot of whichever step happens
              to be last. */}
          {mealError && (
            <p role="alert" className="mt-3 text-center text-[12px] font-bold text-swiggy-red">
              {mealError}
            </p>
          )}
        </div>
  );

  return (
    <div className="min-h-screen bg-ck-cream lg:pb-16">
      <Seo
        title="CaterBox meal boxes"
        description="Individually packed meal boxes for 30 to 500 guests across Bengaluru — pick your box, add live counters and artists, cooked by our partner kitchens."
        path="/caterbox"
      />

      <CaterBoxHeader backTo="/" backLabel="All options" trail="CaterBox" />

      <GuestSplitModal
        open={splitOpen}
        total={Number(guests) || 0}
        value={dietConfig}
        onCancel={() => setSplitOpen(false)}
        onConfirm={(split) => {
          setDietConfig((c) => ({ ...c, ...split }));
          setSplitOpen(false);
        }}
      />

      {/*
        Gutter decoration for the chosen occasion. It is scoped to this
        wrapper rather than the viewport so the header and the footer stay
        plain, full-width bands with nothing moving behind them — chrome
        should not animate.
      */}
      <div className="relative">
        <OccasionAmbience occasion={selectedEvent} />

        <div className="relative z-[1] mx-auto max-w-[1152px] px-4 pt-4 sm:px-5 sm:pt-6 md:px-6 md:pt-8">
        {/* ── Page intro + stepper ── */}
        <header className="max-w-[640px]">
          <h1 className="text-[28px] font-extrabold leading-[34px] tracking-[-0.5px] text-ck-inkDeep sm:text-[26px] sm:leading-[32px] sm:tracking-[-0.8px] lg:text-[32px] lg:leading-[38px]">
            Configure your meal boxes
          </h1>
          <p className="mt-[5.3px] text-[12px] font-normal leading-[22.75px] text-[#554338] sm:mt-2 sm:text-[14px] sm:font-medium sm:leading-[22px] lg:text-[15px]">
            Individually packed, cooked by our partner kitchens, delivered across Bengaluru.
            You&rsquo;ll pick the actual dishes on the next screen.
          </p>
          {/*
            Figma 498:12475 — the phase line is one justified row, the step
            counter hard left and the phase name hard right, with no separator
            between them. Above sm: it goes back to the inline "step · hint"
            sentence, which reads better across a wide column.
          */}
          <div className="mt-[12px] flex items-center justify-between gap-2 sm:mt-4 sm:flex-wrap sm:justify-start" role="status" aria-live="polite">
            <span className="text-[12px] font-bold leading-[16px] tracking-[0.24px] text-ck-amber sm:font-extrabold sm:uppercase sm:tracking-[0.6px] sm:text-ck-rustDeep">
              {current ? `Step ${current.n} of ${steps.length}` : "All set"}
            </span>
            <span className="hidden text-[rgba(87,66,54,0.4)] sm:inline">·</span>
            <span className="truncate text-[12px] font-bold leading-[16px] tracking-[0.24px] text-[#554338] sm:font-medium sm:tracking-normal sm:text-ck-body">
              {current ? current.hint : "Everything answered — continue to pick your dishes"}
            </span>
          </div>
          {/* Figma shows a thin progress rail under the stepper. */}
          <div
            className="mt-[6px] h-[6px] w-full overflow-hidden rounded-full bg-ck-chipIdle sm:mt-3 sm:h-1 sm:max-w-[280px]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={steps.length}
            aria-valuenow={doneCount}
            aria-label={`${doneCount} of ${steps.length} steps done`}
          >
            <div
              className="h-full rounded-full bg-ck-amber transition-[width] duration-300 sm:bg-ck-orange"
              style={{ width: `${(doneCount / steps.length) * 100}%` }}
            />
          </div>
        </header>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:mt-7 lg:gap-7 lg:grid-cols-12">
          {/* ══ LEFT: the six steps ══ */}
          <div className="ck-enter flex flex-col gap-6 lg:col-span-8 lg:gap-7">
            <Step n={1} title="What's the occasion?" done={steps[0].done}>
              {/*
                Figma 374:770 collapses this to a single control on a phone.
                Fourteen chips is roughly 450px of a 844px screen spent before
                the second step is even reachable. A native select is also the
                better mobile control — the OS picker beats a grid of small
                targets — so the chips stay from sm: up where they cost nothing.
              */}
              {/* Figma 498:12489 — a 52px white pill with the frame's own
                  12 × 18 caret parked 14px in from the right. The caret is an
                  overlay rather than a background-image so it is the exact
                  exported glyph; `pointer-events-none` keeps the whole pill
                  opening the native picker. */}
              <label className="relative block sm:hidden">
                <span className="sr-only">What&rsquo;s the occasion?</span>
                <select
                  value={selectedEvent}
                  onChange={(e) => setSelectedEvent(e.target.value)}
                  className="h-[52px] w-full appearance-none rounded-full border border-[#dbc2b366] bg-white pl-[17px] pr-[45px] text-base font-medium leading-[22px] text-ck-inkDeep shadow-[0px_1px_2px_0px_#0000000d] outline-none focus:border-ck-amber"
                >
                  {OCCASIONS.map((o) => (
                    <option key={o.v} value={o.v}>
                      {o.icon} {o.label}
                    </option>
                  ))}
                </select>
                <img
                  src={icCaret}
                  alt=""
                  aria-hidden="true"
                  width={12}
                  height={18}
                  className="pointer-events-none absolute right-[14px] top-[14px] h-[18px] w-[12px]"
                />
              </label>

              <div className="hidden flex-wrap gap-2 sm:flex">
                {OCCASIONS.map((o) => (
                  <button
                    key={o.v}
                    type="button"
                    onClick={() => setSelectedEvent(o.v)}
                    aria-pressed={selectedEvent === o.v}
                    className={`flex items-center gap-1.5 rounded-full px-4 py-1 text-[13px] font-bold transition ${
                      selectedEvent === o.v
                        ? 'bg-ck-panel text-ck-chipIdle drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]'
                        : 'bg-ck-chipIdle text-ck-body hover:bg-ck-clay'
                    }`}
                  >
                    <span aria-hidden="true">{o.icon}</span>
                    {o.label}
                  </button>
                ))}
              </div>
            </Step>
            <Step n={2} title="Guests & delivery" done={steps[1].done}>
              {/* Figma 498:12497 — on a phone both fields live inside one
                  #f8ebe4 card with a 32px radius; the white controls read as
                  inset wells rather than bordered boxes. From sm: up it is the
                  two-column pair of plain fields the desktop frame shows. */}
              <div className="grid gap-4 rounded-[32px] bg-ck-chipIdle p-4 sm:gap-5 sm:rounded-none sm:bg-transparent sm:p-0 sm:grid-cols-2">
                <div>
                  <FieldLabel>Number of guests</FieldLabel>
                  <div className="mt-2 flex items-center justify-between rounded-full bg-white p-[6px] drop-shadow-[0px_1px_1px_#0000000d] sm:rounded-[14px] sm:border sm:border-[rgba(222,193,176,0.6)] sm:px-2 sm:py-1.5 sm:drop-shadow-none">
                    <StepperBtn onClick={() => setGuestCount(Number(guests || 0) - 10)} label="Decrease guests">
                      <img src={icMinus} alt="" aria-hidden="true" width={12} height={2} className="h-[1.667px] w-[11.667px] sm:hidden" />
                      <IconMinus size={16} className="hidden sm:block" />
                    </StepperBtn>
                    <input
                      value={guests}
                      onChange={(e) => setGuestCount(e.target.value)}
                      inputMode="numeric"
                      aria-label="Number of guests"
                      className="w-full bg-transparent text-center text-[24px] font-extrabold leading-[30px] tracking-[-0.6px] text-ck-inkDeep outline-none sm:tracking-[-0.48px]"
                    />
                    <StepperBtn onClick={() => setGuestCount(Number(guests || 0) + 10)} label="Increase guests">
                      <img src={icPlus} alt="" aria-hidden="true" width={12} height={12} className="size-[11.667px] sm:hidden" />
                      <IconPlus size={16} className="hidden sm:block" />
                    </StepperBtn>
                  </div>
                  {/* The frame sizes these at 36px, under the 44px tap
                      minimum. They are kept at 36 because they are shortcuts,
                      not the control: the 44px stepper directly above sets any
                      number, so nothing is only reachable through them. */}
                  <div className="mt-2 flex gap-2 sm:gap-1.5">
                    {[50, 100, 200, 350].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setGuestCount(n)}
                        className={`inline-flex h-9 flex-1 items-center justify-center rounded-full text-[12px] font-bold leading-4 tracking-[0.24px] transition sm:h-auto sm:min-h-0 sm:flex-none sm:px-3 sm:py-1 sm:tracking-normal ${
                          Number(guests) === n
                            ? 'bg-ck-amber text-white sm:bg-ck-panel sm:text-ck-chipIdle'
                            : 'bg-white text-ck-inkDeep hover:bg-ck-clay sm:bg-ck-chipIdle sm:text-ck-body'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  {errors.guests ? (
                    <p className="mt-2 text-[12px] font-bold text-swiggy-red">{errors.guests}</p>
                  ) : (
                    <p className="mt-2 flex items-center gap-1 text-[12px] leading-4 tracking-[0.12px] text-[#554338] sm:gap-0 sm:tracking-normal sm:text-ck-body/70">
                      <img src={icGuestsHint} alt="" aria-hidden="true" width={14} height={14} className="size-[13.333px] shrink-0 sm:hidden" />
                      <span>
                        That&rsquo;s <span className="font-bold text-ck-inkDeep sm:font-normal sm:text-inherit">{guests || 0}</span> individually packed boxes.
                      </span>
                    </p>
                  )}
                </div>

                <div className="pt-2 sm:pt-0">
                  <FieldLabel>Delivery pincode</FieldLabel>
                  <input
                    value={pincode}
                    onChange={(e) => {
                      setPincode(e.target.value.replace(/\D/g, '').slice(0, 6));
                      // Same bug the subscription form had: the submit-time
                      // error stayed under a pincode the user had since fixed.
                      setErrors((p) => (p.pincode ? { ...p, pincode: '' } : p));
                    }}
                    inputMode="numeric"
                    placeholder="e.g. 560038"
                    aria-label="Delivery pincode"
                    className="mt-1.5 h-[52px] w-full rounded-full bg-white px-4 text-base font-bold text-ck-inkDeep outline-none ring-ck-amber placeholder:font-medium placeholder:text-[#55433880] focus:ring-2 sm:mt-2 sm:h-auto sm:rounded-[14px] sm:border sm:border-[rgba(222,193,176,0.6)] sm:py-3 sm:text-[15px] sm:ring-0 sm:focus:border-ck-orange"
                  />
                  {/* Live serviceability — the check already runs on debounce. */}
                  <p className="mt-1.5 min-h-[18px] text-[12px] leading-4 tracking-[0.12px] sm:mt-2 sm:tracking-normal">
                    {errors.pincode ? (
                      <span className="font-bold text-swiggy-red">{errors.pincode}</span>
                    ) : pinCheck.status === 'checking' ? (
                      <span className="text-[#554338] sm:text-ck-body/70">Checking coverage…</span>
                    ) : pinCheck.status === 'ok' ? (
                      <span className="font-bold text-swiggy-green">
                        We deliver here{pinCheck.area ? ` — ${pinCheck.area}` : ''}.
                      </span>
                    ) : pinCheck.status === 'no' ? (
                      <span className="font-bold text-swiggy-red">Sorry, we don&rsquo;t deliver to this pincode yet.</span>
                    ) : (
                      <span className="text-[#554338] sm:text-ck-body/70">Enter 6-digit Bangalore delivery code</span>
                    )}
                  </p>
                </div>
              </div>
            </Step>
            <Step n={3} title="Veg or mixed?" done={steps[2].done}>
              {/*
                Both are live. Picking the mixed option does two things: the
                veg / non-veg split below appears, and the menu step stops
                filtering the combo list down to vegetarian boxes.
              */}
              {/*
                Figma 498:14009 — two full-width rows with a radio on the
                right, the same shape the meal step below uses, rather than
                two side-by-side chips. On a phone the chips left most of the
                row empty and read as less tappable than they are.
              */}
              <div
                className="grid gap-2 sm:grid-cols-2"
                role="radiogroup"
                aria-label="Diet"
              >
                {[
                  ['veg-only', 'Pure veg', true],
                  ['veg+nonveg', 'Veg + Non veg', false],
                ].map(([mode, label, veg]) => {
                  const on = dietConfig.dietMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => {
                        setDietConfig((c) => ({ ...c, dietMode: mode }));
                        if (mode === 'veg+nonveg') setSplitOpen(true);
                      }}
                      className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[20px] p-4 text-left transition ${
                        on ? 'bg-ck-mealOn' : 'bg-ck-chipIdle hover:bg-ck-mealOn'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-[10px]">
                        {/* The FSSAI diet mark. The frame rounds the 16px
                            square to 8, which is as round as a 16px box gets —
                            kept as drawn rather than squared off. */}
                        <span
                          className={`inline-grid size-4 shrink-0 place-items-center rounded-[8px] border p-px ${
                            veg ? 'border-[#15803d]' : 'border-[#ba1a1a]'
                          }`}
                        >
                          <span
                            className={`size-2 rounded-full ${veg ? 'bg-[#15803d]' : 'bg-[#ba1a1a]'}`}
                          />
                        </span>
                        <span className="truncate text-[16px] font-bold text-[#251912]">{label}</span>
                      </span>
                      {/* A filled disc, not a ring — the same radio the meal
                          and box steps use, so all three read as one family. */}
                      <span
                        aria-hidden="true"
                        className={`grid size-6 shrink-0 place-items-center rounded-full ${
                          on ? 'bg-ck-amber' : 'bg-ck-mealRing'
                        }`}
                      >
                        {on && <span className="size-2 rounded-full bg-white" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* What the dialog settled, with a way back into it. The
                  numbers live in dietConfig either way; this is a readout,
                  not a second place to edit them. */}
              {dietConfig.dietMode === 'veg+nonveg' && (
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-2 rounded-full bg-ck-chipIdle px-4 py-2 text-[13px] font-bold text-ck-inkDeep">
                    <span aria-hidden="true" className="size-2 rounded-full bg-ck-gsVeg" />
                    {Number(dietConfig.vegGuests) || 0} veg
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full bg-ck-chipIdle px-4 py-2 text-[13px] font-bold text-ck-inkDeep">
                    <span aria-hidden="true" className="size-2 rounded-full bg-ck-gsNonVeg" />
                    {Number(dietConfig.nonVegGuests) || 0} non-veg
                  </span>
                  <button
                    type="button"
                    onClick={() => setSplitOpen(true)}
                    className="text-[13px] font-extrabold text-ck-rustDeep underline underline-offset-2 hover:text-ck-orange"
                  >
                    Change split
                  </button>
                  {splitRemaining !== 0 && (
                    <p className="w-full text-[12px] font-bold text-swiggy-red">
                      {splitRemaining > 0
                        ? `${splitRemaining} guest${splitRemaining === 1 ? '' : 's'} still to assign.`
                        : `${-splitRemaining} too many — the split must total ${guests}.`}
                    </p>
                  )}
                </div>
              )}
            </Step>
            <Step n={4} title="Which meal?" done={steps[3].done}>
              {/*
                Figma 1:1561 — rows with a radio on the right, not a card
                grid. The frame is the mobile one, so it stacks them; on a
                desktop column there is room for all three side by side and
                stacking would waste two thirds of the width.

                The odd middle breakpoint is real, not a guess: between 1024
                and 1179 the order rail has appeared but the container has
                not yet hit its 1152 cap, which leaves each pill under 215px
                — "High Tea & Snacks" wraps and all three become 98px ovals.
                Measured across 768–1600; those are the only widths that
                cannot take three, so they get the stacked layout back.
              */}
              <div
                className="grid gap-2 md:grid-cols-3 lg:grid-cols-1 [@media(min-width:1180px)]:grid-cols-3"
                role="radiogroup"
                aria-label="Meal"
              >
                {MEALS.map((m) => {
                  const open = mealOpen(m.v);
                  const on = open && mealSlot === m.v;
                  return (
                    <button
                      key={m.v}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={!open}
                      onClick={() => open && setMealSlot(m.v)}
                      title={open ? undefined : 'Not available for this pincode and diet'}
                      className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-full px-4 py-3 text-left transition md:gap-2 md:px-3.5 ${
                        !open
                          ? 'cursor-not-allowed bg-ck-chipIdle/40'
                          : on
                            ? 'bg-ck-mealOn'
                            : 'bg-ck-chipIdle hover:bg-ck-mealOn'
                      }`}
                    >
                      <span className={`flex min-w-0 items-center gap-3 md:gap-2.5 ${open ? '' : 'opacity-40'}`}>
                        <m.Icon
                          className={`shrink-0 ${on ? 'text-ck-amber' : 'text-[#554338]'}`}
                          style={{ width: `${m.w}px`, height: `${m.h}px` }}
                        />
                        <span className="min-w-0">
                          <span className="block text-[14px] font-bold leading-[18px] tracking-[0.14px] text-ck-inkDeep">
                            {m.label}
                          </span>
                          <span className="mt-[5.5px] block text-[12px] leading-4 tracking-[0.12px] text-[#554338]">
                            {open ? m.hint : 'Not available yet'}
                          </span>
                        </span>
                      </span>

                      <span
                        aria-hidden="true"
                        className={`grid size-6 shrink-0 place-items-center rounded-full ${
                          !open ? 'bg-ck-mealRing/50' : on ? 'bg-ck-amber' : 'bg-ck-mealRing'
                        }`}
                      >
                        {on && <span className="size-2 rounded-full bg-white" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Step>
            <Step n={5} title="Pick your box" done={steps[4].done}>
              <div className="grid gap-3 sm:grid-cols-2">
                {BOX_OPTIONS.map((b) => {
                  const open = boxOpen(b.n);
                  return (
                  <button
                    key={b.n}
                    type="button"
                    disabled={!open}
                    onClick={() => open && setBoxType(b.n)}
                    aria-pressed={open && boxType === b.n}
                    title={open ? undefined : `No ${b.n}-item boxes for ${mealSlot || 'this meal'} here yet`}
                    className={`relative overflow-hidden rounded-[32px] text-left transition sm:rounded-[20px] ${
                      !open
                        ? 'cursor-not-allowed bg-ck-chipIdle/40 opacity-50'
                        : boxType === b.n
                          ? 'bg-ck-mealOn sm:bg-ck-clay sm:ring-2 sm:ring-ck-orange'
                          : 'bg-ck-chipIdle hover:bg-ck-mealOn sm:hover:bg-ck-clay'
                    }`}
                  >
                    {/*
                      Two layouts, one card. Figma 374:517 lays this out
                      horizontally on a phone — a 96px thumbnail beside the
                      text — because two stacked full-width images push the
                      packaging step off the bottom of the screen. From sm: up
                      it returns to the stacked card the desktop uses.

                      On the stacked version the frame sits on the WRAPPER, not
                      the image, so the art can be smaller inside it; it is
                      sized by HEIGHT (the frame is shallower than the 16:10
                      art) and anchored to the bottom so it clears the badge.
                      The art itself is cropped to its own content.
                    */}
                    {/*
                      Figma 498:12581 measures 398 × 124: a 96px square of
                      food inset 14 on every side, the copy from x=124, and a
                      24px radio parked at (360, 14). The well is square on
                      purpose — it is inset, so the card's 32px corners never
                      touch it.

                      The phone art is the cooked meal; the stacked card from
                      sm: up keeps the empty-tray render, which is what a
                      560px-wide image needs to stay sharp and is the better
                      answer to "how many compartments" at that size.
                    */}
                    <span className="flex items-center gap-[14px] p-[14px] sm:block sm:p-0">
                      <span className="relative block size-24 shrink-0 overflow-hidden rounded-2xl bg-white sm:aspect-[2/1] sm:size-auto sm:w-full sm:rounded-none">
                        {/* The same compartment-tray render the desktop card
                            uses — this step asks which TRAY the meal arrives
                            in, and the tray answers that where a dressed
                            photo of food does not. */}
                        <img
                          src={b.img}
                          alt={`${b.n}-compartment meal box`}
                          width={560}
                          height={350}
                          loading="lazy"
                          decoding="async"
                          className="absolute inset-0 m-auto size-full object-contain p-1.5 sm:inset-x-0 sm:bottom-[6%] sm:top-auto sm:m-0 sm:h-[65%] sm:w-full sm:p-0"
                        />
                        {/* The badge overlays the art only on the stacked card;
                            beside a 96px thumbnail it would cover it. */}
                        <span className="absolute left-3 top-3 hidden rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-ck-rustDeep sm:block">
                          {b.n === 3 ? 'Popular Choice' : 'Banquet Thali'}
                        </span>
                      </span>

                      <span className="flex min-w-0 flex-1 flex-col gap-1 pb-[3px] pr-6 sm:block sm:gap-0 sm:p-4">
                        <span className="flex items-center gap-1.5 sm:flex-wrap sm:gap-2">
                          <span className="text-[17px] font-bold leading-[22px] tracking-[-0.17px] text-ck-inkDeep sm:block sm:text-[15px] sm:font-extrabold sm:tracking-normal">
                            {b.n}-item box
                          </span>
                          {/* Two badge tones, not one: the frame gives the
                              popular box a warm fill and the feast box a
                              neutral one, so they do not compete. */}
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold leading-[14px] tracking-[0.4px] sm:hidden ${
                              b.n === 3 ? 'bg-[#ffdcc6] text-[#301400]' : 'bg-ck-clay text-[#6c6158]'
                            }`}
                          >
                            {b.badge}
                          </span>
                        </span>
                        <span className="block text-[12px] leading-4 tracking-[0.12px] text-[#554338] sm:mt-0 sm:text-ck-body/70">
                          {open ? b.blurb : `Not available for ${mealSlot || 'this meal'} here`}
                        </span>
                        <span className="mt-1.5 hidden text-[11px] font-bold text-ck-rustDeep sm:mt-2 sm:block">
                          {open
                            ? b.n === 3
                              ? 'Portioned perfectly for seated dining'
                              : 'Includes starters, desserts & breads'
                            : `Not available for ${mealSlot || 'this meal'} here`}
                        </span>
                      </span>
                    </span>

                    {/* Figma 498:12593 — the radio is absolute at (360, 14) of
                        a 398-wide card, which is why the copy carries a 24px
                        right inset. Phones only; the stacked desktop card
                        shows selection with its ring. */}
                    <span
                      aria-hidden="true"
                      className={`absolute right-[14px] top-[14px] grid size-6 place-items-center rounded-full sm:hidden ${
                        boxType === b.n ? 'bg-ck-amber' : 'bg-ck-mealRing'
                      }`}
                    >
                      {boxType === b.n && <span className="size-2 rounded-full bg-white" />}
                    </span>
                  </button>
                  );
                })}
              </div>
              {/* Figma 498:12609 — a full-bleed #fef1ea band with square
                  corners, 12px padding and the frame's own info glyph. */}
              <p className="mt-3 flex items-center gap-[10px] bg-[#fef1ea] p-3 text-[12px] leading-4 tracking-[0.12px] text-[#554338] sm:rounded-[14px] sm:bg-ck-chipIdle sm:px-4 sm:py-2.5 sm:font-medium sm:tracking-normal sm:text-ck-body">
                <img src={icPausedNote} alt="" aria-hidden="true" width={17} height={17} className="size-[16.667px] shrink-0" />
                The 5-item box is paused while we tighten the menu.
              </p>
            </Step>
            <Step n={6} title="Pick your packaging" done={steps[5].done}>
              {/*
                Prices come from services/pricing, not from the Figma labels:
                the carrier saving is a function of box size, so a hardcoded
                "−₹7/box" would be wrong the moment someone picks the 8-item box.
              */}
              {/*
                Figma 498:12620 — white bordered rows on a phone, not tinted
                ones; picking a row swaps it to the #f3e6df tint and a 2px
                amber border. The 13 / 14px padding pair is the frame's own,
                keeping both states the same height either side of the border.
              */}
              <div className="flex flex-col gap-[10px] sm:gap-2.5">
                {PACKAGING_OPTIONS(boxType).map((o) => {
                  const on = packaging === o.id;
                  // A saving is green, a surcharge is amber, "Included" is
                  // neither — the frame prices all three differently.
                  const priceTone = o.id === 'carrier' ? 'text-[#197a43] font-bold'
                    : /^\+/.test(o.price || '') ? 'text-ck-amber font-bold'
                    : 'text-[#554338] font-medium';
                  return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setPackaging(o.id)}
                    aria-pressed={on}
                    className={`flex items-center gap-3 rounded-[32px] text-left transition sm:gap-3.5 sm:rounded-[18px] sm:border-0 sm:p-3.5 ${
                      on
                        ? 'border-2 border-ck-amber bg-ck-mealOn p-[14px] drop-shadow-[0px_1px_1px_#0000000d] sm:bg-ck-clay sm:ring-2 sm:ring-ck-orange sm:drop-shadow-none'
                        : 'border border-[#dbc2b366] bg-white p-[13px] hover:bg-ck-mealOn sm:bg-ck-chipIdle sm:hover:bg-ck-clay'
                    }`}
                  >
                    <img
                      src={o.img}
                      alt=""
                      width={64}
                      height={64}
                      loading="lazy"
                      decoding="async"
                      className="size-16 shrink-0 rounded-[10px] border border-[#dbc2b366] bg-white object-contain p-[5px] sm:size-12 sm:rounded-[12px] sm:border-0 sm:p-1"
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-1 pr-1 sm:block sm:gap-0 sm:pr-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-bold leading-[18px] tracking-[0.14px] text-ck-inkDeep sm:font-extrabold sm:tracking-normal">{o.title}</span>
                        {o.price && (
                          <span className={`text-[12px] leading-4 tracking-[0.24px] sm:text-[11px] sm:font-extrabold sm:tracking-normal sm:text-ck-rustDeep ${priceTone}`}>
                            {o.price}
                          </span>
                        )}
                        {o.eco && (
                          <span className="rounded-full bg-[#e7f6ed] px-2 py-0.5 text-[10px] font-bold uppercase leading-[14px] tracking-[0.5px] text-[#197a43] sm:bg-green-100 sm:font-extrabold sm:tracking-wide sm:text-swiggy-green">
                            Eco-friendly
                          </span>
                        )}
                      </span>
                      <span className="block text-[12px] leading-4 tracking-[0.12px] text-[#554338] sm:mt-0.5 sm:leading-[17px] sm:tracking-normal sm:text-ck-body/80">{o.desc}</span>
                      {o.followUp && (
                        <span className="block text-[12px] font-bold leading-4 tracking-[0.12px] text-ck-amber sm:mt-1 sm:text-[11px] sm:tracking-normal sm:text-ck-rustDeep">
                          {o.followUp}
                        </span>
                      )}
                    </span>
                    {/* Unlike the steps above, the frame draws this one as a
                        ring with a 12px core rather than a filled disc. */}
                    <span className="flex w-8 shrink-0 justify-end pl-2 sm:w-auto sm:pl-0">
                      <span
                        aria-hidden="true"
                        className={`grid size-6 place-items-center rounded-full border-2 p-[2px] sm:size-5 sm:p-0 ${
                          on ? 'border-ck-amber bg-white sm:border-ck-orange sm:bg-transparent' : 'border-[#dbc2b3] sm:border-[rgba(87,66,54,0.25)]'
                        }`}
                      >
                        {on && <span className="size-3 rounded-full bg-ck-amber sm:size-2.5 sm:bg-ck-orange" />}
                      </span>
                    </span>
                  </button>
                  );
                })}
              </div>
            </Step>

          </div>

          {/* ══ RIGHT: live order summary ══ */}
          <aside className="ck-enter flex min-w-0 flex-col gap-6 lg:col-span-4 lg:sticky lg:top-32 lg:self-start lg:gap-5">
            {orderSummary}

            {/*
              Subscriptions are paused. Kept on the page rather than removed:
              someone feeding the same room every week should know it is
              coming, and a card that quietly disappears teaches them nothing.
              No link — there is nothing to click through to yet.
            */}
            {/* Figma 374:388 puts the promo ABOVE the summary on a phone, so the
                summary is the last thing before the action bar. On desktop the
                rail keeps DOM order, summary first, where it is sticky. */}
            {/*
              Figma 498:12714 — a #f3e6df card at 32px with a kicker row, a
              17px title and the body at 14/20. The frame closes it with a
              "Set up a subscription" link; /caterbox/subscription currently
              redirects back here, so the card keeps the frame's shape and
              ends on the same amber line as a statement rather than linking
              somewhere that bounces.
            */}
            <div className="order-first flex flex-col gap-3 rounded-[32px] bg-ck-mealOn p-4 lg:order-none lg:gap-0 lg:rounded-[20px] lg:bg-ck-clay lg:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <img src={icSubscription} alt="" aria-hidden="true" width={16} height={17} className="h-[16.667px] w-[15.833px] shrink-0 lg:hidden" />
                <span className="text-[10px] font-bold uppercase leading-[14px] tracking-[0.5px] text-ck-amber lg:inline-flex lg:rounded-full lg:bg-ck-panel lg:px-2.5 lg:py-1 lg:font-extrabold lg:tracking-wide lg:text-ck-chipIdle">
                  Recurring orders
                </span>
                <span className="inline-flex rounded-full bg-ck-butter px-2 py-0.5 text-[10px] font-bold uppercase leading-[14px] tracking-[0.5px] text-ck-rust lg:px-2.5 lg:py-1 lg:font-extrabold lg:tracking-wide">
                  Coming soon
                </span>
              </div>
              <div className="flex flex-col gap-1 lg:gap-0">
                <h3 className="text-[17px] font-bold leading-[22px] tracking-[-0.17px] text-ck-inkDeep lg:mt-2.5 lg:font-extrabold lg:leading-[23px] lg:tracking-normal">
                  CaterBox Subscription
                </h3>
                <p className="text-[14px] leading-5 text-[#554338] lg:mt-1.5 lg:text-[13px] lg:leading-[19px] lg:text-ck-body">
                  Feeding the same team or community every week? We&rsquo;re building a standing
                  order — one setup, a schedule that suits you, a negotiated rate and a menu you
                  can change week to week. Not open yet.
                </p>
              </div>
              <p className="text-[14px] font-bold leading-[18px] tracking-[0.14px] text-ck-amber lg:mt-3 lg:text-[13px] lg:font-extrabold lg:leading-[19px] lg:tracking-normal lg:text-ck-rustDeep">
                Mention it when our team calls and we&rsquo;ll set one up for you by hand.
              </p>
            </div>
          </aside>
        </div>
      </div>
      </div>

      {/* ── Mobile action bar ── */}
      {/*
        STICKY, not fixed. A fixed bar needs the page AND the footer to each
        reserve its height, and the page's reservation then shows as a dead
        band between the last card and the footer on every screen. Sticky
        needs neither: it rides the bottom of the viewport while there is page
        left, then comes to rest in its own space above the footer — which is
        what /create has always done.

        Figma 374:757 — cream ground (not white), a 17px box name over the
        count, and a 50px pill that keeps its height whether enabled or not.
      */}
      <div className="sticky bottom-0 z-40 bg-[#fff8f5f2] px-4 pb-[calc(12px+env(safe-area-inset-bottom,0px))] pt-3 shadow-[0px_-4px_20px_0px_#0000000f] backdrop-blur-[12px] lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[17px] font-bold leading-[22px] tracking-[-0.17px] text-ck-inkDeep">
              {boxType}-item box
            </div>
            <div className="text-[12px] leading-[16px] tracking-[0.12px] text-[#554338]">
              {guests || 0} boxes planned
            </div>
          </div>
          <button
            type="button"
            onClick={proceed}
            disabled={blocked || advancing}
            aria-busy={advancing}
            className="inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2 rounded-full bg-ck-amber px-8 py-4 text-[14px] font-bold leading-[18px] tracking-[0.14px] text-white transition disabled:bg-ck-mealRing disabled:text-[#55433880]"
          >
            {advancing && <ButtonSpinner size={14} />}
            Continue
            {/* Figma 498:12831 — an arrow, not a chevron. Inlined with
                currentColor because the frame only exports the disabled
                tone and the live button needs white. */}
            <svg aria-hidden="true" className="size-3 shrink-0" viewBox="0 0 12 12" fill="currentColor">
              <path d="M9.13125 6.75H0V5.25H9.13125L4.93125 1.05L6 0L12 6L6 12L4.93125 10.95L9.13125 6.75V6.75" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Pieces ───────────────────────────────────────────── */

/**
 * One numbered step.
 *
 * Two shells, one component. Figma 498:12483 runs the phone layout as bare
 * sections straight on the cream page — a 28px orange disc, a 20px title,
 * 24px between sections and nothing boxing them in. The white card and its
 * shadow belong to the desktop frame, where six sections of plain text on a
 * wide column would have no edges at all, so they are gated at `lg`.
 *
 * Nothing collapses any more: the frame prints all six open, and an earlier
 * chevron came from a frame this one supersedes.
 */
function Step({ n, title, done = false, children }) {
  return (
    <section className="lg:rounded-[22px] lg:bg-white lg:p-5 lg:drop-shadow-[0px_4px_10px_rgba(58,50,45,0.03)]">
      <div className="flex w-full items-center gap-[10px] text-left lg:gap-2">
        {/* The phone badge is the frame's: always the number, on orange. The
            desktop badge keeps the tick it already shipped with, which the
            progress rail duplicates for phones. */}
        <span
          className={`grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-bold leading-4 tracking-[0.24px] text-white lg:size-8 lg:text-[14px] lg:font-extrabold lg:tracking-normal lg:drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] ${
            done ? 'bg-ck-amber lg:bg-swiggy-green' : 'bg-ck-amber'
          }`}
        >
          <span className={done ? 'lg:hidden' : ''}>{n}</span>
          {done && (
            <svg aria-hidden="true" className="hidden lg:block" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m5 13 4 4L19 7" />
            </svg>
          )}
        </span>
        <h2 className="flex-1 text-[20px] font-bold leading-[26px] tracking-[-0.3px] text-ck-inkDeep lg:text-[18px] lg:font-extrabold lg:leading-normal lg:tracking-normal">{title}</h2>
      </div>
      <div className="mt-3 lg:mt-4">{children}</div>
    </section>
  );
}

function FieldLabel({ children }) {
  return (
    <span className="block text-[12px] font-bold leading-4 tracking-[0.24px] text-[#554338] sm:text-[14px] sm:leading-[18px] sm:tracking-[0.14px] sm:text-ck-inkDeep">
      {children}
    </span>
  );
}

function StepperBtn({ onClick, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid size-11 shrink-0 place-items-center rounded-full bg-ck-chipIdle text-ck-inkDeep transition hover:bg-ck-clay active:scale-95 sm:size-9"
    >
      {children}
    </button>
  );
}

function SummaryRow({ k, v }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1 lg:py-0">
      <dt className="text-[12px] leading-4 tracking-[0.12px] text-[#fbeee7b3] lg:text-[14px] lg:leading-[20px] lg:tracking-normal lg:text-ck-mute">{k}</dt>
      <dd className="text-[12px] font-bold leading-4 tracking-[0.12px] text-ck-cream2 lg:text-[14px] lg:font-extrabold lg:leading-[20px] lg:tracking-normal">{v}</dd>
    </div>
  );
}
