import React, { useState, useCallback, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import Seo from "../../../components/Seo";
import { IconMinus, IconPlus } from "../../../components/icons/Icons";
import box3Img from "../../assets/box3.png";
import box8Img from "../../assets/box8.png";
import { checkServiceability } from "../../services/pincodes";
import { carrierSavingPerBox, CO_BRAND_PRICE, BIODEGRADABLE_PRICE } from "../../services/pricing";
import biodegradableImg from "../../assets/biodegradable.png";
import carrierImg from "../../assets/carrier.png";
// Real food photography from the frame. The 3-item source was a screenshot of
// a web page with browser chrome baked in, so it is cropped to the food —
// worth replacing with a clean shot when one exists.
import box3Photo from "../../../assets/home/box-3-item.jpg";
import box8Photo from "../../../assets/home/box-8-item.jpg";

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
const MEALS = [
  { v: "Breakfast", icon: "🌅", hint: "7 – 10 AM" },
  { v: "Lunch/Dinner", icon: "🍛", hint: "the main meal" },
  { v: "Snacks", icon: "☕", hint: "4 – 7 PM" },
];

// Extends the original four. For CaterBox this is a label on the order —
// checkout replaces it with the packaging type — so the list is free to grow.
const OCCASIONS = [
  { v: "Birthday Party", label: "Birthday", icon: "🎂" },
  { v: "House Party", label: "House party", icon: "🏡" },
  { v: "Corporate Event", label: "Corporate", icon: "💼" },
  { v: "Kitty Party", label: "Kitty party", icon: "🫖" },
  { v: "Wedding Function", label: "Wedding", icon: "💍" },
  { v: "Housewarming", label: "Housewarming", icon: "🪔" },
  { v: "Anniversary", label: "Anniversary", icon: "❤️" },
  { v: "Baby Shower", label: "Baby shower", icon: "🍼" },
  { v: "Festival", label: "Festival", icon: "🎊" },
  { v: "Pooja / Ceremony", label: "Pooja", icon: "🙏" },
  { v: "Farewell", label: "Farewell", icon: "👋" },
  { v: "Get-together", label: "Get-together", icon: "🥳" },
];
/** 5-item box is paused; we serve 3 and 8. */
const BOX_OPTIONS = [
  { n: 3, blurb: "Two mains and a side", save: 7, img: box3Photo },
  { n: 8, blurb: "A full spread per guest", save: 15, img: box8Photo },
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
    { id: "cobrand", img: box8Img, title: "Customized packaging",
      price: `+₹${CO_BRAND_PRICE}/box`,
      desc: "Add your brand or event details to every box's sleeve." },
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

  const [selectedEvent, setSelectedEvent] = useState(OCCASIONS[0].v);
  const [guests, setGuests] = useState(50);
  const [pincode, setPincode] = useState("");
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

  // Typing one side fills the other — the two must total the headcount, so
  // making people do that arithmetic is only a way to generate errors.
  const setSplit = (field, raw) => {
    const total = Number(guests) || 0;
    const v = raw.replace(/\D/g, "");
    const other = Math.max(0, total - Number(v || 0));
    setDietConfig((c) => ({
      ...c,
      [field]: v,
      [field === "vegGuests" ? "nonVegGuests" : "vegGuests"]: v === "" ? "" : String(other),
    }));
  };

  const setGuestCount = (v) => {
    const next = v === "" ? "" : Math.min(MAX_GUESTS, Math.max(1, Number(v) || 0));
    setGuests(next);
    setErrors((p) => ({ ...p, guests: validateGuests(next) }));
  };

  const proceed = useCallback(async () => {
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
  }, [guests, pincode, boxType, mealSlot, packaging, dietConfig, navigate, selectedEvent]);

  const splitTotal = (Number(dietConfig.vegGuests) || 0) + (Number(dietConfig.nonVegGuests) || 0);
  const splitRemaining = (Number(guests) || 0) - splitTotal;
  const splitPct = {
    veg: splitTotal ? ((Number(dietConfig.vegGuests) || 0) / splitTotal) * 100 : 0,
    nonVeg: splitTotal ? ((Number(dietConfig.nonVegGuests) || 0) / splitTotal) * 100 : 0,
  };

  const blocked = !!validateGuests(guests) || !!validatePincode(pincode);


  /** Figma renders all six open with a chevron; mobile can collapse them. */
  const [open, setOpen] = useState({ 1: true, 2: true, 3: true, 4: true, 5: true, 6: true });
  const toggle = (n) => setOpen((o) => ({ ...o, [n]: !o[n] }));

  const occasionLabel =
    OCCASIONS.find((o) => o.v === selectedEvent)?.label ?? selectedEvent;

  return (
    <div className="min-h-screen bg-ck-cream pb-24 lg:pb-16">
      <Seo
        title="CaterBox meal boxes"
        description="Individually packed meal boxes for 30 to 500 guests across Bengaluru — pick your box, add live counters and artists, and we cook and deliver."
        path="/caterbox"
      />

      {/*
        Page header, from the frame (node 1:1441). Distinct from the global
        one: this route is the CaterBox product surface and carries its own
        nav, so App.tsx stands the shared header down for /caterbox rather
        than stacking two bars.
      */}
      <header className="sticky top-0 z-50 bg-[rgba(255,248,245,0.9)] shadow-[0px_1px_8px_0px_rgba(58,50,45,0.05)] backdrop-blur-[24px]">
        <div className="mx-auto flex h-16 max-w-[1152px] items-center gap-4 px-5 md:px-6">
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-full bg-ck-orange text-[17px]" aria-hidden="true">🍱</span>
            <span className="leading-tight">
              <span className="block text-[17px] font-bold tracking-[-0.425px] text-ck-inkDeep">CaterKart</span>
              <span className="block text-[9px] font-extrabold uppercase leading-[10px] tracking-[0.5px] text-ck-rustDeep">
                Bulk &amp; events
              </span>
            </span>
          </Link>

          <nav aria-label="CaterBox" className="ml-6 hidden items-center gap-1 md:flex">
            {[
              ['Packages', '/caterbox'],
              ['Menu Builder', '/caterbox/menu'],
              ['Live Tracker', '/caterbox/track'],
            ].map(([label, to]) => {
              // "Menu Builder" is the step this page leads into, and the frame
              // shows it as the active pill.
              const active = label === 'Menu Builder';
              return (
                <Link
                  key={label}
                  to={to}
                  aria-current={active ? 'page' : undefined}
                  className={
                    active
                      ? 'rounded-full bg-ck-clay px-4 py-1 text-[16px] text-[#6c6158]'
                      : 'rounded-full px-4 py-1 text-[14px] font-bold tracking-[0.14px] text-[#554338] transition hover:bg-ck-chipIdle'
                  }
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Link
              to="/contact"
              aria-label="Help and support"
              className="grid size-10 place-items-center rounded-full bg-ck-chipIdle text-ck-body transition hover:bg-ck-clay"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" /><path d="M12 17h.01" /></svg>
            </Link>
            <span className="flex items-center gap-2 rounded-full bg-[#fef1ea] p-1 pr-3">
              <span className="grid size-8 place-items-center rounded-full bg-ck-rustDeep text-[11px] font-extrabold text-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
                SU
              </span>
              <span className="hidden text-[12px] tracking-[0.12px] text-[#554338] sm:inline">Swiggy User</span>
            </span>
          </div>
        </div>
      </header>

      {/* ── Breadcrumb bar ── */}
      <div className="sticky top-16 z-40 border-b border-[rgba(222,193,176,0.3)] bg-ck-cream/90 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1152px] items-center gap-2 px-5 md:px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-ck-body transition hover:text-ck-orange"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 18l-6-6 6-6" /></svg>
            All options
          </Link>
          <span className="text-[rgba(87,66,54,0.35)]">/</span>
          <span className="text-[13px] font-extrabold text-ck-inkDeep">CaterBox</span>
          <span className="ml-auto hidden items-center gap-1.5 rounded-full bg-ck-chipIdle px-3 py-1 text-[11px] font-extrabold text-ck-rustDeep sm:inline-flex">
            Delivered by our kitchen
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-[1152px] px-5 pt-8 md:px-6 lg:pt-16">
        {/* ── Page intro + stepper ── */}
        <header className="max-w-[640px]">
          <h1 className="text-[26px] font-extrabold leading-[32px] tracking-[-0.8px] text-ck-inkDeep lg:text-[32px] lg:leading-[38px]">
            Configure your meal boxes
          </h1>
          <p className="mt-2 text-[14px] font-medium leading-[22px] text-ck-body lg:text-[15px]">
            Individually packed, cooked by our partner kitchens, delivered across Bengaluru.
            You&rsquo;ll pick the actual dishes on the next screen.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <span className="text-[12px] font-extrabold uppercase leading-[16px] tracking-[0.6px] text-ck-rustDeep">
              Step 1 of 6
            </span>
            <span className="text-[rgba(87,66,54,0.4)]">·</span>
            <span className="text-[12px] font-medium text-ck-body">
              Occasion, volume &amp; packaging setup
            </span>
          </div>
          {/* Figma shows a thin progress rail under the stepper. */}
          <div className="mt-3 h-1 w-full max-w-[280px] overflow-hidden rounded-full bg-ck-chipIdle">
            <div className="h-full w-1/6 rounded-full bg-ck-orange" />
          </div>
        </header>

        <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-12">
          {/* ══ LEFT: the six steps ══ */}
          <div className="flex flex-col gap-5 lg:col-span-8 lg:gap-7">
            <Step n={1} title="What's the occasion?" open={open[1]} onToggle={() => toggle(1)}>
              <div className="flex flex-wrap gap-2">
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

            <Step n={2} title="Guests & delivery" open={open[2]} onToggle={() => toggle(2)}>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <FieldLabel>Number of guests</FieldLabel>
                  <div className="mt-2 flex items-center justify-between rounded-[14px] border border-[rgba(222,193,176,0.6)] bg-white px-2 py-1.5">
                    <StepperBtn onClick={() => setGuestCount(Number(guests || 0) - 10)} label="Decrease guests">
                      <IconMinus size={16} />
                    </StepperBtn>
                    <input
                      value={guests}
                      onChange={(e) => setGuestCount(e.target.value)}
                      inputMode="numeric"
                      aria-label="Number of guests"
                      className="w-full bg-transparent text-center text-[24px] font-extrabold leading-[30px] tracking-[-0.48px] text-ck-inkDeep outline-none"
                    />
                    <StepperBtn onClick={() => setGuestCount(Number(guests || 0) + 10)} label="Increase guests">
                      <IconPlus size={16} />
                    </StepperBtn>
                  </div>
                  <div className="mt-2 flex gap-1.5">
                    {[50, 100, 200, 350].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setGuestCount(n)}
                        className={`rounded-full px-3 py-1 text-[12px] font-bold transition ${
                          Number(guests) === n ? 'bg-ck-panel text-ck-chipIdle' : 'bg-ck-chipIdle text-ck-body hover:bg-ck-clay'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  {errors.guests ? (
                    <p className="mt-2 text-[12px] font-bold text-swiggy-red">{errors.guests}</p>
                  ) : (
                    <p className="mt-2 text-[12px] text-ck-body/70">
                      That&rsquo;s {guests || 0} individually packed boxes.
                    </p>
                  )}
                </div>

                <div>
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
                    placeholder="560038"
                    aria-label="Delivery pincode"
                    className="mt-2 w-full rounded-[14px] border border-[rgba(222,193,176,0.6)] bg-white px-4 py-3 text-[15px] font-bold text-ck-inkDeep outline-none placeholder:font-medium placeholder:text-ck-body/40 focus:border-ck-orange"
                  />
                  {/* Live serviceability — the check already runs on debounce. */}
                  <p className="mt-2 text-[12px]">
                    {errors.pincode ? (
                      <span className="font-bold text-swiggy-red">{errors.pincode}</span>
                    ) : pinCheck.status === 'checking' ? (
                      <span className="text-ck-body/70">Checking coverage…</span>
                    ) : pinCheck.status === 'ok' ? (
                      <span className="font-bold text-swiggy-green">
                        We deliver here{pinCheck.area ? ` — ${pinCheck.area}` : ''}.
                      </span>
                    ) : pinCheck.status === 'no' ? (
                      <span className="font-bold text-swiggy-red">Sorry, we don&rsquo;t deliver to this pincode yet.</span>
                    ) : (
                      <span className="text-ck-body/70">Bengaluru service coverage check</span>
                    )}
                  </p>
                </div>
              </div>
            </Step>

            <Step n={3} title="Which meal?" open={open[3]} onToggle={() => toggle(3)}>
              <div className="grid gap-3 sm:grid-cols-3">
                {MEALS.map((m) => (
                  <button
                    key={m.v}
                    type="button"
                    onClick={() => setMealSlot(m.v)}
                    aria-pressed={mealSlot === m.v}
                    className={`flex h-[128px] flex-col items-start justify-between rounded-[20px] p-4 text-left transition ${
                      mealSlot === m.v
                        ? 'bg-ck-clay ring-2 ring-ck-orange'
                        : 'bg-ck-chipIdle hover:bg-ck-clay'
                    }`}
                  >
                    <span className="text-[22px]" aria-hidden="true">{m.icon}</span>
                    <span>
                      <span className="block text-[15px] font-extrabold text-ck-inkDeep">{m.v}</span>
                      <span className="block text-[12px] text-ck-body/70">{m.hint}</span>
                    </span>
                  </button>
                ))}
              </div>
            </Step>

            <Step n={4} title="Pick your box" open={open[4]} onToggle={() => toggle(4)}>
              <div className="grid gap-3 sm:grid-cols-2">
                {BOX_OPTIONS.map((b) => (
                  <button
                    key={b.n}
                    type="button"
                    onClick={() => setBoxType(b.n)}
                    aria-pressed={boxType === b.n}
                    className={`overflow-hidden rounded-[20px] text-left transition ${
                      boxType === b.n ? 'bg-ck-clay ring-2 ring-ck-orange' : 'bg-ck-chipIdle hover:bg-ck-clay'
                    }`}
                  >
                    <span className="relative block">
                      <img src={b.img} alt="" className="h-[150px] w-full object-cover" />
                      <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-ck-rustDeep">
                        {b.n === 3 ? 'Popular Choice' : 'Banquet Thali'}
                      </span>
                    </span>
                    <span className="block p-4">
                      <span className="block text-[15px] font-extrabold text-ck-inkDeep">{b.n}-item box</span>
                      <span className="block text-[12px] text-ck-body/70">{b.blurb}</span>
                      <span className="mt-2 block text-[11px] font-bold text-ck-rustDeep">
                        {b.n === 3 ? 'Portioned perfectly for seated dining' : 'Includes starters, desserts & breads'}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-3 flex items-center gap-2 rounded-[14px] bg-ck-chipIdle px-4 py-2.5 text-[12px] font-medium text-ck-body">
                <span aria-hidden="true">ⓘ</span>
                The 5-item box is paused while we tighten the menu.
              </p>
            </Step>

            <Step n={5} title="Pick your packaging" open={open[5]} onToggle={() => toggle(5)}>
              {/*
                Prices come from services/pricing, not from the Figma labels:
                the carrier saving is a function of box size, so a hardcoded
                "−₹7/box" would be wrong the moment someone picks the 8-item box.
              */}
              <div className="flex flex-col gap-2.5">
                {PACKAGING_OPTIONS(boxType).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setPackaging(o.id)}
                    aria-pressed={packaging === o.id}
                    className={`flex items-center gap-3.5 rounded-[18px] p-3.5 text-left transition ${
                      packaging === o.id ? 'bg-ck-clay ring-2 ring-ck-orange' : 'bg-ck-chipIdle hover:bg-ck-clay'
                    }`}
                  >
                    <img src={o.img} alt="" className="size-12 shrink-0 rounded-[12px] bg-white object-contain p-1" />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-extrabold text-ck-inkDeep">{o.title}</span>
                        {o.price && <span className="text-[11px] font-extrabold text-ck-rustDeep">{o.price}</span>}
                        {o.eco && (
                          <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-swiggy-green">
                            Eco-friendly
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block text-[12px] leading-[17px] text-ck-body/80">{o.desc}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={`grid size-5 shrink-0 place-items-center rounded-full border-2 ${
                        packaging === o.id ? 'border-ck-orange' : 'border-[rgba(87,66,54,0.25)]'
                      }`}
                    >
                      {packaging === o.id && <span className="size-2.5 rounded-full bg-ck-orange" />}
                    </span>
                  </button>
                ))}
              </div>
            </Step>

            <Step n={6} title="Veg or mixed?" open={open[6]} onToggle={() => toggle(6)}>
              {/*
                Non-veg is not on the menu yet. Shown rather than hidden, and
                disabled with the reason on it: a visitor who came looking for
                it learns we know it is missing, instead of silently not
                finding it and assuming we only ever do veg.
              */}
              <div className="flex flex-wrap items-center gap-2.5">
                {[
                  ['veg-only', '🟢 Pure veg', false],
                  ['veg+nonveg', '🔴 Veg + non-veg', true],
                ].map(([mode, label, soon]) => (
                  <button
                    key={mode}
                    type="button"
                    disabled={soon}
                    onClick={() => !soon && setDietConfig((c) => ({ ...c, dietMode: mode }))}
                    aria-pressed={!soon && dietConfig.dietMode === mode}
                    title={soon ? 'Non-veg menu coming soon' : undefined}
                    className={`rounded-full px-5 py-2.5 text-[14px] font-bold transition ${
                      soon
                        ? 'cursor-not-allowed bg-ck-chipIdle/50 text-ck-body/40'
                        : dietConfig.dietMode === mode
                          ? 'bg-ck-clay text-ck-inkDeep ring-2 ring-ck-orange'
                          : 'bg-ck-chipIdle text-ck-body hover:bg-ck-clay'
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <span className="rounded-full bg-ck-butter px-3 py-1 text-[11px] font-bold uppercase tracking-[0.4px] text-ck-rust">
                  Non-veg coming soon
                </span>
              </div>

              {/* The split only appears once it is needed, and each side fills
                  the other so nobody has to do the arithmetic. */}
              {dietConfig.dietMode === 'veg+nonveg' && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <FieldLabel>Veg guests</FieldLabel>
                    <input
                      value={dietConfig.vegGuests}
                      onChange={(e) => setSplit('vegGuests', e.target.value)}
                      inputMode="numeric"
                      className="mt-1.5 w-full rounded-[14px] border border-[rgba(222,193,176,0.6)] bg-white px-4 py-2.5 text-[15px] font-bold text-ck-inkDeep outline-none focus:border-ck-orange"
                    />
                  </div>
                  <div>
                    <FieldLabel>Non-veg guests</FieldLabel>
                    <input
                      value={dietConfig.nonVegGuests}
                      onChange={(e) => setSplit('nonVegGuests', e.target.value)}
                      inputMode="numeric"
                      className="mt-1.5 w-full rounded-[14px] border border-[rgba(222,193,176,0.6)] bg-white px-4 py-2.5 text-[15px] font-bold text-ck-inkDeep outline-none focus:border-ck-orange"
                    />
                  </div>
                  {splitRemaining !== 0 && (
                    <p className="text-[12px] font-bold text-swiggy-red sm:col-span-2">
                      {splitRemaining > 0
                        ? `${splitRemaining} guest${splitRemaining === 1 ? '' : 's'} still to assign.`
                        : `${-splitRemaining} too many — the split must total ${guests}.`}
                    </p>
                  )}
                </div>
              )}
              {mealError && <p className="mt-3 text-[12px] font-bold text-swiggy-red">{mealError}</p>}
            </Step>
          </div>

          {/* ══ RIGHT: live order summary ══ */}
          <aside className="flex flex-col gap-5 lg:col-span-4 lg:sticky lg:top-32 lg:self-start">
            <div className="rounded-[24px] bg-ck-panel p-5 shadow-[0px_16px_18px_rgba(54,47,43,0.22)]">
              <div className="flex items-center justify-between">
                <h2 className="text-[20px] font-extrabold leading-[30px] tracking-[-0.48px] text-ck-cream2 lg:text-[24px]">
                  Your order
                </h2>
                <span className="rounded-full bg-ck-orange px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white">
                  Live estimate
                </span>
              </div>

              <dl className="mt-4 flex flex-col gap-2.5">
                <SummaryRow k="Occasion" v={occasionLabel} />
                <SummaryRow k="Guests" v={guests || '—'} />
                <SummaryRow k="Meal" v={mealSlot} />
                <SummaryRow k="Box" v={`${boxType}-item`} />
                <SummaryRow k="Diet" v={dietConfig.dietMode === 'veg-only' ? 'Pure veg' : 'Veg + non-veg'} />
                <SummaryRow k="Pincode" v={pincode || '—'} />
                <SummaryRow k="Packaging" v={PACKAGING_LABEL[packaging]} />
              </dl>

              <p className="mt-4 text-[12px] leading-[17px] text-ck-mute">
                No payment yet — 50% advance is taken at checkout.
              </p>
              <p className="mt-2 rounded-full bg-[rgba(248,235,228,0.08)] px-3 py-1.5 text-center text-[11px] font-bold text-ck-mute">
                ₹0 platform fee · ₹0 delivery fee · GST invoice
              </p>

              <button
                type="button"
                onClick={proceed}
                disabled={blocked}
                className="mt-4 w-full rounded-full bg-ck-orange px-6 py-3.5 text-[17px] font-bold tracking-[-0.17px] text-white transition disabled:cursor-not-allowed disabled:bg-[rgba(248,235,228,0.12)] disabled:text-ck-mute"
              >
                Continue to menu selection →
              </button>
            </div>

            <div className="rounded-[20px] bg-ck-clay p-5">
              <span className="inline-flex rounded-full bg-ck-panel px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-ck-chipIdle">
                CaterBox subscription
              </span>
              <h3 className="mt-2.5 text-[17px] font-extrabold leading-[23px] text-ck-inkDeep">
                Feeding the same people every week?
              </h3>
              <p className="mt-1.5 text-[13px] leading-[19px] text-ck-body">
                Set it up once and we deliver on a schedule — weekly invoices, a negotiated
                rate, and the menu can change week to week.
              </p>
              <Link
                to="/caterbox/subscription"
                className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-extrabold text-ck-rustDeep hover:underline"
              >
                Set up a subscription →
              </Link>
            </div>
          </aside>
        </div>
      </div>

      {/* ── Mobile sticky action bar ── */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[rgba(222,193,176,0.4)] bg-white/95 px-5 py-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-extrabold text-ck-inkDeep">{boxType}-item box</div>
            <div className="text-[12px] text-ck-body/70">{guests || 0} boxes planned</div>
          </div>
          <button
            type="button"
            onClick={proceed}
            disabled={blocked}
            className="shrink-0 rounded-full bg-ck-orange px-6 py-3 text-[14px] font-extrabold text-white disabled:bg-ck-chipIdle disabled:text-ck-body/50"
          >
            Continue →
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Pieces ───────────────────────────────────────────── */

/**
 * One numbered step card.
 *
 * Collapsible, because the mobile frame gives every section a chevron and
 * the page is six steps long on a 390px screen. Always expanded from `lg`
 * up, where the whole form fits and collapsing it would only hide work.
 */
function Step({ n, title, open, onToggle, children }) {
  return (
    <section className="rounded-[22px] bg-white p-5 drop-shadow-[0px_4px_10px_rgba(58,50,45,0.03)]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-2 text-left lg:cursor-default"
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ck-amber text-[14px] font-extrabold text-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
          {n}
        </span>
        <h2 className="flex-1 text-[17px] font-extrabold text-ck-inkDeep lg:text-[18px]">{title}</h2>
        <svg
          aria-hidden="true"
          className={`size-4 text-ck-body transition-transform lg:hidden ${open ? 'rotate-180' : ''}`}
          viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div className={`${open ? 'block' : 'hidden'} mt-4 lg:block`}>{children}</div>
    </section>
  );
}

function FieldLabel({ children }) {
  return (
    <span className="text-[14px] font-bold leading-[18px] tracking-[0.14px] text-ck-inkDeep">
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
      className="grid size-9 shrink-0 place-items-center rounded-full bg-ck-chipIdle text-ck-inkDeep transition hover:bg-ck-clay active:scale-95"
    >
      {children}
    </button>
  );
}

function SummaryRow({ k, v }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-[14px] leading-[20px] text-ck-mute">{k}</dt>
      <dd className="text-[14px] font-extrabold leading-[20px] text-ck-cream2">{v}</dd>
    </div>
  );
}
