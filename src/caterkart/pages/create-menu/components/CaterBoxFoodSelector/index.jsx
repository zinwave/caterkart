import React, { useRef, useState, useEffect } from "react";
import { IconClose, IconGift, IconMapPin, IconShield, IconStar, IconUsers, IconUtensils, IconAlertTriangle } from "../../../../../components/icons/Icons";
import { fetchCombos } from "../../../../services/combos";
import { occasionFor } from "../../../../data/occasions";
import { fetchPublicVendor } from "../../../../services/vendors";
import { fetchReviews } from "../../../../services/reviews";
import { carrierSavingPerBox, CO_BRAND_PRICE, BIODEGRADABLE_PRICE } from "../../../../services/pricing";
import PackagingOptions, { packagingOptionList } from "../../../../components/packagingOptions";
import icEdit from "../../../../assets/figma/ic-edit.svg";
import icArrowRight from "../../../../assets/figma/ic-arrow-right.svg";
import icComboCheck from "../../../../assets/figma/ic-combo-check.svg";
import icCaret from "../../../../assets/figma/ic-caret.svg";
import icTickBox from "../../../../assets/figma/ic-tick-box.svg";
import "./styles.scss";

// read-only or interactive star row
const Stars = ({ value = 0, onPick }) => (
  <span className={`cbStars ${onPick ? "cbStars--input" : ""}`} role={onPick ? "radiogroup" : "img"} aria-label={`${value} star`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <button
        key={n}
        type="button"
        className={`cbStar ${n <= Math.round(value) ? "is-on" : ""}`}
        onClick={onPick ? () => onPick(n) : undefined}
        tabIndex={onPick ? 0 : -1}
        aria-label={`${n} star`}
      >
        <IconStar />
      </button>
    ))}
  </span>
);

/**
 * How many combo cards sit in a row right now — 2 from tablet up, 1 on
 * phones.
 *
 * Two, not three: at three the left column gives each card about 215px, and
 * the longer combo names ("South Indian Meals ( Mini )", "North Indian
 * Non-Veg Thali") wrapped to a second line, so cards in the same row ended up
 * different heights. Two leaves roughly 330px, which every name in the
 * catalogue clears on one line.
 *
 * This is read in JS rather than left to CSS because the customise panel is
 * placed per ROW (see the grid below), so the component has to know where the
 * row boundaries fall. matchMedia rather than a resize listener: it fires only
 * when a boundary is actually crossed.
 */
const BREAKPOINTS = ["(min-width: 1180px)", "(min-width: 1024px)", "(min-width: 640px)"];

const useComboColumns = () => {
  /*
   * Not monotonic, and deliberately so. The order rail appears at 1024 but
   * the page container does not reach its cap until 1180, so 1024–1179 is
   * the narrowest the left column ever gets — about 440px, which is 208px a
   * card and back to wrapping. That band drops to a single column; above and
   * below it there is room for two.
   */
  const read = () => {
    if (typeof window === "undefined" || !window.matchMedia) return 2;
    const [wide, rail, tablet] = BREAKPOINTS.map((q) => window.matchMedia(q).matches);
    if (wide) return 2;
    if (rail) return 1;
    return tablet ? 2 : 1;
  };

  const [cols, setCols] = useState(read);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const queries = BREAKPOINTS.map((q) => window.matchMedia(q));
    const sync = () => setCols(read());
    queries.forEach((q) => q.addEventListener("change", sync));
    return () => queries.forEach((q) => q.removeEventListener("change", sync));
  }, []);

  return cols;
};

/**
 * The statutory veg / non-veg mark: a filled dot inside a squared outline,
 * green or brown-red. Drawn rather than imported so it inherits the card's
 * size, and shown on EVERY card once a mixed order is being built — on a
 * pure-veg order the whole list is veg, so a green mark on all six is noise.
 */
const DietMark = ({ veg }) => (
  <span
    title={veg ? "Vegetarian" : "Non-vegetarian"}
    aria-label={veg ? "Vegetarian" : "Non-vegetarian"}
    className={`grid size-[13px] shrink-0 place-items-center rounded-[2px] border ${
      veg ? "border-ck-ocVeg" : "border-swiggy-red"
    }`}
  >
    <span
      aria-hidden="true"
      className={`size-[6px] rounded-full ${veg ? "bg-ck-ocVeg" : "bg-swiggy-red"}`}
    />
  </span>
);

// =====================================================
// CaterBox food selector — Figma 1:2796 ("your box"), with the rail's order
// summary from 223:16434.
//
// Two columns: the configurator feed on the left (packaging, then combos with
// the customise panel nested under whichever is selected) and a sticky dark
// rail on the right carrying the order summary and Checkout.
//
// That rail is why this component grew: the frame moves three things into it
// that used to live elsewhere on the page — the event recap and its edit
// button (EventSummary), this component's own header, and the page's
// full-width Checkout bar. The page now hands down `onCheckout` and
// `onEditPreset` and renders none of them itself for the CaterBox path.
//
// The rail carries no photograph. It used to show a render of the chosen
// packaging on a lit stage; 223:16434 replaces that with the itemised bill,
// which is what the summary is for — the packaging section below already
// shows each option full-size, and the stage pushed the total off a laptop
// screen. Everything in the summary is derived from the live selection; the
// frame's "Ghee Masala Dosa", "Standard (50 boxes)" and ₹5,850 are sample
// data, not copy.
// =====================================================

const CaterBoxFoodSelector = ({
  menuItems = {},
  boxType = 3,
  mealSlot,
  eventType,
  guests,
  dietConfig = {},
  initialReusableCarrier = false,
  initialPackaging = null,
  onSelectionChange,
  onCheckout,
  onEditPreset,
  vendorOpen = false,
  onVendorOpenChange,
  onVendorResolved,
}) => {
  const vegOnly = dietConfig.dietMode === "veg-only";
  // What the order is FOR. It is chosen first on the configure screen and
  // then never shown again, which made the recap read as a box spec rather
  // than an event — so it leads the chips.
  const occasion = occasionFor(eventType);
  const boxes = Number(guests) || 0;
  const count = Number(boxType) || 3;

  /*
   * The head counts each track bills against. The configure screen validates
   * that the split totals the guest count before it lets anyone through, but
   * the edit sheet can flip to mixed without one — so fall back to an even
   * split rather than billing zero boxes.
   */
  const splitVeg = Number(dietConfig.vegGuests) || 0;
  const splitNonVeg = Number(dietConfig.nonVegGuests) || 0;
  // Both sides must be positive to count as a split. A mixed order whose
  // non-veg side is zero is the common case straight after flipping the
  // toggle — vegGuests is still the full head count — and taking it at face
  // value would drop the non-veg track entirely, which looks like the
  // feature is broken rather than un-filled.
  const haveSplit = splitVeg > 0 && splitNonVeg > 0;
  const vegCount = vegOnly ? boxes : haveSplit ? splitVeg : Math.ceil(boxes / 2);
  const nonVegCount = vegOnly ? 0 : haveSplit ? splitNonVeg : Math.floor(boxes / 2);

  const TRACKS = vegOnly
    ? [{ key: "veg", veg: true, guests: boxes, title: null }]
    : [
        { key: "veg", veg: true, guests: vegCount, title: "Veg box" },
        { key: "nonveg", veg: false, guests: nonVegCount, title: "Non-veg box" },
      ];

  // ---- combos (fixed price) ----
  const [combos, setCombos] = useState([]);
  const [loaded, setLoaded] = useState(false);
  // Distinct from "none for this slot": a failed request must not be
  // reported as an empty catalogue, which is what it looked like before.
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  /*
   * Selection is per TRACK, not per order. A pure-veg order has one track
   * covering every guest; a mixed order has two — a veg box for the veg
   * guests and a non-veg box for the rest — each chosen, customised and
   * billed separately against its own head count.
   *
   * { [trackKey]: { id, choices: {itemIndex: option}, picked: [addOnName] } }
   */
  const [sel, setSel] = useState({});
  const patchTrack = (key, patch) =>
    setSel((p) => ({ ...p, [key]: { id: null, choices: {}, picked: [], ...p[key], ...patch } }));
  // packaging choice — mutually exclusive: "" | "biodegradable" | "cobrand" | "carrier"
  // "plain" from the configure screen means the same thing as "" here.
  const [packaging, setPackaging] = useState(
    initialPackaging && initialPackaging !== "plain"
      ? initialPackaging
      : initialReusableCarrier
        ? "carrier"
        : "",
  );
  const coBranded = packaging === "cobrand";       // customized (branded) sleeve, +₹/box
  const biodegradable = packaging === "biodegradable"; // compostable eco packaging, +₹/box
  const reusableCarrier = packaging === "carrier"; // returnable carriers (eco discount at checkout)

  /* Phones show the chosen packaging as a one-line card; the full list lives
     in a bottom sheet behind Edit (Figma 505:21855). Desktop keeps the list
     inline, where four rows cost nothing. */
  const [packSheet, setPackSheet] = useState(false);

  // Tell the shared footer how much room this page's fixed bar needs.
  // The dialog lives here (it is built from combo + vendor data this
  // component already holds) but is opened from the breadcrumb bar, which the
  // page owns — hence controlled from above rather than local state.
  const showVendor = vendorOpen;
  const setShowVendor = (next) => onVendorOpenChange?.(next);
  const [vendorInfo, setVendorInfo] = useState(null);
  const [reviewData, setReviewData] = useState({ summary: { average: 0, count: 0 }, reviews: [] });

  useEffect(() => {
    let active = true;
    setLoaded(false);
    setLoadError(false);
    fetchCombos({
      mealSlot,
      boxType: count,
      veg: vegOnly || undefined,
      area: dietConfig.serviceArea || undefined,
    })
      .then((d) => {
        if (!active) return;
        // The cap is a guard against an unbounded admin list, not a curation
        // rule. Six was set when a slot held five or six combos; a mixed
        // Lunch/Dinner order now has thirteen, and silently dropping seven of
        // them made half the catalogue unreachable. Twelve is four full rows
        // of the 3-across grid.
        setCombos((Array.isArray(d) ? d : []).filter((c) => c.active !== false));
        // Start with every combo closed. Auto-opening the first one put a
        // customise panel on screen before anyone had chosen anything, which
        // read as a decision already made — and pushed the other combos below
        // the fold, so the list looked shorter than it is.
        setSel({});
      })
      .catch(() => { if (active) { setCombos([]); setSel({}); setLoadError(true); } })
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, [mealSlot, count, vegOnly, dietConfig.serviceArea, reloadKey]);

  const comboById = (id) => combos.find((c) => c._id === id) || null;
  const trackCombo = (key) => comboById(sel[key]?.id);
  // Every track has to be answered before the order is complete.
  const chosenTracks = TRACKS.filter((t) => t.guests > 0);
  const allChosen = chosenTracks.length > 0 && chosenTracks.every((t) => trackCombo(t.key));

  /*
   * The cap is a guard against an unbounded admin list, not a curation rule.
   * It is applied PER TRACK: a mixed Lunch/Dinner order has six veg and seven
   * non-veg boxes, and a single list-wide cap would have starved one side of
   * the split depending on alphabetical order.
   */
  const combosFor = (track) =>
    combos.filter((c) => (c.veg !== false) === track.veg).slice(0, 12);

  // The combo grid, chunked into the rows it is actually drawn as, so the
  // customise panel can be interjected beneath the row that holds the open
  // card (Figma 143:3188).
  const cols = useComboColumns();
  const rowsFor = (track) => {
    const list = combosFor(track);
    const out = [];
    for (let i = 0; i < list.length; i += cols) out.push(list.slice(i, i + cols));
    return out;
  };

  // valid options for a choice slot, as { name, price } (price = add-on over base).
  // Falls back to category-derived names (no add-on) for legacy combos.
  const optionObjs = (it) => {
    const raw = Array.isArray(it && it.options) ? it.options : [];
    const objs = raw
      .map((o) => (typeof o === "string" ? { name: o, price: 0 } : { name: o && o.name, price: Number(o && o.price) || 0 }))
      .filter((o) => o.name);
    if (objs.length) return objs;
    if (it && it.category && menuItems[it.category]) {
      return Object.values(menuItems[it.category])
        .filter((item) => item && !(vegOnly && item.veg === false))
        .map((item) => ({ name: item.name, price: 0 }))
        .filter((o) => o.name);
    }
    return [];
  };

  // add-on price for the chosen option in a choice slot, for one track
  const optAddOn = (it, idx, choices) => {
    const opts = optionObjs(it);
    const name = choices?.[idx] || opts[0]?.name;
    return Number(opts.find((o) => o.name === name)?.price) || 0;
  };

  // per-box price = base + chosen-option add-ons (the food in the box).
  // Recommended add-ons and co-branded packaging are billed as SEPARATE line
  // items (see the emit below), so they are NOT clubbed into this price.
  const unitPrice = (combo, choices) => {
    const base = Number(combo.price) || 0;
    const choiceAdd = (combo.items || []).reduce(
      (sum, it, idx) => sum + (it && it.kind === "choice" ? optAddOn(it, idx, choices) : 0),
      0
    );
    return base + choiceAdd;
  };

  // The selected add-ons (recommended add-ons + co-branded packaging), each with
  // a per-box price. Billed separately from the combo.
  const selectedAddOns = (combo, picked = []) =>
    (combo.addOns || [])
      .filter((a) => picked.includes(a.name))
      .map((a) => ({ name: a.name, price: Number(a.price) || 0 }))
      .filter((a) => a.price > 0);

  /*
   * Packaging is one choice for the whole order, not per box, so its
   * surcharge is billed once against every guest rather than added to each
   * track — otherwise a mixed order would be charged for it twice.
   */
  const packagingAddOns = [
    coBranded && { name: "Customized packaging", price: CO_BRAND_PRICE },
    biodegradable && { name: "Biodegradable packaging", price: BIODEGRADABLE_PRICE },
  ].filter(Boolean);

  // No automatic bulk discount — any discount is negotiated by the team during
  // quote generation. Box bill is simply price per box × number of boxes.
  /** One track's bill: its box, its add-ons, its own head count. */
  const billTrack = (track) => {
    const combo = trackCombo(track.key);
    if (!combo) return null;
    const t = sel[track.key] || {};
    const unit = unitPrice(combo, t.choices);
    const addOns = selectedAddOns(combo, t.picked);
    const qty = track.guests || 0;
    return {
      track,
      combo,
      choices: t.choices || {},
      unit,
      qty,
      addOns,
      subtotal: unit * qty,
      addOnsSubtotal: addOns.reduce((n, a) => n + a.price * qty, 0),
    };
  };

  // Default each choice slot to its first option the moment a track's combo
  // is chosen, so an untouched customise panel still prices correctly.
  const selectedIds = TRACKS.map((t) => sel[t.key]?.id || "").join("|");
  useEffect(() => {
    setSel((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const t of TRACKS) {
        const cur = next[t.key];
        if (!cur?.id) continue;
        const combo = comboById(cur.id);
        if (!combo || Object.keys(cur.choices || {}).length) continue;
        const init = {};
        (combo.items || []).forEach((it, idx) => {
          if (it && it.kind === "choice") init[idx] = optionObjs(it)[0]?.name || "";
        });
        next[t.key] = { ...cur, choices: init };
        changed = true;
      }
      return changed ? next : prev;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIds, combos]);

  const bills = TRACKS.map(billTrack).filter(Boolean);

  // emit the selection — one combo line per track, plus its add-ons
  useEffect(() => {
    if (!bills.length) { onSelectionChange?.({ Items: [] }); return; }
    const items = [];
    for (const b of bills) {
      const resolved = (b.combo.items || [])
        .map((it, idx) =>
          it && it.kind === "choice"
            ? b.choices[idx] || optionObjs(it)[0]?.name || it.label
            : it.name || it,
        )
        .filter(Boolean);
      // The combo box (food only). Carries the packaging flags for downstream
      // label / event-type logic; its price excludes add-ons.
      items.push({
        id: `combo-${b.track.key}-${b.combo._id}`,
        name: vegOnly ? b.combo.name : `${b.track.title} — ${b.combo.name}`,
        isCombo: true,
        veg: b.track.veg,
        dietTrack: b.track.key,
        vendor: b.combo.vendor || "",
        comboItems: resolved,
        comboCommon: b.combo.commonItems || [],
        comboAddOns: b.addOns,
        coBranded,
        biodegradable,
        reusableCarrier,
        quantity: b.qty,
        pricePerItem: b.unit,
        price: b.subtotal,
        bulkDiscountPct: 0,
      });
      // Each selected add-on as its own bill line: per-box price × that
      // track's boxes.
      b.addOns.forEach((a, i) => {
        items.push({
          id: `addon-${b.track.key}-${b.combo._id}-${i}`,
          name: vegOnly ? a.name : `${a.name} (${b.track.title.toLowerCase()})`,
          isAddOn: true,
          dietTrack: b.track.key,
          vendor: b.combo.vendor || "",
          quantity: b.qty,
          pricePerItem: a.price,
          price: a.price * b.qty,
          bulkDiscountPct: 0,
        });
      });
    }
    // Packaging is one choice for the order, so it bills once across all
    // guests rather than once per track.
    packagingAddOns.forEach((a, i) => {
      items.push({
        id: `addon-packaging-${i}`,
        name: a.name,
        isAddOn: true,
        vendor: bills[0].combo.vendor || "",
        quantity: boxes,
        pricePerItem: a.price,
        price: a.price * boxes,
        bulkDiscountPct: 0,
      });
    });
    onSelectionChange?.({ Items: items });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(sel), packaging, combos, boxes, vegCount, nonVegCount]);

  /** Choosing a combo for one track; clicking the open one closes it. */
  const pickCombo = (trackKey, id) =>
    setSel((p) => {
      const open = p[trackKey]?.id === id;
      return { ...p, [trackKey]: { id: open ? null : id, choices: {}, picked: [] } };
    });

  // load the fulfilling vendor's public profile (FSSAI, areas, kitchen media)
  const fulfilVendorName = bills[0]?.combo?.vendor || "";
  useEffect(() => {
    if (!fulfilVendorName) { setVendorInfo(null); return; }
    let active = true;
    fetchPublicVendor(fulfilVendorName)
      .then((v) => { if (active) setVendorInfo(v); })
      .catch(() => { if (active) setVendorInfo(null); });
    return () => { active = false; };
  }, [fulfilVendorName]);

  // load reviews when the vendor modal is opened
  const loadReviews = (name) => {
    if (!name) return;
    fetchReviews(name)
      .then((d) => setReviewData(d || { summary: { average: 0, count: 0 }, reviews: [] }))
      .catch(() => setReviewData({ summary: { average: 0, count: 0 }, reviews: [] }));
  };
  useEffect(() => {
    if (showVendor && fulfilVendorName) loadReviews(fulfilVendorName);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showVendor, fulfilVendorName]);

  // the vendor fulfilling this box for the customer's area
  const fulfilVendor = bills[0]?.combo?.vendor || combos.find((c) => c.vendor)?.vendor || "";

  useEffect(() => {
    onVendorResolved?.(fulfilVendor);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fulfilVendor]);

  /*
   * The summary's one-line recap, in place of the chip row the rail used to
   * carry: the same facts, but set as a subtitle under the heading the way
   * the design has it. Parts that aren't chosen yet simply drop out.
   */
  const recapLine = [
    occasion?.label,
    mealSlot,
    count ? `${count}-item box` : null,
    boxes ? `${boxes} ${boxes === 1 ? "guest" : "guests"}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  /**
   * "Dosa Combo · Ghee Masala Dosa" — the box, then whatever was chosen in it.
   *
   * A box with two choice slots can legitimately have the same dish in both.
   * Repeating the name reads like a rendering fault, so equal picks collapse
   * to "Veg Curry × 2" — the second portion is still stated, just once.
   */
  const comboLine = (bl) => {
    const picked = (bl.combo.items || [])
      .map((it, idx) =>
        it && it.kind === "choice" ? bl.choices[idx] || optionObjs(it)[0]?.name || "" : "",
      )
      .filter(Boolean);
    const counts = new Map();
    picked.forEach((n) => counts.set(n, (counts.get(n) || 0) + 1));
    const parts = [...counts].map(([n, c]) => (c > 1 ? `${n} × ${c}` : n));
    return [bl.combo.name, ...parts].join(" · ");
  };

  const packagingName = reusableCarrier
    ? "Reusable carriers"
    : biodegradable
      ? "Biodegradable"
      : coBranded
        ? "Customized"
        : "Standard";

  const packagingSubtotal = packagingAddOns.reduce((n, a) => n + a.price * (boxes || 0), 0);
  const carrierOff = reusableCarrier ? carrierSavingPerBox(count) : 0;
  const carrierSaving = carrierOff * (boxes || 0);
  const grossTotal = bills.reduce((n, b) => n + b.subtotal + b.addOnsSubtotal, 0);
  const netTotal = bills.length
    ? Math.max(0, grossTotal + packagingSubtotal - carrierSaving)
    : 0;

  /*
   * No bottom padding on this section. The action bar at its foot is sticky
   * and lives inside it, so a padding-bottom here becomes the floor the bar
   * stops at — which showed up as a dead band above the footer.
   */
  return (
    <section aria-label="Choose your box">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_480px]">
        {/* ── Configurator feed ───────────────────────────────── */}
        <div className="ck-enter flex min-w-0 flex-col gap-8 lg:gap-10">
          {combos.length > 0 ? (
            <>
              {/* ── Section 1: combos ── */}
              {/*
                One block per diet track. A pure-veg order renders a single
                unlabelled block over every guest; a mixed order renders two,
                each with its own head count, its own filtered grid and its
                own customise panel, so the veg and non-veg boxes are chosen
                and priced independently.
              */}
              {TRACKS.filter((t) => t.guests > 0).map((track) => {
                const rows = rowsFor(track);
                const t = sel[track.key] || {};
                const openCombo = trackCombo(track.key);
                return (
                  <div key={track.key} className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-xs font-bold uppercase leading-4 tracking-[0.6px] text-neutral-800">
                        <span className="h-2 w-2 shrink-0 rounded-full bg-ck-cbPick" />
                        {track.title
                          ? `${track.title} — pick one`
                          : "Pick a combo, then customise it"}
                      </span>
                      {!vegOnly && (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
                            track.veg
                              ? "bg-emerald-50 text-ck-ocVeg"
                              : "bg-rose-50 text-swiggy-red"
                          }`}
                        >
                          <DietMark veg={track.veg} />
                          For {track.guests} {track.guests === 1 ? "guest" : "guests"}
                        </span>
                      )}
                    </div>

                    {rows.length === 0 && (
                      <p className="rounded-2xl border border-dashed border-stone-200 bg-white/60 px-4 py-6 text-center text-[13px] text-neutral-500">
                        No {track.veg ? "vegetarian" : "non-vegetarian"} {count}-item
                        boxes for {mealSlot || "this meal"} yet.
                      </p>
                    )}

                    {/*
                      The grid runs row by row rather than as one flat grid,
                      because the customise panel has to land *under the row
                      that holds the selected card* — spanning the full width,
                      with its little arrow pointing up at that card. A flat
                      grid with a col-span-full child would only place it
                      correctly if the child's source index were a multiple of
                      the column count, which changes at every breakpoint;
                      chunking by the live column count keeps it right.
                    */}
                    {rows.map((row, r) => {
                      const selIdx = row.findIndex((c) => c._id === t.id);
                      return (
                        <div key={r} className="flex flex-col gap-4">
                          <div
                            className="grid gap-4"
                            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                          >
                            {row.map((c) => {
                              const on = t.id === c._id;
                              const slots = (c.items || []).filter((it) => it && it.kind === "choice");
                              const deltas = slots.map((it) =>
                                optionObjs(it).map((o) => Number(o.price) || 0),
                              );
                              const fromPrice = deltas.some((ds) => ds.some((d) => d !== 0));
                              const minPrice =
                                Number(c.price || 0) +
                                deltas.reduce((n, ds) => n + (ds.length ? Math.min(...ds) : 0), 0);
                              return (
                                <button
                                  key={c._id}
                                  type="button"
                                  onClick={() => pickCombo(track.key, c._id)}
                                  aria-pressed={on}
                                  className={`flex min-h-[64px] items-center gap-3 rounded-2xl border p-[13px] text-left transition sm:min-h-[80px] sm:flex-col sm:items-start sm:justify-between sm:gap-0 sm:p-[17px] ${
                                    on
                                      ? "border-ck-cbPick bg-ck-cbCardOn shadow-[0_0_0_2px_rgba(255,107,0,0.1),0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-2px_rgba(0,0,0,0.1)]"
                                      : "border-stone-200/80 bg-white shadow-[0_4px_20px_-2px_rgba(0,0,0,0.05)] hover:border-orange-200"
                                  }`}
                                >
                                  {/*
                                    Figma 505:21460 puts a 72px thumbnail here.
                                    Our combos carry no image field, so it was
                                    only ever a neutral cutlery tile — 72px of
                                    every row spent saying nothing. Dropped: the
                                    name, contents and from-price are the whole
                                    of what this card has to say.
                                  */}
                                  <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:w-full sm:flex-none">
                                    <span className="flex items-center gap-1.5">
                                      {!vegOnly && <DietMark veg={c.veg !== false} />}
                                      <span className="text-[15px] font-bold leading-[20.63px] text-neutral-900">
                                        {c.name}
                                      </span>
                                      {on && <img src={icComboCheck} alt="" className="h-4 w-4 shrink-0" />}
                                    </span>

                                    <span className="line-clamp-1 text-[13px] leading-[17px] text-neutral-500 sm:hidden">
                                      {optionObjs(c.items?.[0]).length > 1
                                        ? `Select your ${(c.items?.[0]?.title || 'item').toLowerCase()}`
                                        : (c.items || []).map((it) => it.title).filter(Boolean).join(' · ')}
                                    </span>

                                    <span className="flex items-baseline gap-1 pt-0.5 sm:hidden">
                                      {fromPrice && (
                                        <span className="text-xs font-semibold leading-4 text-ck-cbPick">from</span>
                                      )}
                                      <span className="text-sm font-bold leading-5 tracking-[-0.35px] text-ck-cbPick">
                                        ₹{Math.max(0, minPrice)}
                                      </span>
                                      <span className="text-xs font-medium leading-4 tracking-[-0.35px] text-neutral-400">
                                        /box
                                      </span>
                                    </span>
                                  </span>

                                  <span
                                    aria-hidden="true"
                                    className={`grid size-6 shrink-0 place-items-center rounded-full border-2 sm:hidden ${
                                      on ? "border-ck-cbPick" : "border-stone-300"
                                    }`}
                                  >
                                    {on && <span className="size-2 rounded-full bg-ck-cbPick" />}
                                  </span>

                                  <span className="hidden items-baseline gap-1 pt-1.5 sm:flex">
                                    {fromPrice && (
                                      <span className="text-xs font-semibold leading-4 text-ck-cbPick">from</span>
                                    )}
                                    <span className="text-sm font-bold leading-5 tracking-[-0.35px] text-ck-cbPick">
                                      ₹{Math.max(0, minPrice)}
                                    </span>
                                    <span className="text-xs font-medium leading-4 tracking-[-0.35px] text-neutral-400">
                                      /box
                                    </span>
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          {/* Customise panel — full width, directly beneath its row */}
                          {selIdx >= 0 && openCombo && (
                            <div className="relative rounded-2xl border border-orange-300 bg-ck-cbPanel p-[21px] drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
                              <span
                                aria-hidden="true"
                                className="absolute -top-[7px] block h-[14px] w-[14px] -translate-x-1/2 rotate-45 border-l border-t border-orange-300 bg-ck-cbPanel"
                                style={{ left: `${((selIdx + 0.5) / cols) * 100}%` }}
                              />

                              <div className="flex items-center justify-between border-b border-orange-200/70 pb-[15px]">
                                <span className="text-[11px] font-bold uppercase leading-[16.5px] tracking-[0.55px] text-ck-cbPanelEye">
                                  Customise your {count}-item {vegOnly ? "box" : track.title.toLowerCase()}
                                </span>
                                <span className="text-[11px] font-medium leading-[16.5px] text-stone-500">
                                  Step 2 of 2
                                </span>
                              </div>

                              <div className="flex flex-col gap-2.5 pt-3">
                                {(openCombo.items || []).map((it, idx) =>
                                  it && it.kind === "choice" ? (
                                    <div
                                      key={idx}
                                      className="flex items-center justify-between gap-3 rounded-xl border border-stone-200/80 bg-white px-[15px] py-[11px]"
                                    >
                                      <span className="min-w-0 truncate text-xs font-semibold leading-4 text-neutral-700">
                                        {it.label || `Item ${idx + 1}`}:
                                      </span>
                                      <span className="relative shrink-0">
                                        <select
                                          value={t.choices?.[idx] || ""}
                                          onChange={(e) =>
                                            patchTrack(track.key, {
                                              choices: { ...(t.choices || {}), [idx]: e.target.value },
                                            })
                                          }
                                          className="w-full appearance-none rounded-lg border border-stone-200 bg-stone-50 py-[7px] pl-[13px] pr-[29px] text-xs font-medium leading-4 text-neutral-900 outline-none focus:border-orange-300 focus:ring-2 focus:ring-ck-cbPick/20"
                                        >
                                          {optionObjs(it).map((o) => (
                                            <option key={o.name} value={o.name}>
                                              {o.name}
                                              {o.price > 0 ? ` (+₹${o.price})` : ""}
                                            </option>
                                          ))}
                                        </select>
                                        <img
                                          src={icCaret}
                                          alt=""
                                          className="pointer-events-none absolute right-[7.5px] top-1/2 h-[14px] w-[14px] -translate-y-1/2"
                                        />
                                      </span>
                                    </div>
                                  ) : (
                                    <div
                                      key={idx}
                                      className="flex items-center justify-between gap-3 rounded-xl border border-stone-200/80 bg-white px-[15px] py-[11px]"
                                    >
                                      <span className="min-w-0 truncate text-xs font-semibold leading-4 text-neutral-700">
                                        {it.name || it}
                                      </span>
                                      <span className="shrink-0 rounded border border-emerald-200 bg-emerald-50 px-[9px] py-[3px] text-[10px] font-bold uppercase leading-[15px] tracking-[0.25px] text-emerald-700">
                                        Included
                                      </span>
                                    </div>
                                  ),
                                )}
                              </div>

                              {((openCombo.commonItems || []).length > 0 ||
                                (openCombo.addOns || []).length > 0) && (
                                <div className="mt-3 flex flex-col gap-2 border-t border-orange-200/60 pt-[17px]">
                                  {(openCombo.commonItems || []).length > 0 && (
                                    <p className="flex flex-wrap items-center gap-1">
                                      <span className="text-[10px] font-bold uppercase leading-[15px] text-neutral-400">
                                        Also included:
                                      </span>
                                      <span className="text-[11px] font-medium leading-[16.5px] text-neutral-500">
                                        {openCombo.commonItems.join(" · ")}
                                      </span>
                                    </p>
                                  )}

                                  {(openCombo.addOns || []).length > 0 && (
                                    <div className="flex flex-col gap-1.5 pt-2">
                                      <span className="text-[10px] font-bold uppercase leading-[15px] tracking-[0.5px] text-neutral-500">
                                        Add extras
                                      </span>
                                      {openCombo.addOns.map((a) => {
                                        const addOn = (t.picked || []).includes(a.name);
                                        return (
                                          <label
                                            key={a.name}
                                            className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white py-2.5 pl-[14px] pr-[15px]"
                                          >
                                            <span className="flex min-w-0 items-center gap-[9px]">
                                              <input
                                                type="checkbox"
                                                className="sr-only"
                                                checked={addOn}
                                                onChange={() =>
                                                  patchTrack(track.key, {
                                                    picked: addOn
                                                      ? (t.picked || []).filter((n) => n !== a.name)
                                                      : [...(t.picked || []), a.name],
                                                  })
                                                }
                                              />
                                              <span
                                                aria-hidden="true"
                                                className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded transition ${
                                                  addOn ? "bg-ck-cbPick" : "border-2 border-stone-300 bg-white"
                                                }`}
                                              >
                                                {addOn && <img src={icTickBox} alt="" className="h-4 w-4" />}
                                              </span>
                                              <span className="truncate text-xs font-semibold leading-4 text-neutral-800">
                                                {a.name}
                                              </span>
                                            </span>
                                            <span className="shrink-0 text-xs font-bold leading-4 text-ck-cbPick">
                                              +₹{Number(a.price) || 0}
                                            </span>
                                          </label>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
              {/* ── Section 2: packaging ── */}

              {/* Phones: the chosen option only, with a way back in. */}
              <div className="pt-2 sm:hidden">
                <span className="flex items-center gap-2 text-xs font-bold uppercase leading-4 tracking-[0.6px] text-neutral-800">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-ck-cbPick" />
                  Packaging
                </span>
                {(() => {
                  const sel =
                    packagingOptionList(count).find((o) => o.id === (packaging || "plain")) ||
                    packagingOptionList(count)[0];
                  return (
                    <div className="mt-3 flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-[13px] shadow-[0_4px_20px_-2px_rgba(0,0,0,0.05)]">
                      <span className="block size-14 shrink-0 overflow-hidden rounded-xl">
                        <img className="size-full object-contain" src={sel.img} alt="" loading="lazy" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="text-sm font-bold leading-[21px] text-neutral-900">{sel.title}</span>
                        <span className="line-clamp-2 text-xs leading-[18px] text-neutral-500">{sel.desc}</span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1.5">
                        <span
                          className={`whitespace-nowrap text-xs font-bold leading-4 ${
                            sel.saving ? "text-emerald-600" : sel.price ? "text-ck-cbPick" : "text-neutral-500"
                          }`}
                        >
                          {sel.price || sel.note}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPackSheet(true)}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-full px-2 py-1 text-xs font-bold text-ck-cbPick transition hover:bg-orange-50"
                        >
                          <img src={icEdit} alt="" className="size-3" /> Edit
                        </button>
                      </span>
                    </div>
                  );
                })()}
              </div>

              {/* Desktop: the full list, inline. */}
              <div className="hidden sm:block">
                <PackagingOptions
                  className="pt-2"
                  value={packaging || "plain"}
                  onChange={(v) => setPackaging(v === "plain" ? "" : v)}
                  boxType={count}
                  label="Packaging"
                />
              </div>
            </>
          ) : loaded && loadError ? (
            // A dead end with no explanation is worse than an error: the
            // customer cannot tell whether we have no menu or their
            // connection dropped, and there was nothing to act on.
            <div className="cbEmpty" role="alert">
              <span className="cbEmpty__icon" aria-hidden="true"><IconAlertTriangle /></span>
              <div className="cbEmpty__title">Couldn&rsquo;t load the menu</div>
              <p className="cbEmpty__text">
                Something went wrong fetching our combos. Check your connection and try again.
              </p>
              <button
                type="button"
                onClick={() => setReloadKey((n) => n + 1)}
                className="mt-3 rounded-full bg-ck-orange px-5 py-2 text-[14px] font-bold text-white transition hover:brightness-105"
              >
                Try again
              </button>
            </div>
          ) : loaded ? (
            <div className="cbEmpty" role="alert">
              <span className="cbEmpty__icon" aria-hidden="true"><IconGift /></span>
              <div className="cbEmpty__title">No combos available yet</div>
              <p className="cbEmpty__text">
                We don't have any {mealSlot ? `${mealSlot} ` : ""}{count}-item combos ready for this selection right now.
                Please try a different meal or box size, or check back soon.
              </p>
            </div>
          ) : (
            <div className="cbEmpty cbEmpty--loading">Loading combos…</div>
          )}
        </div>
        {/* ── Sticky dark rail: the order summary (Figma 223:16434) ── */}
        {/*
          No box photograph here. The stage used to carry a render of the
          chosen packaging, but the summary's job is to state what is being
          bought and what it costs; the picture pushed the figures below the
          fold on a laptop and repeated what the packaging section already
          shows full-size.
        */}
        <aside className="lg:sticky lg:top-24">
          <div className="relative overflow-hidden rounded-[28px] bg-ck-planInk p-6 shadow-[0_20px_48px_-8px_rgba(58,47,42,0.25)]">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full bg-ck-planOrange/10 blur-[64px]"
            />

            <div className="relative flex flex-col gap-4">
              {/* Heading */}
              <div className="flex items-start justify-between gap-3 border-b border-ck-osLine pb-[13px]">
                <div className="min-w-0">
                  <h2 className="text-[20px] font-bold leading-[26px] tracking-[-0.2px] text-ck-osInk">
                    Order summary
                  </h2>
                  <p className="text-[13px] leading-[18px] text-ck-osMute">{recapLine}</p>
                </div>
                {onEditPreset && (
                  <button
                    type="button"
                    onClick={onEditPreset}
                    aria-label="Edit box preset"
                    className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15 text-ck-osInk transition hover:bg-white/25"
                  >
                    <img src={icEdit} alt="" className="size-3" />
                  </button>
                )}
              </div>

              {bills.length === 0 ? (
                <p className="text-[13px] leading-[18px] text-ck-osMute">
                  Pick a combo and your boxes will be itemised here.
                </p>
              ) : (
                <>
                  {/* One group per diet track, each itemised and sub-ruled. */}
                  {bills.map((bl) => (
                    <div
                      key={bl.track.key}
                      className="flex flex-col gap-1 border-b border-ck-osLine pb-[13px]"
                    >
                      <span className="flex items-center gap-1 text-[11px] font-semibold uppercase leading-[15px] tracking-[0.3px] text-ck-osMute">
                        <SummaryMark veg={bl.track.veg} />
                        {bl.track.veg ? "Veg" : "Non-veg"}
                      </span>
                      <p className="text-[13px] leading-[18px] text-ck-osInk">{comboLine(bl)}</p>
                      <SummaryRow
                        label={`${bl.qty} ${bl.qty === 1 ? "box" : "boxes"} (₹${bl.unit} × ${bl.qty})`}
                        value={`₹${bl.subtotal.toLocaleString("en-IN")}`}
                      />
                      {bl.addOns.map((a) => (
                        <SummaryRow
                          key={a.name}
                          label={`+ ${a.name} (₹${a.price} × ${bl.qty})`}
                          value={`₹${(a.price * bl.qty).toLocaleString("en-IN")}`}
                        />
                      ))}
                    </div>
                  ))}

                  {/* Packaging is one choice for the order, billed once. */}
                  <div className="flex flex-col gap-1 border-b border-ck-osLine pb-[13px]">
                    <SummaryRow
                      label={`Packaging · ${packagingName} (${boxes || 0} ${boxes === 1 ? "box" : "boxes"})`}
                      value={
                        packagingSubtotal > 0
                          ? `₹${packagingSubtotal.toLocaleString("en-IN")}`
                          : "Included"
                      }
                    />
                    {carrierSaving > 0 && (
                      <SummaryRow
                        label={`Reusable carrier saving (₹${carrierOff} × ${boxes || 0})`}
                        value={`−₹${carrierSaving.toLocaleString("en-IN")}`}
                      />
                    )}
                  </div>

                  {/* Total */}
                  <div className="flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold uppercase leading-[15px] tracking-[0.275px] text-ck-osMute">
                        Total for {boxes || 0} {boxes === 1 ? "guest" : "guests"}
                      </div>
                      <div className="text-[11px] font-semibold leading-[15px] tracking-[0.3px] text-ck-osMute">
                        ₹0 platform fee · ₹0 delivery fee
                      </div>
                    </div>
                    <div className="shrink-0 text-[32px] font-extrabold leading-[38px] tracking-[-0.6px] text-ck-osTotal sm:text-[36px] sm:leading-[42px]">
                      ₹{netTotal.toLocaleString("en-IN")}
                    </div>
                  </div>
                </>
              )}

              {/*
                Checkout — desktop only. Below `lg` the sticky bar at the foot
                of the page carries the same action with the same total and
                the same disabled rule, and the two ended up stacked within a
                few pixels of each other.
              */}
              <button
                type="button"
                disabled={!allChosen}
                onClick={() => onCheckout?.()}
                className="hidden h-14 w-full items-center justify-center gap-2 rounded-full bg-ck-planOrange text-[18px] font-bold tracking-[-0.18px] text-white shadow-[0_8px_24px_-4px_rgba(249,127,26,0.35),0_2px_6px_-1px_rgba(249,127,26,0.2)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:bg-ck-planOrange/40 disabled:text-white/70 disabled:shadow-none lg:inline-flex"
              >
                Checkout <img src={icArrowRight} alt="" className="h-[13px] w-[13px]" />
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/*
        ── Packaging sheet, phones only (Figma 505:21855) ──
        The same PackagingOptions rows the desktop list uses, lifted into a
        bottom sheet so one definition drives both. Escape closes it and
        focus returns to the Edit button that opened it.
      */}
      {packSheet && (
        <div
          className="fixed inset-0 z-[1500] flex animate-fade-in items-end justify-center bg-[rgba(30,19,11,0.45)] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Packaging"
          onClick={() => setPackSheet(false)}
          onKeyDown={(e) => e.key === "Escape" && setPackSheet(false)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-[460px] animate-sheet-up flex-col rounded-t-[20px] bg-white pb-[calc(16px+env(safe-area-inset-bottom,0px))] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)] sm:rounded-[20px]"
            onClick={(e) => e.stopPropagation()}
          >
            <span aria-hidden="true" className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-stone-200" />

            <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-3 pt-3">
              <h2 className="text-[20px] font-bold tracking-[-0.2px] text-neutral-900">Packaging</h2>
              <button
                type="button"
                onClick={() => setPackSheet(false)}
                aria-label="Close"
                className="grid size-9 place-items-center rounded-full text-neutral-500 transition hover:bg-stone-100"
              >
                <IconClose size={18} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto border-t border-stone-200 px-5 py-4">
              <PackagingOptions
                value={packaging || "plain"}
                onChange={(v) => setPackaging(v === "plain" ? "" : v)}
                boxType={count}
                label={null}
              />
            </div>

            <div className="shrink-0 border-t border-stone-200 px-5 pt-4">
              <button
                type="button"
                onClick={() => setPackSheet(false)}
                className="h-[52px] w-full rounded-full bg-ck-orange text-[16px] font-bold text-white transition hover:brightness-105 active:scale-[0.99]"
              >
                Confirm selection
              </button>
            </div>
          </div>
        </div>
      )}

      {/*
        ── Mobile sticky action bar (Figma 447:8474) ──
        Checkout and the running total live in the right-hand rail, which on a
        phone stacks underneath the whole menu — several screens down. This
        surfaces both without duplicating them: same total, same handler, same
        disabled rule as the rail's button.
      */}
      {/* Sticky, not fixed — see the note on the configure page's bar. */}
      <div className="sticky bottom-0 z-[1200] -mx-4 mt-6 border-t border-[rgba(222,193,176,0.4)] bg-white/95 px-5 pb-[calc(12px+env(safe-area-inset-bottom,0px))] pt-3 backdrop-blur-xl sm:-mx-5 md:-mx-6 lg:hidden">
        <div className="flex items-center gap-3">
          {/* Figma 505:21815 stacks three lines here — label, amount, and the
              fee note underneath — which is what takes the bar to 86px. The
              note is ours, not the frame's "Taxes & delivery synced". */}
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold uppercase leading-4 tracking-[0.5px] text-ck-body/70">
              Total for {boxes || 0} {boxes === 1 ? "guest" : "guests"}
            </div>
            <div className="truncate text-[22px] font-extrabold leading-7 text-ck-inkDeep">
              ₹{netTotal.toLocaleString("en-IN")}
            </div>
            <div className="truncate text-[11px] leading-[17px] text-ck-body/60">
              ₹0 platform fee · ₹0 delivery fee
            </div>
          </div>
          <button
            type="button"
            disabled={!allChosen}
            onClick={() => onCheckout?.()}
            className="shrink-0 rounded-full bg-ck-planOrange px-6 py-3 text-[14px] font-extrabold text-white transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-ck-planOrange/40 disabled:text-white/70"
          >
            Checkout →
          </button>
        </div>
      </div>

      {/* Vendor profile — unchanged, still its own overlay */}
      {showVendor && fulfilVendor && (
        /*
          "Who cooks your food" — Figma 1:2709.
          A peach identity rail (name, partner badge, FSSAI licence pinned to
          the bottom) beside a white panel of three facts. The split is the
          point: the left half is who they are and the licence that proves it,
          the right half is what they do. Same content as the single column it
          replaces, read in one glance instead of four.
        */
        <div
          className="fixed inset-0 z-[1400] flex animate-fade-in items-end justify-center bg-[rgba(20,20,35,0.5)] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`About ${fulfilVendor}`}
          onClick={() => setShowVendor(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-[864px] animate-sheet-up flex-col overflow-hidden rounded-t-[24px] shadow-[0_24px_64px_-12px_rgba(58,47,42,0.3)] sm:animate-pop sm:flex-row sm:rounded-[32px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* ── Identity rail ── */}
            <div className="relative flex shrink-0 flex-col justify-between overflow-hidden bg-ck-dlgTile p-8 sm:w-[270px]">
              <div>
                <span className="grid h-[72px] w-[72px] place-items-center rounded-full bg-white text-ck-planOrange shadow-[0_8px_20px_-4px_rgba(58,47,42,0.1)]">
                  <IconUsers size={36} />
                </span>
                <h3 className="mt-6 text-[28px] font-extrabold leading-[34px] tracking-[-0.56px] text-ck-planInk">
                  {fulfilVendor}
                </h3>
                <div className="mt-1.5 text-[12px] font-bold uppercase leading-4 tracking-[0.96px] text-ck-planOrange">
                  Verified CaterKart partner
                </div>
                {reviewData.summary.count > 0 && (
                  <div className="mt-3 flex items-center gap-1.5 text-[12.5px] text-ck-vdMuted">
                    <Stars value={reviewData.summary.average} />
                    <strong className="text-ck-planInk">{reviewData.summary.average.toFixed(1)}</strong>
                    <span>({reviewData.summary.count})</span>
                  </div>
                )}
              </div>

              {/* Pinned to the bottom: the licence is the proof, so it anchors
                  the rail rather than competing with the name. */}
              <div className="relative mt-8 border-t border-[rgba(58,47,42,0.12)] pt-5">
                <div className="text-base font-bold leading-[22px] text-ck-planInk">
                  FSSAI-licensed kitchen
                </div>
                {vendorInfo?.fssaiNumber ? (
                  <>
                    <div className="mt-1.5 text-[12px] font-medium leading-4 text-ck-vdLabel">Lic. No.</div>
                    <div className="font-mono text-[23px] font-bold leading-7 tracking-[1.15px] text-ck-planInk">
                      {vendorInfo.fssaiNumber}
                    </div>
                  </>
                ) : (
                  <div className="mt-1.5 text-[12px] font-medium leading-4 text-ck-vdLabel">
                    Government food-safety certified
                  </div>
                )}
                <span
                  className="pointer-events-none absolute -bottom-3 -right-6 opacity-[0.08]"
                  aria-hidden="true"
                >
                  <IconShield size={96} />
                </span>
              </div>
            </div>

            {/* ── Facts ── */}
            <div className="flex min-w-0 flex-1 flex-col justify-between overflow-y-auto bg-white px-6 py-8 sm:px-10 sm:py-9">
              <div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowVendor(false)}
                    aria-label="Close"
                    className="grid h-9 w-9 place-items-center rounded-xl bg-ck-planWell text-ck-vdMuted transition hover:text-ck-planInk"
                  >
                    <IconClose size={16} />
                  </button>
                </div>

                <VendorFact icon={<IconShield size={24} />} title="Hygiene & quality checked">
                  {(vendorInfo?.kitchenPhotos?.length || vendorInfo?.kitchenVideos?.length) ? (
                    <div className="cbVendorMedia">
                      {(vendorInfo.kitchenPhotos || []).map((src, i) => (
                        <img key={`p${i}`} className="cbVendorMedia__item" src={src} alt="Kitchen" loading="lazy" />
                      ))}
                      {(vendorInfo.kitchenVideos || []).map((src, i) => (
                        <video key={`v${i}`} className="cbVendorMedia__item" src={src} controls preload="metadata" />
                      ))}
                    </div>
                  ) : (
                    <a
                      className="inline-flex items-center gap-1 text-[15px] font-bold leading-[22.5px] text-ck-planOrange hover:underline"
                      href="/our-kitchen"
                      target="_blank"
                      rel="noreferrer"
                    >
                      View our partner kitchens →
                    </a>
                  )}
                </VendorFact>

                <VendorFact icon={<IconUtensils size={24} />} title="Freshly prepared" divided>
                  <p className="text-[15px] leading-[22.5px] text-ck-vdMuted">
                    Cooked &amp; packed on the day of delivery
                  </p>
                </VendorFact>

                {(vendorInfo?.serviceAreas?.length || dietConfig.serviceArea) && (
                  <VendorFact icon={<IconMapPin size={24} />} title="Delivery areas" divided>
                    <div className="flex flex-wrap gap-2.5 pt-0.5">
                      {(vendorInfo?.serviceAreas?.length
                        ? vendorInfo.serviceAreas
                        : [dietConfig.serviceArea]
                      ).map((a) => {
                        // The area this order is actually going to is picked
                        // out — the list answers "do you cover me?", so the
                        // answer should not need hunting for.
                        const here =
                          dietConfig.serviceArea &&
                          String(a).toLowerCase() === String(dietConfig.serviceArea).toLowerCase();
                        return (
                          <span
                            key={a}
                            className={`rounded-full border px-[15px] py-1.5 text-sm leading-[17.5px] ${
                              here
                                ? 'border-ck-planOrange bg-ck-vdChipOnBg font-bold text-ck-vdChipOn'
                                : 'border-ck-vdChipLine bg-ck-vdChipBg text-ck-vdChipInk'
                            }`}
                          >
                            {a}
                          </span>
                        );
                      })}
                    </div>
                  </VendorFact>
                )}
              </div>

              <p className="mt-6 border-t border-ck-vdHair pt-4 text-sm leading-[20.3px] text-ck-vdNote">
                Food is prepared &amp; supplied by this vendor. CaterKart connects you with vetted
                local partners.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

/**
 * One fact in the vendor dialog: a 24px icon, an 18px heading, and a body
 * indented to the heading's text so the three read as a column, not a list.
 * `divided` draws the hairline above it — the first fact has none.
 */
const VendorFact = ({ icon, title, divided, children }) => (
  <div className={divided ? 'mt-5 border-t border-ck-vdHair pt-5' : 'mt-2'}>
    <div className="flex items-center gap-3">
      <span className="shrink-0 text-ck-planOrange" aria-hidden="true">{icon}</span>
      <h4 className="text-[18px] font-bold leading-6 text-ck-planInk">{title}</h4>
    </div>
    <div className="pl-9 pt-1.5">{children}</div>
  </div>
);

/** One priced line in the order summary: muted label, bright amount. */
const SummaryRow = ({ label, value }) => (
  <div className="flex items-start justify-between gap-3">
    <span className="min-w-0 text-[13px] leading-[18px] text-ck-osMute">{label}</span>
    <span className="shrink-0 text-[13px] leading-[18px] text-ck-osInk">{value}</span>
  </div>
);

/**
 * The veg / non-veg mark as the summary draws it — the same squared outline as
 * DietMark but on the rail's darker palette, where the page's greens read too
 * bright against #3a2f2a.
 */
const SummaryMark = ({ veg }) => (
  <span
    aria-hidden="true"
    className={`grid size-[14px] shrink-0 place-items-center rounded-[4px] border ${
      veg ? "border-ck-osVeg" : "border-ck-osNonVeg"
    }`}
  >
    {veg ? (
      <span className="size-[6px] rounded-full bg-ck-osVeg" />
    ) : (
      <svg width="8" height="8" viewBox="0 0 8 8" className="fill-ck-osNonVeg">
        <path d="M4 0.5 L7.6 7 H0.4 Z" />
      </svg>
    )}
  </span>
);

export default CaterBoxFoodSelector;
