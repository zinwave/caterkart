import React, { useState, useEffect } from "react";
import { IconClose, IconGift, IconMapPin, IconShield, IconStar, IconUsers, IconUtensils } from "../../../../../components/icons/Icons";
import { fetchCombos } from "../../../../services/combos";
import { fetchPublicVendor } from "../../../../services/vendors";
import { fetchReviews } from "../../../../services/reviews";
import { carrierSavingPerBox, CO_BRAND_PRICE, BIODEGRADABLE_PRICE } from "../../../../services/pricing";
import PackagingOptions from "../../../../components/packagingOptions";
import tissueImg from "../../../../assets/tissue.png";
import cutleryImg from "../../../../assets/cutlery.png";
import bottleImg from "../../../../assets/bottle.png";
import stageBox from "../../../../assets/figma/stage-box.jpg";
import packBiodegradable from "../../../../assets/figma/pack-biodegradable.jpg";
import packCustomized from "../../../../assets/figma/pack-customized.jpg";
import packCarrier from "../../../../assets/figma/pack-carrier.jpg";
import combo1 from "../../../../assets/figma/combo-1.jpg";
import combo2 from "../../../../assets/figma/combo-2.jpg";
import combo3 from "../../../../assets/figma/combo-3.jpg";
import combo4 from "../../../../assets/figma/combo-4.jpg";
import combo5 from "../../../../assets/figma/combo-5.jpg";
import icEdit from "../../../../assets/figma/ic-edit.svg";
import icCheckSelected from "../../../../assets/figma/ic-check-selected.svg";
import icCheckCombo from "../../../../assets/figma/ic-check-combo.svg";
import icCheck from "../../../../assets/figma/ic-check.svg";
import icArrowRight from "../../../../assets/figma/ic-arrow-right.svg";
import icCutlery from "../../../../assets/figma/ic-cutlery.svg";
import icBowl from "../../../../assets/figma/ic-bowl.svg";
import icChevronDown from "../../../../assets/figma/ic-chevron-down.svg";
import "./styles.scss";

/** The frame's five combo photographs, used in order for combos the admin
 *  has not given an image of their own (Figma 1:2964 … 1:3071). */
const COMBO_IMG = [combo1, combo2, combo3, combo4, combo5];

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

const itemSummary = (items = []) =>
  items
    .map((it) => (typeof it === "string" ? it : it.kind === "choice" ? (it.label || "Choice") : it.name))
    .filter(Boolean)
    .join(" · ");

// =====================================================
// CaterBox food selector — Figma 1:2796 ("your box").
//
// Two columns: the configurator feed on the left (packaging, then combos with
// the customise panel nested under whichever is selected) and a sticky dark
// rail on the right carrying the box visual, the live bill and Checkout.
//
// That rail is why this component grew: the frame moves four things into it
// that used to live elsewhere on the page — the event recap chips and their
// edit button (EventSummary), the meal-type badge, this component's own
// header and preview, and the page's full-width Checkout bar. The page now
// hands down `onCheckout` and `onEditPreset` and renders none of them itself
// for the CaterBox path.
//
// Not a transcription in two places:
//  1. THE STAGE IMAGE. The frame shows a photograph of a packed box. The real
//     preview is generated from the chosen packaging (BoxLayoutIcon, or the
//     co-brand / biodegradable / carrier renders), so that is kept.
//  2. THE FLOATING TAG. The frame hard-codes "Ghee Masala Dosa + Chutney +
//     Sambar" and "Eco-sealed"; both are derived here from the live selection
//     and the chosen packaging.
// =====================================================

const CaterBoxFoodSelector = ({
  menuItems = {},
  boxType = 3,
  mealSlot,
  guests,
  dietConfig = {},
  initialReusableCarrier = false,
  initialPackaging = null,
  onSelectionChange,
  onCheckout,
  onEditPreset,
}) => {
  const vegOnly = dietConfig.dietMode === "veg-only";
  const boxes = Number(guests) || 0;
  const count = Number(boxType) || 3;

  // ---- combos (fixed price) ----
  const [combos, setCombos] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [selectedComboId, setSelectedComboId] = useState(null);
  const [choices, setChoices] = useState({}); // { itemIndex: chosenOption }
  const [picked, setPicked] = useState([]); // selected recommended add-on names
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
  const [showVendor, setShowVendor] = useState(false);
  const [vendorInfo, setVendorInfo] = useState(null);
  const [reviewData, setReviewData] = useState({ summary: { average: 0, count: 0 }, reviews: [] });

  useEffect(() => {
    let active = true;
    setLoaded(false);
    fetchCombos({ mealSlot, boxType: count })
      .then((d) => {
        if (!active) return;
        const list = (Array.isArray(d) ? d : []).filter((c) => c.active !== false).slice(0, 6);
        setCombos(list);
        setSelectedComboId(list[0]?._id || null); // always start on a combo
      })
      .catch(() => { if (active) { setCombos([]); setSelectedComboId(null); } })
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, [mealSlot, count]);

  const selectedCombo = combos.find((c) => c._id === selectedComboId) || null;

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

  // add-on price for the currently chosen option in a choice slot
  const optAddOn = (it, idx) => {
    const opts = optionObjs(it);
    const name = choices[idx] || opts[0]?.name;
    return Number(opts.find((o) => o.name === name)?.price) || 0;
  };

  // per-box price = base + chosen-option add-ons (the food in the box).
  // Recommended add-ons and co-branded packaging are billed as SEPARATE line
  // items (see the emit below), so they are NOT clubbed into this price.
  const unitPrice = (combo) => {
    const base = Number(combo.price) || 0;
    const choiceAdd = (combo.items || []).reduce(
      (sum, it, idx) => sum + (it && it.kind === "choice" ? optAddOn(it, idx) : 0),
      0
    );
    return base + choiceAdd;
  };

  // The selected add-ons (recommended add-ons + co-branded packaging), each with
  // a per-box price. Billed separately from the combo.
  const selectedAddOns = (combo) => {
    const list = (combo.addOns || []).filter((a) => picked.includes(a.name)).map((a) => ({ name: a.name, price: Number(a.price) || 0 }));
    if (coBranded) list.push({ name: "Customized packaging", price: CO_BRAND_PRICE });
    if (biodegradable) list.push({ name: "Biodegradable packaging", price: BIODEGRADABLE_PRICE });
    return list.filter((a) => a.price > 0);
  };

  // No automatic bulk discount — any discount is negotiated by the team during
  // quote generation. Box bill is simply price per box × number of boxes.
  const bill = (combo) => {
    const unit = unitPrice(combo);
    const subtotal = unit * boxes;
    return { unit, subtotal, total: subtotal };
  };

  // default each choice slot to its first option when a combo is selected
  useEffect(() => {
    setPicked([]);
    if (!selectedCombo) { setChoices({}); return; }
    const init = {};
    (selectedCombo.items || []).forEach((it, idx) => {
      if (it && it.kind === "choice") init[idx] = optionObjs(it)[0]?.name || "";
    });
    setChoices(init);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedComboId]);

  // emit the selection
  useEffect(() => {
    const combo = combos.find((c) => c._id === selectedComboId);
    if (!combo) { onSelectionChange?.({ Items: [] }); return; }
    const b = bill(combo);
    const resolved = (combo.items || []).map((it, idx) =>
      it && it.kind === "choice" ? (choices[idx] || optionObjs(it)[0]?.name || it.label) : (it.name || it)
    ).filter(Boolean);
    const chosenAddOns = selectedAddOns(combo);
    // The combo box (food only). Carries the packaging flags for downstream
    // label / event-type logic; its price excludes add-ons.
    const items = [{
      id: `combo-${combo._id}`,
      name: combo.name,
      isCombo: true,
      vendor: combo.vendor || "",
      comboItems: resolved,
      comboCommon: combo.commonItems || [],
      comboAddOns: chosenAddOns,
      coBranded,
      biodegradable,
      reusableCarrier,
      quantity: boxes,
      pricePerItem: b.unit,
      price: b.subtotal,
      bulkDiscountPct: 0,
    }];
    // Each selected add-on as its own bill line: per-box price × number of boxes.
    chosenAddOns.forEach((a, i) => {
      items.push({
        id: `addon-${combo._id}-${i}`,
        name: a.name,
        isAddOn: true,
        vendor: combo.vendor || "",
        quantity: boxes,
        pricePerItem: a.price,
        price: a.price * boxes,
        bulkDiscountPct: 0,
      });
    });
    onSelectionChange?.({ Items: items });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedComboId, choices, picked, packaging, combos, boxes]);

  const pickCombo = (id) => setSelectedComboId(id);

  // load the fulfilling vendor's public profile (FSSAI, areas, kitchen media)
  const fulfilVendorName = selectedCombo?.vendor || "";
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

  // what comes with the selected combo — drives the little preview add-on icons
  const includedText = [
    ...((selectedCombo?.commonItems) || []),
    ...((selectedCombo?.addOns) || []).filter((a) => picked.includes(a.name)).map((a) => a.name),
  ].join(" ").toLowerCase();
  const hasTissue = /tissue/.test(includedText);
  const hasCutlery = /cutlery|spoon|fork/.test(includedText);
  const hasWater = /water|bottle/.test(includedText);

  // the vendor fulfilling this box for the customer's area
  const fulfilVendor = selectedCombo?.vendor || combos.find((c) => c.vendor)?.vendor || "";

  // The live contents line on the stage tag — the resolved choice names, so it
  // changes as the customer picks.
  const liveContents = selectedCombo
    ? (selectedCombo.items || [])
        .map((it, idx) =>
          it && it.kind === "choice"
            ? (choices[idx] || optionObjs(it)[0]?.name || it.label)
            : (it.name || it),
        )
        .filter(Boolean)
        .join(" + ")
    : "";
  const packagingTag = reusableCarrier
    ? "Returnable"
    : biodegradable
      ? "Compostable"
      : coBranded
        ? "Branded sleeve"
        : "Eco-sealed";

  const b = selectedCombo ? bill(selectedCombo) : null;
  const addOns = selectedCombo ? selectedAddOns(selectedCombo) : [];
  const addOnsSubtotal = addOns.reduce((s, a) => s + a.price * (boxes || 0), 0);
  const carrierOff = reusableCarrier ? carrierSavingPerBox(count) : 0;
  const carrierSaving = carrierOff * (boxes || 0);
  const netTotal = b ? Math.max(0, b.subtotal + addOnsSubtotal - carrierSaving) : 0;

  return (
    <section aria-label="Choose your box">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_453px]">
        {/* ── Configurator feed ───────────────────────────────── */}
        <div className="min-w-0 space-y-8 lg:space-y-10">
          {combos.length > 0 && (
            <PackagingOptions
              value={packaging || "plain"}
              onChange={(v) => setPackaging(v === "plain" ? "" : v)}
              boxType={count}
              label="Packaging"
            />
          )}

          {combos.length > 0 ? (
            <div>
              <span className="flex items-center gap-1 pb-4 text-[18px] font-bold uppercase leading-6 tracking-[0.9px] text-ck-signInk">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-ck-planOrange" />
                Pick a combo, then customise it
              </span>

              <div className="space-y-4">
                {combos.map((c, i) => {
                  const on = selectedComboId === c._id;
                  const fromPrice = (c.items || []).some(
                    (it) => it && it.kind === "choice" && optionObjs(it).some((o) => o.price > 0),
                  );
                  return (
                    <div key={c._id}>
                      <button
                        type="button"
                        onClick={() => pickCombo(c._id)}
                        aria-pressed={on}
                        className={`flex w-full items-center gap-4 rounded-2xl p-4 text-left transition ${
                          on
                            ? "bg-ck-dlgTile shadow-[0_0_0_2px_#f97f1a,0_1px_2px_rgba(0,0,0,0.05)]"
                            : "bg-white shadow-[0_1px_1px_rgba(0,0,0,0.05)] hover:bg-ck-dlgInfo"
                        }`}
                      >
                        <span className="grid h-[72px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-[48px] bg-ck-cbTile">
                          <img
                            className="h-full w-full object-cover"
                            src={c.image || COMBO_IMG[i % COMBO_IMG.length]}
                            alt=""
                            loading="lazy"
                          />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className="truncate text-base font-bold tracking-[-0.08px] text-ck-signInk">
                              {c.name}
                            </span>
                            {on && (
                              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ck-planOrange">
                                <img src={icCheckCombo} alt="" className="h-[7px] w-[9.5px]" />
                              </span>
                            )}
                          </span>
                          <span className="block truncate text-[13px] leading-[18px] text-ck-body">
                            {on ? `Select your ${(c.items || []).find((it) => it && it.kind === "choice")?.label?.toLowerCase() || "option"} · ${itemSummary((c.items || []).filter((it) => !it || it.kind !== "choice"))}` : itemSummary(c.items)}
                          </span>
                        </span>

                        <span className="shrink-0 whitespace-nowrap text-[17px] font-bold text-ck-planOrange">
                          {fromPrice ? <span className="font-bold">from </span> : null}
                          ₹{Number(c.price || 0)}
                          <small className="text-[13px] font-semibold text-ck-planOrange/80">/box</small>
                        </span>
                      </button>

                      {/* Customise panel — nested directly under its combo */}
                      {on && (
                        <div className="px-2 pt-[23px]">
                          <div className="flex flex-col gap-4 rounded-[20px] bg-ck-dlgTile p-4 shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
                            <div className="flex items-center justify-between border-b border-[rgba(151,72,0,0.1)] pb-1.5">
                              <span className="text-xs font-bold uppercase tracking-[0.6px] text-ck-cbRust">
                                Customise your {count}-item box
                              </span>
                              <span className="text-[11px] font-bold tracking-[0.44px] text-ck-body">
                                Step 2 of 2
                              </span>
                            </div>

                            {(c.items || []).map((it, idx) =>
                              it && it.kind === "choice" ? (
                                <div
                                  key={idx}
                                  className="flex h-14 items-center gap-2 rounded-[48px] bg-white px-4"
                                >
                                  <img src={icCutlery} alt="" className="h-[15px] w-[15px] shrink-0" />
                                  <span className="flex-1 truncate text-sm font-medium text-ck-signInk">
                                    {it.label || `Item ${idx + 1}`}:
                                  </span>
                                  <span className="relative shrink-0">
                                    <select
                                      value={choices[idx] || ""}
                                      onChange={(e) =>
                                        setChoices((p) => ({ ...p, [idx]: e.target.value }))
                                      }
                                      className="appearance-none rounded-[32px] bg-ck-planWell py-2 pl-4 pr-8 text-base font-semibold tracking-[-0.08px] text-ck-signInk outline-none focus:ring-2 focus:ring-ck-planOrange/30"
                                    >
                                      {optionObjs(it).map((o) => (
                                        <option key={o.name} value={o.name}>
                                          {o.name}
                                          {o.price > 0 ? ` (+₹${o.price})` : ""}
                                        </option>
                                      ))}
                                    </select>
                                    <img
                                      src={icChevronDown}
                                      alt=""
                                      className="pointer-events-none absolute right-3 top-1/2 h-[5.5px] w-[9px] -translate-y-1/2"
                                    />
                                  </span>
                                </div>
                              ) : (
                                <div
                                  key={idx}
                                  className="flex h-14 items-center justify-between rounded-[48px] bg-white px-4"
                                >
                                  <span className="flex items-center gap-2">
                                    <img src={icBowl} alt="" className="h-[17px] w-[17px] shrink-0" />
                                    <span className="text-sm font-medium text-ck-signInk">
                                      {it.name || it}
                                    </span>
                                  </span>
                                  <span className="rounded-full bg-ck-dlgWin px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.44px] text-ck-cbGreen">
                                    Included
                                  </span>
                                </div>
                              ),
                            )}

                            {(c.commonItems || []).length > 0 && (
                              <div className="flex flex-wrap items-center gap-1 px-2">
                                <span className="text-[11px] font-bold uppercase tracking-[0.55px] text-ck-dlgHint">
                                  Also included:
                                </span>
                                <span className="text-[13px] font-medium text-ck-signInk">
                                  {c.commonItems.join(" · ")}
                                </span>
                              </div>
                            )}

                            {(c.addOns || []).length > 0 && (
                              <div className="flex flex-col gap-1 pt-1">
                                <span className="text-[11px] font-bold uppercase tracking-[0.55px] text-ck-dlgHint">
                                  Add extras
                                </span>
                                {c.addOns.map((a) => {
                                  const addOn = picked.includes(a.name);
                                  return (
                                    <label
                                      key={a.name}
                                      className="flex h-14 cursor-pointer items-center justify-between rounded-[48px] bg-white px-4"
                                    >
                                      <span className="flex items-center gap-2">
                                        <input
                                          type="checkbox"
                                          className="sr-only"
                                          checked={addOn}
                                          onChange={() =>
                                            setPicked((p) =>
                                              addOn ? p.filter((n) => n !== a.name) : [...p, a.name],
                                            )
                                          }
                                        />
                                        <span
                                          className={`grid h-6 w-6 place-items-center rounded-md text-[10px] text-white transition ${
                                            addOn ? "bg-ck-planOrange" : "border-2 border-ck-cbMute"
                                          }`}
                                          aria-hidden="true"
                                        >
                                          {addOn && <img src={icCheck} alt="" className="h-[8px] w-[11px]" />}
                                        </span>
                                        <span className="text-sm font-medium text-ck-signInk">
                                          {a.name}
                                        </span>
                                      </span>
                                      <span className="text-base font-bold tracking-[-0.08px] text-ck-planOrange">
                                        +₹{Number(a.price) || 0}
                                      </span>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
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

        {/* ── Sticky dark rail: box visual + live bill + checkout ── */}
        <aside className="lg:sticky lg:top-24">
          <div className="relative overflow-hidden rounded-[28px] bg-ck-planInk p-7 shadow-[0_20px_48px_-8px_rgba(58,47,42,0.25)]">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-ck-planOrange/10 blur-[64px]"
            />

            {/* Recap chips + edit */}
            <div className="relative flex items-center justify-between border-b border-[rgba(233,225,221,0.1)] pb-4">
              <div className="flex flex-wrap items-center gap-1">
                {mealSlot && (
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-[0.3px] text-ck-cbPaper">
                    {mealSlot}
                  </span>
                )}
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-[0.3px] text-ck-cbPaper">
                  {count}-Item Box
                </span>
              </div>
              {onEditPreset && (
                <button
                  type="button"
                  onClick={onEditPreset}
                  aria-label="Edit box preset"
                  className="grid h-8 w-8 place-items-center rounded-full bg-white/15 text-ck-cbPaper transition hover:bg-white/25"
                >
                  <img src={icEdit} alt="" className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Meal type + selected badge */}
            <div className="relative flex flex-col gap-1 pt-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-base font-bold tracking-[-0.4px] text-ck-cbPaper">
                  CaterBox (boxed catering)
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ck-signTint/20 px-2.5 py-0.5 text-[11px] font-bold tracking-[0.44px] text-ck-cbGlow">
                  <img src={icCheckSelected} alt="" className="h-[7px] w-[9.5px]" /> Selected
                </span>
              </div>
              <p className="text-[13px] leading-[18px] text-ck-cbMute">
                Individual meal boxes for easy bulk delivery and distribution.
              </p>
            </div>

            {/* Spotlight stage */}
            <div className="relative py-4">
              <div className="relative grid min-h-[240px] place-items-center overflow-hidden rounded-2xl bg-gradient-to-b from-ck-cbStageTop to-ck-cbStageBot px-4 py-6 shadow-[inset_0_2px_4px_rgba(0,0,0,0.05)]">
                <div
                  aria-hidden
                  className="pointer-events-none absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ck-planOrange/20 blur-[40px]"
                />
                <div className="relative grid w-full place-items-center">
                  <img
                    className="h-48 w-full rounded-[48px] object-cover shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)]"
                    src={
                      coBranded
                        ? packCustomized
                        : biodegradable
                          ? packBiodegradable
                          : reusableCarrier
                            ? packCarrier
                            : stageBox
                    }
                    alt={`${packagingTag} meal box`}
                  />
                  {(hasTissue || hasCutlery || hasWater) && (
                    <div className="mt-2 flex items-center gap-2" aria-hidden="true">
                      {hasTissue && <img className="h-7 w-7 object-contain" src={tissueImg} alt="" />}
                      {hasCutlery && <img className="h-7 w-7 object-contain" src={cutleryImg} alt="" />}
                      {hasWater && <img className="h-7 w-7 object-contain" src={bottleImg} alt="" />}
                    </div>
                  )}
                </div>

                {liveContents && (
                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-[32px] bg-ck-cbVeil/80 px-3 py-1.5 backdrop-blur-[12px]">
                    <span className="truncate text-xs font-semibold tracking-[0.24px] text-ck-cbGlow">
                      {liveContents}
                    </span>
                    <span className="shrink-0 pl-2 text-[11px] font-bold tracking-[0.44px] text-ck-cbMute">
                      {packagingTag}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Box + vendor metadata */}
            <div className="relative flex items-center justify-between gap-3 border-b border-[rgba(233,225,221,0.1)] pb-4">
              <div className="min-w-0">
                <div className="text-xl font-bold tracking-[-0.3px] text-ck-cbPaper">
                  Choose your box
                </div>
                <div className="truncate text-xs leading-[18px] text-ck-cbMute">
                  {mealSlot ? `${mealSlot} · ` : ""}{count}-item box
                  {fulfilVendor && (
                    <>
                      {" · "}
                      <span className="font-semibold text-ck-cbPaper">Vendor: {fulfilVendor}</span>
                    </>
                  )}
                </div>
              </div>
              {fulfilVendor && (
                <button
                  type="button"
                  onClick={() => setShowVendor(true)}
                  className="shrink-0 rounded-full bg-ck-signBadge px-4 py-1.5 text-xs font-semibold tracking-[0.24px] text-ck-cbBtnInk transition hover:brightness-95"
                >
                  View details
                </button>
              )}
            </div>

            {/* Live bill */}
            {b && (
              <div className="relative flex flex-col gap-1 py-4">
                <Row label="Price per box" value={`₹${b.unit}`} />
                <Row
                  label={`${boxes || 0} ${boxes === 1 ? "box" : "boxes"} (₹${b.unit} × ${boxes || 0})`}
                  value={`₹${b.subtotal}`}
                />
                {addOns.map((a) => (
                  <Row
                    key={a.name}
                    label={`+ ${a.name} (+₹${a.price} × ${boxes || 0})`}
                    value={`₹${a.price * (boxes || 0)}`}
                  />
                ))}
                {carrierSaving > 0 && (
                  <Row
                    label={`Reusable carrier saving (−₹${carrierOff} × ${boxes || 0})`}
                    value={`−₹${carrierSaving}`}
                  />
                )}

                <div className="my-1 h-px w-full bg-[rgba(233,225,221,0.2)]" />

                <div className="flex items-end justify-between gap-3 pt-1">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-[0.55px] text-ck-cbMute">
                      Total for {boxes || 0} {boxes === 1 ? "guest" : "guests"}
                    </div>
                    <div className="text-[13px] leading-[18px] text-ck-cbMute">
                      Taxes &amp; delivery synced
                    </div>
                  </div>
                  <div className="shrink-0 text-[32px] font-extrabold leading-[40px] tracking-[-1.32px] text-ck-planOrange sm:text-[38px] lg:text-[44px] lg:leading-[44px]">
                    ₹{netTotal}
                  </div>
                </div>
              </div>
            )}

            {/* Checkout */}
            <div className="relative pt-1">
              <button
                type="button"
                disabled={!selectedCombo}
                onClick={() => onCheckout?.()}
                className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-ck-planOrange text-[18px] font-bold tracking-[-0.18px] text-white shadow-[0_8px_24px_-4px_rgba(249,127,26,0.35),0_2px_6px_-1px_rgba(249,127,26,0.2)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:bg-ck-planOrange/40 disabled:text-white/70 disabled:shadow-none"
              >
                Checkout <img src={icArrowRight} alt="" className="h-[13px] w-[13px]" />
              </button>
            </div>
          </div>
        </aside>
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
          className="fixed inset-0 z-[1400] flex animate-fade-in items-center justify-center bg-[rgba(20,20,35,0.5)] p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`About ${fulfilVendor}`}
          onClick={() => setShowVendor(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-[864px] animate-pop flex-col overflow-hidden rounded-[32px] shadow-[0_24px_64px_-12px_rgba(58,47,42,0.3)] sm:flex-row"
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
                      View our kitchen photos →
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

/** One line of the live bill on the dark rail. */
const Row = ({ label, value }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="min-w-0 truncate text-sm leading-[20px] text-ck-cbMute">{label}</span>
    <span className="shrink-0 text-sm font-semibold leading-[20px] text-ck-cbPaper">{value}</span>
  </div>
);

export default CaterBoxFoodSelector;
