import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Seo from "../../../components/Seo";
import Wrapper from "../../components/wrapper";
import CaterBoxHeader from "../../components/caterboxHeader";
import { fetchOrdersByPhone } from "../../services/order";
import {
  KIND_LABEL, addressOf, billOf, dayTimeOf, dueAtOf, guestsOf, headlineOf, inr, isCancelled,
  kindOf, num, orderRefOf, packagingOf, paidOf, placedAtOf, progressOf, statusOf,
  timelineOf, totalOf, vendorsOf,
} from "./trackModel";
import "./styles.scss";

// =====================================================
// Track one order — Figma 272:26127 (meal boxes, preparing), 272:25424
// (group order, out for delivery), 272:25923 (Instamart, packing) and
// 272:25696 (meal boxes, delivered).
//
// One page, not four. The frames differ along two axes — what was ordered and
// how far along it is — and both are data, so the layout is shared and
// trackModel.js supplies the steps, copy and state. The kind-specific panel
// below the timeline is the only place the three product lines diverge.
// =====================================================

const PHONE_KEY = "ck_track_phone";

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
    return {
      kind,
      steps: timelineOf(order),
      head: headlineOf(order),
      prog: progressOf(order),
      total: totalOf(order),
      paid: paidOf(order),
      guests: guestsOf(order),
      ref: orderRefOf(order),
      vendors: vendorsOf(order),
      items: (order.order || order).menu_sections || [],
      packaging: packagingOf(order),
      due: dueAtOf(order),
      placed: placedAtOf(order),
      address: addressOf(order),
      bill: billOf(order),
      done: statusOf(order) === "delivered",
      cancelled: isCancelled(order),
    };
  }, [order]);

  return (
    <>
      <Seo title="Track your order" path="/caterbox/track" noindex />
      <Wrapper headerLeftType="home" headertext="Track your order" footer={false} bleed>
        <CaterBoxHeader backTo="/caterbox/track" backLabel="My Orders" trail="Track order" note={null} maxWidth={1152} />

        <div className="font-sans min-h-[520px] bg-ck-cream pb-12 pt-6 md:pt-8">
          <div className="mx-auto w-full max-w-[1152px] px-5 md:px-6">
            {loading ? (
              <div className="rounded-3xl bg-white p-10 text-center text-[14px] text-ck-trBody">Loading your order…</div>
            ) : error || !model ? (
              <div className="rounded-3xl bg-white p-10 text-center">
                <div className="text-[15px] font-bold text-ck-trInk">{error || "Order not found"}</div>
                <Link to="/caterbox/track" className="mt-4 inline-block text-[14px] font-bold text-ck-trAccent underline underline-offset-2">
                  Back to my orders
                </Link>
              </div>
            ) : (
              <>
                <div className="text-[11px] font-semibold uppercase leading-[15px] tracking-[0.55px] text-ck-trBody">
                  Order {model.ref}
                </div>
                <h1 className="text-[28px] font-extrabold leading-[36px] tracking-[-0.6px] text-ck-trInk md:text-[36px] md:leading-[42px]">
                  Track your <span className="text-ck-trAccent">order</span>
                </h1>
                <p className="mt-1 text-[13px] text-ck-trBody">
                  {KIND_LABEL[model.kind]} · Placed {dayTimeOf(model.placed)}
                </p>

                <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
                  <div className="flex min-w-0 flex-col gap-4">
                    <StatusCard model={model} />
                    <Timeline steps={model.steps} />
                    <KindPanel model={model} />
                    <OrderDetails
                      model={model}
                      open={openDetails}
                      onToggle={() => setOpenDetails((v) => !v)}
                    />
                  </div>

                  <SummaryRail model={model} />
                </div>
              </>
            )}
          </div>
        </div>
      </Wrapper>
    </>
  );
}

/** The headline card: state, the time that matters, and a segmented bar. */
function StatusCard({ model }) {
  const { head, prog, done, kind, due } = model;
  const segs = Array.from({ length: prog.total }, (_, i) =>
    done ? "done" : i < prog.done ? "done" : i === prog.done ? "live" : "idle",
  );
  return (
    <section className="rounded-3xl bg-white p-5 drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {/* The chip names the product line; the heading names the state. It
              used to carry the state too, which just said it twice. */}
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-bold ${
              kind === "instamart" ? "bg-ck-trMartBg text-ck-trMart" : "bg-ck-chipFoodBg text-ck-trAccent"
            }`}
          >
            {KIND_LABEL[kind]}
          </span>
          <h2 className="mt-2 flex items-center gap-1.5 text-[20px] font-bold leading-7 text-ck-trInk">
            {head.label}
            {done && (
              <span className="grid size-5 place-items-center rounded-full bg-ck-trDoneBg text-ck-trDone">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m5 13 4 4L19 7" />
                </svg>
              </span>
            )}
          </h2>
          <p className="mt-1 max-w-[46ch] text-[13px] leading-[19px] text-ck-trBody">{head.body}</p>
        </div>

        <div className="text-right">
          <div className="text-[11px] font-semibold uppercase tracking-[0.5px] text-ck-trBody">
            {done ? "Delivered at" : "Scheduled delivery"}
          </div>
          <div className="text-[20px] font-extrabold leading-7 text-ck-trInk">
            {dayTimeOf(due) || "—"}
            {done && " ✓"}
          </div>
        </div>
      </div>

      <div className="mt-4 flex gap-1.5">
        {segs.map((s, i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full ${
              s === "done" ? "bg-ck-trDone" : s === "live" ? "bg-ck-trLive" : "bg-ck-trIdle/60"
            }`}
          />
        ))}
      </div>
    </section>
  );
}

function Timeline({ steps }) {
  return (
    <section className="rounded-3xl bg-white p-5 drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
      <SectionHead>Order progress</SectionHead>
      <ol className="mt-4">
        {steps.map((s, i) => (
          <li key={s.key} className="relative flex gap-3 pb-5 last:pb-0">
            {/* The rule is drawn between dots rather than behind them, so a
                completed run reads as one continuous line. */}
            {i < steps.length - 1 && (
              <span
                aria-hidden
                className={`absolute left-[11px] top-6 h-[calc(100%-16px)] w-px ${
                  s.state === "done" ? "bg-ck-trDone/40" : "bg-ck-trIdle"
                }`}
              />
            )}
            <span
              className={`relative z-[1] grid size-6 shrink-0 place-items-center rounded-full border-2 ${
                s.state === "done"
                  ? "border-ck-trDone bg-ck-trDone text-white"
                  : s.state === "live"
                    ? "border-ck-trLive bg-ck-trLive text-white"
                    : "border-ck-trIdle bg-white text-ck-trIdle"
              }`}
            >
              {s.state === "done" ? (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m5 13 4 4L19 7" />
                </svg>
              ) : (
                <span className={`size-1.5 rounded-full ${s.state === "live" ? "bg-white" : "bg-ck-trIdle"}`} />
              )}
            </span>

            <div
              className={`min-w-0 flex-1 rounded-xl px-3 py-1.5 ${
                s.state === "live" ? "-mx-1 bg-ck-chipFoodBg/60" : ""
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-[14px] font-bold ${s.state === "idle" ? "text-ck-trBody" : "text-ck-trInk"}`}>
                  {s.title}
                </span>
                {s.state === "live" && (
                  <span className="rounded-full bg-ck-chipFoodBg px-2 py-0.5 text-[11px] font-bold text-ck-trLive">
                    In progress
                  </span>
                )}
                {s.at && (
                  <span className="ml-auto shrink-0 text-[12px] text-ck-trBody">{dayTimeOf(s.at)}</span>
                )}
              </div>
              <p className="text-[12.5px] leading-[18px] text-ck-trBody">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The one block that genuinely differs between the three product lines. */
function KindPanel({ model }) {
  const { kind, items, guests, packaging, vendors } = model;

  if (kind === "instamart") {
    const products = items.length;
    const units = items.reduce((n, m) => n + (Number(m.quantity) || 0), 0);
    return (
      <section className="rounded-3xl bg-white p-5 drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
        <SectionHead>Instamart items</SectionHead>
        <div className="mt-3 text-[14px] font-bold text-ck-trInk">
          {products} product{products === 1 ? "" : "s"} · {units} item{units === 1 ? "" : "s"}
        </div>
        <p className="mt-1 text-[12.5px] text-ck-trBody">
          Single shared host cart · See full item breakdown below.
        </p>
      </section>
    );
  }

  if (kind === "group") {
    // One status is tracked for the order, not one per restaurant. Printing
    // the same label against every row would read as independent per-kitchen
    // reporting we do not actually have, so the state is stated once and the
    // restaurants are simply listed.
    return (
      <section className="rounded-3xl bg-white p-5 drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionHead>Restaurants in this order</SectionHead>
          <span className="text-[12px] font-bold text-ck-trLive">{model.head.label}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {(vendors.length ? vendors : ["Your restaurant"]).map((v) => (
            <span key={v} className="rounded-full bg-ck-trWell px-3 py-1.5 text-[13px] font-bold text-ck-trInk">
              {v}
            </span>
          ))}
        </div>
        <p className="mt-3 text-[12.5px] leading-[18px] text-ck-trBody">
          Deliveries from all {vendors.length || 1} restaurant{vendors.length === 1 ? "" : "s"} are
          timed to arrive together.
        </p>
      </section>
    );
  }

  const veg = items.filter((m) => m.veg !== false);
  const nonVeg = items.filter((m) => m.veg === false);
  return (
    <section className="rounded-3xl bg-white p-5 drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
      <div className="flex items-center justify-between gap-3">
        <SectionHead>Your meal boxes</SectionHead>
        {vendors.length > 0 && (
          <span className="text-[12px] font-bold text-ck-trAccent">{vendors.join(" · ")}</span>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Chip>{guests} guests</Chip>
        <Chip>{packaging}</Chip>
      </div>
      <div className="mt-3 flex flex-col gap-2">
        {[["Veg", veg, "bg-ck-gsVeg"], ["Non-veg", nonVeg, "bg-ck-gsNonVeg"]]
          .filter(([, list]) => list.length > 0)
          .map(([label, list, dot]) => (
            <div key={label} className="flex items-start gap-2">
              <span className={`mt-1.5 size-2 shrink-0 rounded-full ${dot}`} />
              <span className="text-[13.5px] text-ck-trInk">
                <b className="font-bold">{label}</b> ·{" "}
                {list.map((m) => `${m.quantity || 0} × ${m.name}`).join(", ")}
              </span>
            </div>
          ))}
      </div>
    </section>
  );
}

function OrderDetails({ model, open, onToggle }) {
  const { items, total } = model;
  const count = items.length;
  return (
    <section className="overflow-hidden rounded-3xl bg-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 p-5 text-left"
      >
        <span className="flex items-center gap-2">
          <span className="text-[15px] font-bold text-ck-trInk">Order details</span>
          <Chip>{count} line{count === 1 ? "" : "s"}</Chip>
        </span>
        <svg
          width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"
          strokeLinecap="round" strokeLinejoin="round"
          className={`shrink-0 text-ck-trBody transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="border-t border-ck-trLine px-5 pb-5 pt-4">
          {count === 0 ? (
            <p className="text-[13px] text-ck-trBody">No line items recorded for this order.</p>
          ) : (
            <div className="flex flex-col divide-y divide-ck-trLine">
              {items.map((m, i) => (
                <div key={m.id || i} className="flex items-start justify-between gap-4 py-2.5">
                  <span className="min-w-0">
                    <span className="block text-[14px] font-bold text-ck-trInk">{m.name}</span>
                    <span className="block text-[12.5px] text-ck-trBody">
                      {m.quantity || 0} × {inr(num(m.pricePerItem))}
                    </span>
                  </span>
                  <span className="shrink-0 text-[14px] font-bold tabular-nums text-ck-trInk">
                    {inr(num(m.price))}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between gap-4 pt-3">
                <span className="text-[14px] font-bold text-ck-trInk">Total</span>
                <span className="text-[15px] font-extrabold tabular-nums text-ck-trInk">{inr(total)}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function SummaryRail({ model }) {
  const { address, due, total, paid, done, bill } = model;
  const outstanding = Math.max(0, total - paid);
  return (
    <aside className="lg:sticky lg:top-28">
      <div className="flex flex-col gap-4 rounded-3xl bg-ck-trRail p-5 text-white shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1)]">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.5px] text-white/55">
            Delivery details
          </div>
          <p className="mt-2 flex items-start gap-2 text-[13px] leading-[19px] text-white/90">
            <span aria-hidden className="mt-1 size-1.5 shrink-0 rounded-full bg-ck-planOrange" />
            {address || "Address on file"}
          </p>
          <p className="mt-2 text-[13px] font-bold text-ck-planOrange">
            {done ? "Delivered" : "Scheduled for"} {dayTimeOf(due) || "—"}
          </p>
        </div>

        <div className="h-px w-full bg-ck-trRailLn" />

        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.5px] text-white/55">
            Bill summary
          </div>
          <dl className="mt-2 flex flex-col gap-1.5 text-[13px]">
            {bill.detailed ? (
              <>
                <Row k="Food total" v={inr(bill.food)} />
                {bill.service > 0 && <Row k="Services & add-ons" v={inr(bill.service)} />}
                {bill.discount > 0 && <Row k="Discount" v={`−${inr(bill.discount)}`} />}
                <Row k="GST" v={inr(bill.gst)} />
                <Row k="Delivery & platform" v={bill.fees > 0 ? inr(bill.fees) : "Free"} />
              </>
            ) : (
              <Row k="Order total" v={inr(total)} />
            )}
          </dl>
        </div>

        <div className="h-px w-full bg-ck-trRailLn" />

        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.5px] text-white/55">
              {paid > 0 ? "Total paid" : "Total payable"}
            </div>
            <div className="text-[12px] text-white/55">
              {paid > 0 ? (outstanding > 0 ? `${inr(outstanding)} still due` : "Paid in full") : "Payment pending"}
            </div>
          </div>
          <div className="text-[26px] font-extrabold leading-8 tabular-nums text-ck-planOrange">
            {inr(paid > 0 ? paid : total)}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {done && (
            <Link
              to="/caterbox"
              className="grid h-11 w-full place-items-center rounded-full bg-ck-planOrange text-[14px] font-bold text-white transition hover:brightness-105"
            >
              Reorder
            </Link>
          )}
          <Link
            to="/contact"
            className="grid h-11 w-full place-items-center rounded-full bg-white text-[14px] font-bold text-ck-trInk transition hover:brightness-95"
          >
            Need help with this order?
          </Link>
        </div>
      </div>
    </aside>
  );
}

const Row = ({ k, v }) => (
  <div className="flex items-center justify-between gap-3">
    <dt className="text-white/70">{k}</dt>
    <dd className="font-semibold tabular-nums text-white">{v}</dd>
  </div>
);

const SectionHead = ({ children }) => (
  <span className="flex items-center gap-2 text-[11px] font-bold uppercase leading-4 tracking-[0.6px] text-ck-trInk">
    <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-ck-planOrange" />
    {children}
  </span>
);

const Chip = ({ children }) => (
  <span className="rounded-full bg-ck-trWell px-2.5 py-1 text-[12px] font-semibold text-ck-trBody">
    {children}
  </span>
);
