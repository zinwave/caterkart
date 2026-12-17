import React, { useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import Seo from "../../../components/Seo";
import CaterBoxHeader from "../../components/caterboxHeader";
import OccasionAmbience from "../../components/occasionAmbience";
import PageIntro from "../../components/pageIntro";
import { OCCASIONS, occasionFor } from "../../data/occasions";
import {
  ADD_ON_GROUPS,
  addOnsForOccasion,
  addOnLineTotal,
  addOnRateLabel,
} from "../../data/addOns";
import icTickBox from "../../assets/figma/ic-tick-box.svg";
import icArrowRight from "../../assets/figma/ic-arrow-right.svg";

// =====================================================
// /caterbox/add-ons — the step between the menu and checkout.
//
// NOT WIRED INTO THE FLOW YET, deliberately. Nothing links here and the
// Continue button goes nowhere; the route exists so the catalogue and the
// layout can be reviewed on their own. When it is signed off, three things
// connect it: the menu builder's Checkout navigates here instead, this page's
// Continue navigates to /caterbox/checkout with `addOns` in route state, and
// the catalogue moves behind an API. The preview strip below comes out at the
// same time, because the occasion will arrive in route state.
//
// Event-dependent is the whole point: what you can add to a Christmas lunch
// is not what you add to a pooja. The catalogue tags each item with the
// occasions it belongs to (data/addOns.js) and this page only ever renders
// the matching set.
//
// Design language is the menu builder's (Figma 143:3488): section headings
// with an orange dot, white cards on cream with a 1px selected edge, and the
// dark order rail on the right carrying the running total.
// =====================================================

const PREVIEW_ORDER = ["Christmas", "New Year"];

/** Seasonal first — those two are the sets being reviewed. */
const PREVIEW_OCCASIONS = [
  ...PREVIEW_ORDER.map((v) => OCCASIONS.find((o) => o.v === v)).filter(Boolean),
  ...OCCASIONS.filter((o) => !PREVIEW_ORDER.includes(o.v)),
];

const AddOns = () => {
  const nav = useLocation().state || {};

  // Route state when the flow eventually feeds this page; the preview strip
  // otherwise, so the route is usable on its own from the URL.
  const [eventType, setEventType] = useState(nav.eventType || "Christmas");
  const [guests, setGuests] = useState(Number(nav.guests) || 50);
  const [picked, setPicked] = useState({}); // { [id]: qty } — qty is 1 for toggles

  const occasion = occasionFor(eventType);
  const available = useMemo(() => addOnsForOccasion(eventType), [eventType]);

  const groups = ADD_ON_GROUPS.map((g) => ({
    ...g,
    items: available.filter((a) => a.group === g.id),
  })).filter((g) => g.items.length > 0);

  const isOn = (id) => picked[id] != null;
  const toggle = (addOn) =>
    setPicked((p) => {
      const next = { ...p };
      if (next[addOn.id] != null) delete next[addOn.id];
      else next[addOn.id] = 1;
      return next;
    });
  const setQty = (addOn, qty) =>
    setPicked((p) => {
      const next = { ...p };
      const n = Math.max(0, Math.min(addOn.max || 99, qty));
      if (n === 0) delete next[addOn.id];
      else next[addOn.id] = n;
      return next;
    });

  const lines = available
    .filter((a) => isOn(a.id))
    .map((a) => ({
      addOn: a,
      qty: picked[a.id],
      rate: addOnRateLabel(a, { guests, qty: picked[a.id] }),
      total: addOnLineTotal(a, { guests, qty: picked[a.id] }),
    }));
  const total = lines.reduce((s, l) => s + l.total, 0);

  return (
    <>
      <Seo
        title="Add-ons for your event"
        description="Cake, decor, return gifts and service staff to go with your CaterBox order."
        path="/caterbox/add-ons"
        noindex
      />

      <CaterBoxHeader
        backTo="/caterbox/menu"
        backLabel="Menu builder"
        trail="Add-ons"
        note="Optional extras"
        maxWidth={1152}
      />

      <div className="font-sans min-h-[720px] bg-ck-cream pb-12 pt-4 sm:pt-6 md:pt-8">
        <OccasionAmbience occasion={eventType} />

        <div className="ck-enter mx-auto flex w-full max-w-[1152px] flex-col gap-6 px-4 pb-6 sm:px-5 md:px-6 lg:gap-8 lg:pb-8">
          <PageIntro
            title={
              <>
                Make it feel like{" "}
                <span className="font-normal text-ck-planOrange">an occasion</span>
              </>
            }
            subtitle="Optional extras for your event"
          />

          {/*
            Preview-only control. The occasion normally arrives from the
            configure screen; until this page is in the flow there is nothing
            to arrive, so it is picked here — and it doubles as the way to
            review each occasion's catalogue side by side.
          */}
          <div className="rounded-2xl border border-dashed border-ck-dlgOutline bg-white/60 p-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.55px] text-ck-dlgHint">
                Preview as
              </span>
              <span className="text-[11px] text-ck-body/70">
                not part of the page — the occasion will come from the order
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {PREVIEW_OCCASIONS.map((o) => {
                const on = o.v === eventType;
                return (
                  <button
                    key={o.v}
                    type="button"
                    onClick={() => {
                      setEventType(o.v);
                      setPicked({});
                    }}
                    aria-pressed={on}
                    className={`rounded-full px-3.5 py-1.5 text-[13px] font-bold transition ${
                      on
                        ? "bg-ck-clay text-ck-inkDeep ring-2 ring-ck-orange"
                        : "bg-ck-chipIdle text-ck-body hover:bg-ck-clay"
                    }`}
                  >
                    <span aria-hidden="true">{o.icon}</span> {o.label}
                  </button>
                );
              })}
            </div>

            <label className="mt-4 flex flex-wrap items-center gap-2 text-[13px] text-ck-body">
              <span className="font-bold">Guests</span>
              <input
                value={guests}
                onChange={(e) =>
                  setGuests(Number(e.target.value.replace(/\D/g, "").slice(0, 4)) || 0)
                }
                inputMode="numeric"
                className="w-24 rounded-full border border-[rgba(222,193,176,0.6)] bg-white px-4 py-1.5 text-center text-[15px] font-bold text-ck-inkDeep outline-none focus:border-ck-orange"
                aria-label="Number of guests"
              />
              <span className="text-ck-body/70">drives every per-guest price below</span>
            </label>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_480px]">
            {/* ── The catalogue ── */}
            <div className="flex min-w-0 flex-col gap-8 lg:gap-10">
              {groups.map((g) => (
                <section key={g.id} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="flex items-center gap-2 text-xs font-bold uppercase leading-4 tracking-[0.6px] text-neutral-800">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-ck-cbPick" />
                      {g.title}
                    </span>
                    <span className="pl-4 text-xs leading-[18px] text-neutral-500">{g.hint}</span>
                  </div>

                  <div className="flex flex-col gap-3">
                    {g.items.map((a) => {
                      const on = isOn(a.id);
                      const qty = picked[a.id] || 1;
                      const stepper = a.unit === "unit";
                      return (
                        <div
                          key={a.id}
                          className={`flex items-center justify-between gap-3 rounded-2xl border bg-white p-[15px] transition ${
                            on
                              ? "border-orange-400 shadow-[0_0_0_1px_rgba(254,215,170,0.5)]"
                              : "border-stone-200 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.05)]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggle(a)}
                            aria-pressed={on}
                            className="flex min-w-0 flex-1 items-center gap-[14px] text-left"
                          >
                            <span
                              className={`grid h-14 w-14 shrink-0 place-items-center rounded-xl border text-[22px] ${
                                on ? "border-orange-200 bg-ck-cbCardOn" : "border-stone-200 bg-stone-50"
                              }`}
                              aria-hidden="true"
                            >
                              {a.icon}
                            </span>

                            <span className="flex min-w-0 flex-col gap-0.5">
                              <span className="text-sm font-bold leading-[21px] text-neutral-900">
                                {a.name}
                              </span>
                              <span className="text-xs leading-[18px] text-neutral-500">
                                {a.desc}
                              </span>
                            </span>
                          </button>

                          <div className="flex shrink-0 items-center gap-3 pl-3">
                            <span className="text-right">
                              <span className="block whitespace-nowrap text-xs font-bold leading-4 text-ck-cbPick">
                                ₹{a.price}
                                {a.unit === "guest" && "/guest"}
                                {a.unit === "unit" && `/${a.unitLabel}`}
                              </span>
                              {on && (
                                <span className="block whitespace-nowrap text-[11px] leading-4 text-neutral-400">
                                  = ₹{addOnLineTotal(a, { guests, qty })}
                                </span>
                              )}
                            </span>

                            {stepper && on ? (
                              <span className="flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 p-1">
                                <button
                                  type="button"
                                  onClick={() => setQty(a, qty - 1)}
                                  aria-label={`Fewer ${a.name}`}
                                  className="grid size-6 place-items-center rounded-full text-neutral-600 transition hover:bg-white"
                                >
                                  −
                                </button>
                                <span className="min-w-5 text-center text-xs font-bold text-neutral-900">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setQty(a, qty + 1)}
                                  aria-label={`More ${a.name}`}
                                  className="grid size-6 place-items-center rounded-full text-neutral-600 transition hover:bg-white"
                                >
                                  +
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => toggle(a)}
                                aria-pressed={on}
                                aria-label={on ? `Remove ${a.name}` : `Add ${a.name}`}
                                className={`grid size-5 place-items-center rounded-md transition ${
                                  on ? "bg-ck-cbPick" : "border-2 border-stone-300 bg-white"
                                }`}
                              >
                                {on && <img src={icTickBox} alt="" className="h-4 w-4" />}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>

            {/* ── Running total ── */}
            <aside className="min-w-0 lg:sticky lg:top-36">
              <div className="relative overflow-hidden rounded-[28px] bg-ck-planInk p-7 shadow-[0_20px_48px_-8px_rgba(58,47,42,0.25)]">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-ck-planOrange/10 blur-[64px]"
                />

                <div className="relative flex flex-wrap items-center gap-1 border-b border-[rgba(233,225,221,0.1)] pb-4">
                  {occasion && (
                    <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-[0.3px] text-ck-cbPaper">
                      <span aria-hidden="true">{occasion.icon}</span> {occasion.label}
                    </span>
                  )}
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-[0.3px] text-ck-cbPaper">
                    {guests} {guests === 1 ? "guest" : "guests"}
                  </span>
                </div>

                <div className="relative flex flex-col gap-1 pt-4">
                  <span className="text-base font-bold tracking-[-0.4px] text-ck-cbPaper">
                    Your add-ons
                  </span>
                  <p className="text-[13px] leading-[18px] text-ck-cbMute">
                    Billed on top of the meal boxes, on the same invoice.
                  </p>
                </div>

                <div className="relative flex flex-col gap-3 py-5">
                  {lines.length === 0 ? (
                    <div className="rounded-2xl bg-ck-planSunken px-4 py-6 text-center">
                      <div aria-hidden="true" className="text-[26px]">
                        {occasion?.icon || "🎈"}
                      </div>
                      <p className="mt-2 text-[13px] leading-[19px] text-ck-cbMute">
                        Nothing added yet. Everything here is optional — the boxes
                        arrive complete without it.
                      </p>
                    </div>
                  ) : (
                    lines.map((l) => (
                      <div key={l.addOn.id} className="flex items-start justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-ck-cbPaper">
                            <span aria-hidden="true">{l.addOn.icon}</span> {l.addOn.name}
                          </span>
                          <span className="block text-xs text-ck-cbMute">{l.rate}</span>
                        </span>
                        <span className="shrink-0 text-sm font-semibold text-ck-cbPaper">
                          ₹{l.total}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="relative h-px w-full bg-[rgba(233,225,221,0.2)]" />

                <div className="relative flex items-end justify-between gap-3 pt-4">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-[0.55px] text-ck-cbMute">
                      Add-ons total
                    </div>
                    <div className="text-[13px] leading-[18px] text-ck-cbMute">
                      {lines.length} {lines.length === 1 ? "extra" : "extras"} selected
                    </div>
                  </div>
                  <div className="shrink-0 text-[32px] font-extrabold leading-[40px] tracking-[-1.32px] text-ck-planOrange lg:text-[44px] lg:leading-[44px]">
                    ₹{total}
                  </div>
                </div>

                {/*
                  Inert on purpose while the route is out of the flow — see the
                  note at the top of this file. It is rendered rather than
                  hidden so the rail reads at its real height during review.
                */}
                <div className="relative pt-5">
                  <button
                    type="button"
                    disabled
                    title="Not connected yet — this page is in review"
                    className="inline-flex h-14 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-ck-planOrange/40 text-[18px] font-bold tracking-[-0.18px] text-white/70"
                  >
                    Continue to checkout <img src={icArrowRight} alt="" className="h-[13px] w-[13px] opacity-70" />
                  </button>
                  <p className="mt-2.5 text-center text-[11px] font-semibold text-ck-cbMute">
                    In review — not yet part of the ordering flow
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </>
  );
};

export default AddOns;
