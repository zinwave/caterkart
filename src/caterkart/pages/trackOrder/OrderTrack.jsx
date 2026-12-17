import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Seo from "../../../components/Seo";
import Wrapper from "../../components/wrapper";
import CaterBoxHeader from "../../components/caterboxHeader";
import {
  IconCart, IconCheck, IconChef, IconChevronDown, IconGift, IconHome, IconMapPin,
  IconPhone, IconReceipt, IconTruck,
} from "../../../components/icons/Icons";
import { fetchOrdersByPhone } from "../../services/order";
import { ButtonSpinner } from "../../components/skeleton";
import {
  KIND_LABEL, addressOf, billOf, dayTimeOf, dueAtOf, etaOf, guestsOf, headlineOf, inr,
  isCancelled, kindOf, num, orderRefOf, packagingOf, partnerOf, placedAtOf, statusChipOf,
  statusOf, timeOf, timelineOf, totalOf, vendorsOf,
} from "./trackModel";
import { BOX, Card, DarkCard, Eyebrow, ProgressBar, StatusChip } from "./trackUi";

// =====================================================
// Track one order — Figma 505:19001 (group ordering, out for delivery),
// 505:19280 (meal boxes, delivered), 505:19528 (Instamart, packing) and
// 505:19750 (meal boxes, preparing).
//
// One page, not four. The frames differ along two axes — what was ordered and
// how far along it is — and both are data, so the layout is shared and
// trackModel.js supplies the steps, copy and state. The kind panel below the
// timeline is the only place the three product lines genuinely diverge.
//
// Drawn mobile-first: the frames are 430px, every block is a stacked card, and
// nothing on them is side by side.
//
// Two departures from the frames, both deliberate. The bill shows no
// "Taxes & charges" row and is headed "Estimated total" rather than "Total
// paid": CaterKart quotes, the partner kitchen bills and collects, so a tax
// line or a paid-via-UPI line here would describe a transaction that does not
// happen. "Download invoice" is gone for the same reason — the kitchen issues
// the invoice, and a button that produced one with CaterKart's name on it
// would be the wrong document.
// =====================================================

const PHONE_KEY = "ck_track_phone";

/** "A", "A and B", "A, B and C" — join() alone gave "A and B and C". */
const list = (xs) =>
  xs.length < 3 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

export default function OrderTrack() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openDetails, setOpenDetails] = useState(false);

  // The list page stashes the verified number; a deep link without one has no
  // way to prove ownership, so it bounces back to the gate rather than
  // fetching anything.
  useEffect(() => {
    let live = true;
    const phone = (() => {
      try { return sessionStorage.getItem(PHONE_KEY) || ""; } catch { return ""; }
    })();
    if (!phone) { navigate("/caterbox/track", { replace: true }); return undefined; }

    setLoading(true);
    fetchOrdersByPhone(phone)
      .then((list) => {
        if (!live) return;
        const found = (Array.isArray(list) ? list : []).find((o) => String(o._id) === String(orderId));
        if (!found) setError("We couldn't find that order on this number.");
        setOrder(found || null);
      })
      .catch(() => live && setError("Couldn't load this order. Please try again."))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [orderId, navigate]);

  const model = useMemo(() => {
    if (!order) return null;
    const kind = kindOf(order);
    const raw = (order.order || order).menu_sections || [];
    // Legacy orders stored lines as strings; everything since stores objects
    // carrying the diet mark. Both have to render.
    const items = raw
      .map((m, i) =>
        typeof m === "string"
          ? { id: `l-${i}`, name: m, quantity: 0, veg: undefined }
          : { id: m?.id || `l-${i}`, ...m },
      )
      .filter((m) => m.name);
    return {
      kind,
      steps: timelineOf(order),
      head: headlineOf(order),
      chip: statusChipOf(order),
      total: totalOf(order),
      guests: guestsOf(order),
      ref: orderRefOf(order),
      vendors: vendorsOf(order),
      items,
      packaging: packagingOf(order),
      due: dueAtOf(order),
      eta: etaOf(order),
      placed: placedAtOf(order),
      address: addressOf(order),
      partner: partnerOf(order),
      bill: billOf(order),
      done: statusOf(order) === "delivered",
      cancelled: isCancelled(order),
    };
  }, [order]);

  return (
    <>
      <Seo title="Track your order" path="/caterbox/track" noindex />
      <Wrapper headerLeftType="home" headertext="Track your order" footer={false} bleed>
        <CaterBoxHeader
          backTo="/caterbox/track"
          backLabel="My Orders"
          trail="Track order"
          note={null}
          maxWidth={1152}
        />

        <div className="font-sans min-h-screen bg-ck-trBg pb-8 pt-4">
          <div className="mx-auto w-full max-w-[1152px] px-4">
            {loading ? (
              <div className={`${BOX} flex flex-col gap-4`}>
                <Card className="flex items-center justify-center gap-2 py-10 text-ck-trBody">
                  <ButtonSpinner size={16} />
                  <span className="text-[14px] font-medium">Loading your order…</span>
                </Card>
              </div>
            ) : error || !model ? (
              <div className={BOX}>
                <Card className="py-10 text-center">
                  <div className="text-[16px] font-bold text-ck-trInk">
                    {error || "Order not found"}
                  </div>
                  <Link
                    to="/caterbox/track"
                    className="mt-4 inline-flex min-h-[44px] items-center text-[13px] font-bold text-ck-trEyebrow"
                  >
                    ← Back to my orders
                  </Link>
                </Card>
              </div>
            ) : (
              <div className={`${BOX} ck-enter flex flex-col gap-4`}>
                {/* ── common page header ─────────────────────────── */}
                <header className="flex flex-col gap-1">
                  <Link
                    to="/caterbox/track"
                    className="flex min-h-[44px] w-fit items-center text-[13px] font-bold text-ck-trEyebrow"
                  >
                    ← My Orders
                  </Link>
                  <Eyebrow className="text-ck-trBody">Order {model.ref}</Eyebrow>
                  <h1 className="text-[28px] font-extrabold leading-[34px] tracking-[-0.5px] text-ck-trInk">
                    Track your <span className="text-ck-trAccent">order</span>
                  </h1>
                  <p className="text-[14px] font-medium leading-[21px] text-ck-trBody">
                    {KIND_LABEL[model.kind]} · Placed {dayTimeOf(model.placed) || "—"}
                  </p>
                </header>

                <StatusCard model={model} order={order} />
                <ProgressTimeline model={model} />

                {/* The frame puts the dark card above the group panel so the
                    rider's Call button is the first thing under the timeline
                    on the one screen where someone is actively waiting. */}
                {model.kind === "group" && <DeliveryBill model={model} />}

                <KindPanel model={model} />

                <OrderDetails
                  model={model}
                  open={openDetails}
                  onToggle={() => setOpenDetails((v) => !v)}
                />

                {model.kind !== "group" && <DeliveryBill model={model} />}
              </div>
            )}
          </div>
        </div>
      </Wrapper>
    </>
  );
}

/* ------------------------------------------------------------------ *
 * A) the status card
 * ------------------------------------------------------------------ */

function StatusCard({ model, order }) {
  const { head, chip, done, cancelled, due, eta, kind, vendors } = model;
  const live = kind === "instamart" && !done && !cancelled;

  // Three shapes on the frames, one per phase: a scheduled slot while the
  // kitchen still has it, a countdown once it is moving, a timestamp once it
  // has landed.
  const moving = ["out", "packing", "packed"].includes(
    model.steps.find((s) => s.state === "live")?.key,
  );

  return (
    <Card className="flex flex-col gap-3 p-[21px]">
      <span className="w-fit">
        {/*
          The heading right below already names the step, so a chip repeating
          it is spent space — the frames use it for the phase instead ("In
          progress", 505:19750). Instamart says so in its own colour on its
          own screen (505:19528); on the list, where the kind chip is already
          purple beside it, the status pill stays warm so the two do not
          compete.
        */}
        <StatusChip tone={live ? "mart" : chip.tone}>
          {live ? `Instamart · ${chip.label}` : done || cancelled ? chip.label : "In progress"}
        </StatusChip>
      </span>

      {!done && (
        <h2 className="text-[20px] font-bold leading-[26px] tracking-[-0.2px] text-ck-trInk">
          {head.label}
        </h2>
      )}

      <div className="flex flex-col">
        <Eyebrow className="text-ck-trBody">
          {done ? "Delivered at" : moving ? "Arriving by" : "Scheduled delivery"}
        </Eyebrow>
        {done ? (
          <span className="text-[24px] font-extrabold leading-8 tracking-[-0.3px] text-ck-trDone">
            {dayTimeOf(due) || "—"} ✓
          </span>
        ) : moving ? (
          <p className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-[32px] font-extrabold leading-10 tracking-[-0.75px] text-ck-trInk">
              {timeOf(due) || "—"}
            </span>
            {eta && (
              <span className="text-[13px] font-bold leading-[18px] text-ck-trEyebrow">{eta}</span>
            )}
          </p>
        ) : (
          <span className="text-[24px] font-extrabold leading-8 tracking-[-0.3px] text-ck-trInk">
            {dayTimeOf(due) || "—"}
          </span>
        )}
      </div>

      <p className="text-[14px] font-medium leading-[21px] text-ck-trBody">
        {cancelled
          ? "This order was cancelled. Nothing further will be delivered."
          : /* Naming the kitchens is worth a clause only while they are still
               cooking, and only when they ARE kitchens — "Instamart is
               handling this order" says nothing the chip above has not. */
            !done && kind !== "instamart" && vendors.length
            ? `${list(vendors)} ${vendors.length > 1 ? "are" : "is"} handling this order. ${head.body}`
            : head.body}
      </p>

      {!cancelled && <ProgressBar order={order} />}
    </Card>
  );
}

/* ------------------------------------------------------------------ *
 * B) the order-progress timeline
 * ------------------------------------------------------------------ */

/**
 * A glyph per step, so the rail is readable without colour alone.
 * Grey discs on the frames carry an icon too, not a blank.
 */
const STEP_ICON = {
  placed: IconReceipt,
  confirmed: IconCheck,
  preparing: IconChef,
  packing: IconCart,
  packed: IconGift,
  out: IconTruck,
  delivered: IconHome,
};

function ProgressTimeline({ model }) {
  const { steps, kind, vendors, head } = model;

  return (
    <Card className="flex flex-col gap-4 p-[21px]">
      <div className="flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-ck-trLive" />
        <Eyebrow className="text-ck-trInk">Order progress</Eyebrow>
      </div>

      <ol className="flex flex-col">
        {steps.map((s, i) => (
          <Step
            key={s.key}
            step={s}
            next={steps[i + 1]}
            last={i === steps.length - 1}
            finalDone={i === steps.length - 1 && s.state === "done"}
          />
        ))}
      </ol>

      {/*
        Group orders list the restaurants under the rail. One status is tracked
        for the order rather than one per kitchen, so the state is stated once
        above and the restaurants are simply listed — printing the same chip
        against every row would read as per-kitchen reporting we do not have.
      */}
      {kind === "group" && vendors.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-ck-trLine pt-4">
          <Eyebrow className="text-ck-trBody">Restaurant status</Eyebrow>
          {vendors.map((v) => (
            <div key={v} className="flex min-h-[44px] items-center justify-between gap-3">
              <span className="min-w-0 truncate text-[14px] font-bold text-ck-trInk">{v}</span>
              <StatusChip tone={model.done ? "done" : model.cancelled ? "stop" : "live"}>
                {head.label}
              </StatusChip>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function Step({ step, next, last, finalDone }) {
  const live = step.state === "live";
  const done = step.state === "done";
  // Finished work is a tick, the way the frames draw it; the step's own glyph
  // is reserved for what is happening now and what is still ahead, where it
  // actually says something.
  const Glyph = done ? IconCheck : STEP_ICON[step.key] || IconCheck;

  // The connector takes its colour from what it leads INTO: solid green behind
  // finished work, dashed orange on the run-up to whatever is happening now,
  // flat grey ahead of it.
  const rail = done && next?.state === "live"
    ? "border-l-2 border-dashed border-ck-trLive"
    : done
      ? "bg-ck-trDone"
      : "bg-ck-trLine";

  return (
    <li className={`relative flex gap-3 ${last ? "" : "pb-4"}`}>
      {/*
        The active step sits in a tinted block (Figma: #fff0e8, 16px radius,
        12px inset). It is painted as a backdrop that bleeds 12px OUTWARD
        rather than as padding on the row: padding would indent this step's
        disc by 12px and put a kink in the rail exactly where the eye is
        looking.
      */}
      {live && (
        <span
          aria-hidden
          className="absolute -inset-x-3 -top-3 bottom-1 rounded-2xl bg-ck-trStep"
        />
      )}

      <span className="relative w-7 shrink-0">
        <span
          className={`relative z-10 grid size-7 place-items-center rounded-full ${
            done
              ? "bg-ck-trDone text-white"
              : live
                ? "bg-ck-trLive text-white"
                : "border border-ck-trLine bg-white text-ck-trBody"
          }`}
        >
          <Glyph size={14} />
        </span>
        {/* Absolute, not a flex sibling: the row's bottom padding is the gap
            to the next disc, and a stretched flex child stops at the content
            box — which left every connector 16px short of the step it was
            meant to join. */}
        {!last && (
          <span
            aria-hidden
            className={`absolute inset-x-0 bottom-[-16px] top-7 mx-auto w-0.5 rounded-full ${rail}`}
          />
        )}
      </span>

      <span className="relative flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-2">
          <span
            className={`text-[15px] font-bold leading-[22px] ${
              done || live ? "text-ck-trInk" : "text-ck-trBody"
            }`}
          >
            {step.title}
          </span>
          {live && (
            <span className="rounded-full border border-ck-trLine bg-white px-2.5 py-[3px]">
              <Eyebrow className="normal-case text-ck-trEyebrow">In progress</Eyebrow>
            </span>
          )}
        </span>
        <span className="text-[13px] font-medium leading-[18px] text-ck-trBody">{step.body}</span>
        {step.at && (
          <Eyebrow className={`normal-case ${finalDone ? "text-ck-trDone" : "text-ck-trBody"}`}>
            {dayTimeOf(step.at)}
          </Eyebrow>
        )}
      </span>
    </li>
  );
}

/* ------------------------------------------------------------------ *
 * The kind-specific panel
 * ------------------------------------------------------------------ */

function KindPanel({ model }) {
  const { kind, items, vendors, guests, packaging } = model;
  const lines = items.reduce((n, m) => n + (Number(m.quantity) || 0), 0);

  if (kind === "instamart") {
    return (
      <Card className="flex flex-col gap-1.5 p-[21px]">
        <div className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-ck-trLive" />
          <Eyebrow className="text-ck-trInk">Instamart items</Eyebrow>
        </div>
        <p className="text-[16px] font-bold leading-[22px] text-ck-trInk">
          {items.length} product{items.length === 1 ? "" : "s"}
          {lines ? ` · ${lines} item${lines === 1 ? "" : "s"}` : ""}
        </p>
        <p className="text-[13px] font-medium leading-[18px] text-ck-trBody">
          Single shared host cart · see the full breakdown below.
        </p>
      </Card>
    );
  }

  if (kind === "group") {
    return (
      <Card className="flex flex-col gap-3 p-[21px]">
        <div className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-ck-trLive" />
          <Eyebrow className="text-ck-trInk">Group order</Eyebrow>
        </div>
        <p className="text-[16px] font-bold leading-[22px] text-ck-trInk">
          {guests ? `${guests} in this celebration` : "Group order"}
          {vendors.length ? ` · ${vendors.length} restaurant${vendors.length === 1 ? "" : "s"}` : ""}
        </p>
        {vendors.length > 0 && (
          <p className="text-[13px] font-medium leading-[18px] text-ck-trBody">
            {vendors.join(" · ")}
          </p>
        )}
      </Card>
    );
  }

  // Meal boxes: the frame splits them by diet, because that is the split the
  // customer chose and often the split across two kitchens.
  const veg = items.filter((m) => m.veg === true);
  const nonVeg = items.filter((m) => m.veg === false);
  const unknown = items.filter((m) => m.veg !== true && m.veg !== false);

  return (
    <Card className="flex flex-col gap-3 p-[21px]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-ck-trLive" />
          <Eyebrow className="text-ck-trInk">Your meal boxes</Eyebrow>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {/* The frame puts an event name in the first chip. CaterBox orders
            store the packaging choice in that field, not an event, so the
            chip would have repeated the footer row — guests and packaging are
            what we actually know. */}
        {guests > 0 && (
          <span className="rounded-full bg-ck-trWell px-3 py-1">
            <Eyebrow className="normal-case text-ck-trEyebrow">{guests} guests</Eyebrow>
          </span>
        )}
        <span className="rounded-full bg-ck-trTile px-3 py-1">
          <Eyebrow className="normal-case text-ck-trInk">{packaging}</Eyebrow>
        </span>
      </div>

      {[
        ["veg", veg],
        ["nonveg", nonVeg],
        ["plain", unknown],
      ]
        .filter(([, list]) => list.length > 0)
        .map(([diet, list]) => (
          <DietRow key={diet} diet={diet} list={list} vendors={vendors} />
        ))}

      <div className="border-t border-ck-trLine pt-3">
        <p className="text-[14px] font-medium leading-[21px] text-ck-trBody">
          Packaging: <span className="font-bold text-ck-trInk">{packaging}</span>
        </p>
      </div>
    </Card>
  );
}

/** One diet group — its mark, its boxes, and which kitchen is cooking them. */
function DietRow({ diet, list, vendors }) {
  const boxes = list.reduce((n, m) => n + (Number(m.quantity) || 0), 0);
  const names = list.map((m) => m.name).join(" · ");
  const vendor = list.find((m) => m.vendor)?.vendor || vendors[diet === "nonveg" ? 1 : 0] || vendors[0];

  return (
    <div className="flex items-start gap-2">
      <span className="mt-1 shrink-0">
        {diet === "nonveg" ? <NonVegMark /> : diet === "veg" ? <VegMark /> : <span className="block size-4" />}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[14px] font-bold leading-[21px] text-ck-trInk">
          {diet === "nonveg" ? "Non-veg" : diet === "veg" ? "Veg" : "Items"}
          {boxes ? ` · ${boxes} box${boxes === 1 ? "" : "es"}` : ""} — {names}
        </span>
        {vendor && (
          <span className="text-[13px] font-medium leading-[18px] text-ck-trBody">
            Vendor: {vendor}
          </span>
        )}
      </span>
    </div>
  );
}

/** The FSSAI diet marks — a dot in a green square, a triangle in a red one. */
const VegMark = () => (
  <span className="grid size-4 place-items-center rounded-lg border border-ck-trDone">
    <span className="size-2 rounded-full bg-ck-trDone" />
  </span>
);

const NonVegMark = () => (
  <span className="grid size-4 place-items-center rounded-lg border border-ck-trErr">
    <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
      <path d="M4 0.5 7.5 7H0.5Z" fill="#ba1a1a" />
    </svg>
  </span>
);

/* ------------------------------------------------------------------ *
 * C) the order-details accordion
 * ------------------------------------------------------------------ */

function OrderDetails({ model, open, onToggle }) {
  const { items, total, kind, packaging } = model;
  const boxes = items.reduce((n, m) => n + (Number(m.quantity) || 0), 0);
  const summary =
    kind === "instamart"
      ? `${items.length} product${items.length === 1 ? "" : "s"}`
      : kind === "group"
        ? `${boxes || items.length} item${(boxes || items.length) === 1 ? "" : "s"}${
            model.guests ? ` · ${model.guests} people` : ""
          }`
        : boxes
          ? `${boxes} box${boxes === 1 ? "" : "es"}`
          : `${items.length} line${items.length === 1 ? "" : "s"}`;

  return (
    <section className="overflow-hidden rounded-[24px] border border-ck-trLine bg-white shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-h-[56px] w-full items-center justify-between gap-3 px-[21px] py-3 text-left"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="text-[16px] font-bold leading-[22px] text-ck-trInk">Order details</span>
          <span className="rounded-full bg-ck-trTile px-2.5 py-0.5">
            <Eyebrow className="normal-case text-ck-trBody">{summary}</Eyebrow>
          </span>
        </span>
        <span
          className={`shrink-0 text-ck-trBody transition-transform ${open ? "rotate-180" : ""}`}
        >
          <IconChevronDown size={18} />
        </span>
      </button>

      {open && (
        <div className="border-t border-ck-trLine px-[21px] pb-[21px] pt-4">
          {items.length === 0 ? (
            <p className="text-[13px] font-medium text-ck-trBody">
              No line items recorded for this order.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-ck-trLine">
              {items.map((m) => (
                <div key={m.id} className="flex items-start justify-between gap-4 py-3">
                  <span className="min-w-0">
                    <span className="block text-[14px] font-bold leading-[21px] text-ck-trInk">
                      {m.name}
                    </span>
                    <span className="block text-[13px] font-medium leading-[18px] text-ck-trBody">
                      {m.quantity || 0}
                      {num(m.pricePerItem) ? ` × ${inr(num(m.pricePerItem))}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-[14px] font-bold tabular-nums text-ck-trInk">
                    {inr(num(m.price))}
                  </span>
                </div>
              ))}
              {kind === "mealbox" && (
                <div className="flex items-start justify-between gap-4 py-3">
                  <span className="text-[13px] font-medium leading-[18px] text-ck-trBody">
                    Packaging · {packaging}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-4 pt-3">
                <span className="text-[14px] font-bold text-ck-trInk">Estimated total</span>
                <span className="text-[16px] font-extrabold tabular-nums text-ck-trInk">
                  {inr(total)}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ *
 * D) the dark delivery & bill card
 * ------------------------------------------------------------------ */

function DeliveryBill({ model }) {
  const { address, due, total, done, cancelled, bill, partner, vendors, eta, kind } = model;

  return (
    <DarkCard className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Eyebrow className="text-ck-trRailMu">Delivery details</Eyebrow>
        <div className="flex items-start gap-2">
          <span className="mt-0.5 shrink-0 text-ck-trRailMu">
            <IconMapPin size={16} />
          </span>
          <span className="text-[14px] font-medium leading-[21px] text-white">
            {address || "Address on file"}
          </span>
        </div>
        <span className="text-[13px] font-bold leading-[18px] text-ck-trLive">
          {cancelled
            ? "Cancelled"
            : done
              ? `Delivered ${dayTimeOf(due) || ""}`.trim()
              : `Scheduled for ${dayTimeOf(due) || "—"}${eta ? ` · ${eta}` : ""}`}
        </span>

        {partner && (
          <div className="mt-1 flex items-center justify-between gap-3 rounded-2xl bg-ck-trRailLn p-3">
            <span className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ck-trLive text-[15px] font-bold text-ck-trInk">
                {partner.name.charAt(0).toUpperCase()}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-[16px] font-bold leading-[22px] text-white">
                  {partner.name}
                </span>
                <span className="text-[13px] font-medium leading-[18px] text-ck-trRailMu">
                  Delivery partner{partner.vehicle ? ` · ${partner.vehicle}` : ""}
                </span>
              </span>
            </span>
            {partner.phone && (
              <a
                href={`tel:${partner.phone}`}
                className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-ck-trLive bg-ck-trRail px-4 text-[13px] font-bold text-ck-trLive"
              >
                <IconPhone size={14} />
                Call
              </a>
            )}
          </div>
        )}
      </div>

      {/* ── the bill ──────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2 border-t border-ck-trRailLn pt-[17px]">
        <Eyebrow className="text-ck-trRailMu">Bill summary</Eyebrow>
        {bill.detailed ? (
          <>
            <BillRow k="Item total" v={inr(bill.food)} />
            {bill.discount > 0 && <BillRow k="Discounts" v={`−${inr(bill.discount)}`} />}
            {bill.service > 0 && <BillRow k="Service" v={inr(bill.service)} />}
            <BillRow k="Delivery charges" v={bill.fees > 0 ? inr(bill.fees) : "Included"} />
          </>
        ) : (
          <BillRow k="Item total" v={inr(total)} />
        )}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-y-2 border-t border-ck-trRailLn pt-[17px]">
        <span className="flex flex-col">
          {/*
            "Estimated total", not "Total paid". The partner kitchen bills and
            collects; this figure is the quote CaterKart arranged, which is why
            there is no tax line above it and no payment method under it.
          */}
          <Eyebrow className="text-ck-trRailMu">Estimated total</Eyebrow>
          <span className="text-[13px] font-medium leading-[18px] text-ck-trRailMu">
            {/* Named only when there is one kitchen to name. An Instamart run
                is settled with Instamart, and a three-restaurant group order
                has no single payee to print here. */}
            {kind !== "instamart" && vendors.length === 1
              ? `Payable to ${vendors[0]} on delivery`
              : "Payable on delivery"}
          </span>
        </span>
        <span className="text-[32px] font-extrabold leading-10 tracking-[-0.75px] tabular-nums text-ck-trLive">
          {inr(total)}
        </span>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-ck-trRailLn pt-[17px]">
        {done && (
          <Link
            to="/caterbox"
            className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-ck-trAccent px-5 text-[15px] font-bold leading-5 text-white transition hover:brightness-110"
          >
            Reorder
          </Link>
        )}
        <Link
          to="/contact"
          className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-white px-5 text-[13px] font-bold leading-[18px] text-ck-trInk transition hover:brightness-95"
        >
          Need help with this order?
        </Link>
        {!done && !cancelled && (
          <Link
            to="/contact"
            className="flex min-h-[44px] w-full items-center justify-center rounded-full px-5 text-[13px] font-bold leading-[18px] text-ck-trLive"
          >
            Contact vendor
          </Link>
        )}
      </div>
    </DarkCard>
  );
}

const BillRow = ({ k, v }) => (
  <div className="flex items-center justify-between gap-4">
    <span className="text-[13px] font-medium leading-[18px] text-ck-trRailMu">{k}</span>
    <span className="text-[13px] font-medium leading-[18px] tabular-nums text-white">{v}</span>
  </div>
);
