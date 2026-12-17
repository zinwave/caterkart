import React, { useCallback, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Seo from "../../../components/Seo";
import Wrapper from "../../components/wrapper";
import CaterBoxHeader from "../../components/caterboxHeader";
import { IconCart, IconClose, IconMapPin, IconUtensils } from "../../../components/icons/Icons";
import { sendOTP, isBypassed } from "../../services/otp";
import { fetchOrdersByPhone } from "../../services/order";
import { ButtonSpinner, RowListSkeleton } from "../../components/skeleton";
import {
  KIND_LABEL, dayOf, dayTimeOf, dueAtOf, etaOf, guestsOf, headlineOf, inr,
  isCancelled, isPast, kindOf, monthLabelOf, monthShortOf, orderRefOf, packagingOf, progressOf,
  statusChipOf, statusOf, timeOf, timelineOf, totalOf, vendorsOf,
} from "./trackModel";
import {
  BOX, Card, DarkCard, Eyebrow, KIND_ICON, KindChip, KindTile, ProgressBar, SHORT, StatusChip,
} from "./trackUi";

// =====================================================
// Track your order — Figma 505:18394 (the phone gate, with its invalid-number
// state), 505:18493 (My Orders, Ongoing) and 505:18766 (My Orders, Past).
//
// Two screens in one route: the gate, then "My Orders" with an Ongoing / Past
// split. Each row links to /caterbox/track/:id, which renders the per-order
// timeline (OrderTrack.jsx).
//
// Drawn mobile-first — the frames are 430px wide and every block is a stacked
// card, so the phone layout is the base and the wider breakpoints only widen
// the content box and lift the two dark cards into a right-hand rail.
//
// The number is verified the same way it always was — OTP, or straight through
// while OTP_BYPASS is on — and then held in sessionStorage so the detail page
// can re-fetch without asking again. sessionStorage, not local: a shared
// machine should not keep someone's order history after the tab closes.
// =====================================================

const PHONE_KEY = "ck_track_phone";

export default function TrackOrder() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState("");
  const [orders, setOrders] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("ongoing");
  const [kindFilter, setKindFilter] = useState("all");

  const load = useCallback(async (p) => {
    const list = await fetchOrdersByPhone(`+91${p}`);
    setOrders(Array.isArray(list) ? list : []);
    try { sessionStorage.setItem(PHONE_KEY, `+91${p}`); } catch { /* private mode */ }
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (phone.length !== 10 || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await sendOTP(phone);
      // While verification is off the server answers with the token straight
      // away; there is no code to ask for, so skip the step entirely.
      if (!isBypassed(res)) {
        setError("Enter the code we just sent you.");
        setBusy(false);
        return;
      }
      await load(phone);
    } catch {
      setError("Couldn't look up that number. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const { ongoing, past } = useMemo(() => {
    const all = orders || [];
    return { ongoing: all.filter((o) => !isPast(o)), past: all.filter(isPast) };
  }, [orders]);

  const shown = useMemo(() => {
    const list = tab === "ongoing" ? ongoing : past;
    return kindFilter === "all" || tab === "ongoing"
      ? list
      : list.filter((o) => kindOf(o) === kindFilter);
  }, [tab, ongoing, past, kindFilter]);

  return (
    <>
      <Seo
        title="Track Your Order"
        description="Track your CaterKart catering orders — view order status, menu and payment details."
        path="/caterbox/track"
        noindex
      />

      <Wrapper headerLeftType="home" headertext="Track your order" footer={false} bleed>
        <CaterBoxHeader
          backTo="/"
          backLabel="Home"
          trail={orders ? "My Orders" : "Track order"}
          note="Live order status"
          maxWidth={1152}
        />

        <div className="font-sans min-h-screen bg-ck-trBg pb-8 pt-4">
          <div className="mx-auto w-full max-w-[1152px] px-4">
            {/*
              A spinner inside the button is not enough on its own: the lookup
              swaps the whole gate for a list, so the page height changes under
              the press. The skeleton holds that room while it is in flight.
            */}
            {busy && !orders ? (
              <div className={BOX}>
                <RowListSkeleton rows={3} label="Looking up your orders…" />
              </div>
            ) : !orders ? (
              <PhoneGate
                phone={phone}
                setPhone={setPhone}
                busy={busy}
                error={error}
                onSubmit={onSubmit}
              />
            ) : (
              <MyOrders
                phone={phone}
                ongoing={ongoing}
                past={past}
                shown={shown}
                tab={tab}
                setTab={setTab}
                kindFilter={kindFilter}
                setKindFilter={setKindFilter}
                onChangeNumber={() => { setOrders(null); setPhone(""); }}
                onOpen={(o) => navigate(`/caterbox/track/${o._id}`)}
              />
            )}
          </div>
        </div>
      </Wrapper>
    </>
  );
}

/* ------------------------------------------------------------------ *
 * 1 — the gate (505:18394)
 * ------------------------------------------------------------------ */

function PhoneGate({ phone, setPhone, busy, error, onSubmit }) {
  const ready = phone.length === 10 && !busy;
  const invalid = Boolean(error);
  return (
    <form
      onSubmit={onSubmit}
      className={`${BOX} flex flex-col gap-4 rounded-[28px] border border-ck-trLine bg-white p-[21px] drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]`}
    >
      <div className="flex flex-col gap-1.5">
        <Eyebrow className="text-ck-trEyebrow">Order tracking</Eyebrow>
        <h1 className="text-[28px] font-extrabold leading-[34px] tracking-[-0.5px] text-ck-trInk">
          Track your <span className="text-ck-trAccent">order</span>
        </h1>
        <p className="text-[14px] font-medium leading-[21px] text-ck-trBody">
          Enter the phone number used while placing your order to view your ongoing and
          past orders.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="ck-track-phone" className="text-[13px] font-bold leading-[18px] text-ck-trInk">
          Mobile number
        </label>
        <span
          /* No vertical padding: the input is stretched to the pill's full
             48px so a tap anywhere on it lands in the field, rather than on
             6px of dead padding above and below a 34px line. */
          className={`flex min-h-[48px] items-center gap-2 rounded-full bg-white px-3.5 ${
            invalid
              ? "border-2 border-ck-trErr"
              : "border border-ck-trLine focus-within:border-ck-trAccent"
          }`}
        >
          <span className="border-r border-ck-trLine pl-2 pr-[13px] text-[15px] font-bold leading-5 text-ck-trInk">
            +91
          </span>
          <input
            id="ck-track-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
            inputMode="numeric"
            autoFocus
            placeholder="98765 43210"
            aria-invalid={invalid}
            aria-describedby={invalid ? "ck-track-phone-err" : undefined}
            className="min-w-0 flex-1 self-stretch bg-transparent text-[15px] font-bold leading-5 text-ck-trInk outline-none placeholder:font-bold placeholder:text-ck-trHint"
          />
          {/* 44px of tap target around a 28px disc — the frame's own
              geometry, and the smallest thing on the screen otherwise. */}
          {phone.length > 0 && (
            <button
              type="button"
              onClick={() => setPhone("")}
              aria-label="Clear mobile number"
              className="-mr-1 grid size-11 shrink-0 place-items-center"
            >
              <span className="grid size-7 place-items-center rounded-full bg-ck-trTile text-ck-trBody">
                <IconClose size={14} />
              </span>
            </button>
          )}
        </span>

        {invalid && (
          <p
            id="ck-track-phone-err"
            role="alert"
            className="pl-1 text-[13px] font-medium leading-[18px] text-ck-trErr"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!ready}
          aria-busy={busy}
          className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-6 py-[15px] text-[15px] font-bold leading-5 transition ${
            ready
              ? "bg-ck-trAccent text-white hover:brightness-110"
              : "border border-ck-trLine bg-ck-trBg text-ck-trBody"
          } disabled:cursor-not-allowed`}
        >
          {busy && <ButtonSpinner size={15} />}
          {busy ? "Looking up…" : "Continue →"}
        </button>

        <p className="text-center text-[13px] font-medium leading-[18px] text-ck-trBody">
          We&rsquo;ll show all CaterKart orders linked to this number.
        </p>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ *
 * 2 — My Orders (505:18493 ongoing, 505:18766 past)
 * ------------------------------------------------------------------ */

const KINDS = [
  ["all", "All"],
  ["mealbox", "Meal Boxes"],
  ["group", "Group Ordering"],
  ["instamart", "Instamart"],
];

function MyOrders({
  phone, ongoing, past, shown, tab, setTab, kindFilter, setKindFilter, onChangeNumber, onOpen,
}) {
  const next = ongoing[0];
  // The frame prints the delivery address under the headline. It comes off the
  // orders themselves, so it only appears once there is an order to read it
  // from — there is no profile to fall back on.
  const where = useMemo(() => {
    const o = next || past[0];
    if (!o) return "";
    const c = (o.order || o).customerData || {};
    return [c.name, c.area || c.address].filter(Boolean).join(" · ");
  }, [next, past]);

  /** Past orders, newest first, grouped under the month they were placed in. */
  const months = useMemo(() => {
    if (tab !== "past") return [];
    const by = new Map();
    shown.forEach((o) => {
      const k = monthLabelOf(o.createdAt || dueAtOf(o)) || "EARLIER";
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(o);
    });
    return [...by.entries()];
  }, [tab, shown]);

  return (
    <div className={`${BOX} ck-enter flex flex-col gap-4`}>
      {/* ── headline ─────────────────────────────────────────────── */}
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Eyebrow className="text-ck-trBody">Orders for +91 {phone}</Eyebrow>
          <button
            type="button"
            onClick={onChangeNumber}
            className="flex min-h-[44px] items-center text-ck-trEyebrow"
          >
            <Eyebrow className="normal-case">Change number</Eyebrow>
          </button>
        </div>
        <h1 className="text-[28px] font-extrabold leading-[34px] tracking-[-0.5px] text-ck-trInk">
          My <span className="text-ck-trAccent">Orders</span>
        </h1>
        <p className="text-[14px] font-medium leading-[21px] text-ck-trBody">
          Your ongoing and previous orders, all in one place.
        </p>
        {where && (
          <span className="flex w-fit items-center gap-1.5 rounded-full border border-ck-trLine bg-ck-trWell px-[15px] py-[9px] text-ck-trInk">
            <IconMapPin size={16} />
            <span className="text-[13px] font-bold leading-[18px]">{where}</span>
          </span>
        )}
      </header>

      {/* ── tabs ─────────────────────────────────────────────────── */}
      <div
        role="tablist"
        aria-label="Order status"
        className="flex rounded-full border border-ck-trLine bg-ck-trWell p-[5px]"
      >
        {[["ongoing", `Ongoing Orders (${ongoing.length})`], ["past", `Past Orders (${past.length})`]].map(
          ([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={`flex min-h-[44px] flex-1 items-center justify-center rounded-full text-[13px] leading-[18px] transition ${
                tab === k
                  ? "bg-white font-bold text-ck-trInk drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]"
                  : "font-medium text-ck-trBody"
              }`}
            >
              {label}
            </button>
          ),
        )}
      </div>

      {tab === "ongoing" ? (
        <>
          {ongoing.length > 1 && (
            <div className="flex justify-end">
              <span className="flex min-h-[44px] items-center px-2 text-[13px] font-medium leading-[18px] text-ck-trBody">
                Sorted by: Arriving soonest
              </span>
            </div>
          )}

          {next && <ArrivingNext order={next} onOpen={() => onOpen(next)} />}

          {ongoing.length === 0 ? (
            <Empty
              title="Nothing in flight right now"
              body="Orders you place will show here while they're being prepared and delivered."
            />
          ) : (
            ongoing.map((o) => (
              <OngoingCard key={o._id} order={o} onOpen={() => onOpen(o)} />
            ))
          )}

          {ongoing.length > 0 && <TodaysDeliveries orders={ongoing} where={where} />}
        </>
      ) : (
        <>
          {/* The kind filter only earns its place here, where a history can
              run long enough to need narrowing. It scrolls rather than wraps:
              four 44px chips do not fit a 360px phone on one line. */}
          {past.length > 0 && (
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {KINDS.map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={kindFilter === k}
                  onClick={() => setKindFilter(k)}
                  className={`flex min-h-[44px] shrink-0 items-center justify-center rounded-full px-4 text-[13px] leading-[18px] transition ${
                    kindFilter === k
                      ? "bg-ck-trAccent font-bold text-white"
                      : "border border-ck-trLine bg-white font-medium text-ck-trInk"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {shown.length === 0 ? (
            <Empty
              title="No past orders yet"
              body="Delivered and cancelled orders will be listed here."
            />
          ) : (
            months.map(([month, list]) => (
              <React.Fragment key={month}>
                <div className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-ck-trLive" />
                  <Eyebrow className="text-ck-trInk">{month}</Eyebrow>
                </div>
                <div className="flex flex-col gap-4">
                  {list.map((o) => (
                    <PastCard key={o._id} order={o} onOpen={() => onOpen(o)} />
                  ))}
                </div>
              </React.Fragment>
            ))
          )}

          {past.length > 0 && <HistoryCard ongoing={ongoing} past={past} />}
        </>
      )}
    </div>
  );
}

const Empty = ({ title, body }) => (
  <Card className="text-center">
    <div className="text-[16px] font-bold text-ck-trInk">{title}</div>
    <p className="mx-auto mt-1 max-w-xs text-[13px] font-medium leading-[18px] text-ck-trBody">
      {body}
    </p>
  </Card>
);

/* ── the dark "ARRIVING NEXT" card ──────────────────────────────── */

function ArrivingNext({ order, onOpen }) {
  const steps = timelineOf(order);
  const eta = etaOf(order);
  return (
    <DarkCard className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <Eyebrow className="text-ck-trRailMu">Arriving next</Eyebrow>
        <h2 className="text-[18px] font-bold leading-6 tracking-[-0.1px] text-white">
          {vendorsOf(order).join(", ") || KIND_LABEL[kindOf(order)]}
        </h2>
      </div>

      <p className="flex flex-wrap items-baseline gap-2.5">
        <span className="text-[44px] font-extrabold leading-[48px] tracking-[-1px] text-ck-trLive">
          {timeOf(dueAtOf(order)) || "—"}
        </span>
        {eta && (
          <span className="text-[14px] font-medium leading-[21px] text-ck-trRailMu">{eta}</span>
        )}
      </p>

      {/* Two columns on the frame; one on anything narrower than ~360px, where
          "Out for delivery" beside a dot does not fit half the width. */}
      <ul className="grid grid-cols-1 gap-x-4 gap-y-2 min-[360px]:grid-cols-2">
        {steps.map((s) => (
          <li key={s.key} className="flex h-[18px] items-center gap-2">
            <span
              className={`size-2.5 shrink-0 rounded-full ${
                s.state === "done"
                  ? "bg-ck-trDone"
                  : s.state === "live"
                    ? "bg-ck-trLive"
                    : "bg-ck-trRailLn"
              }`}
            />
            <span
              className={`truncate text-[13px] leading-[18px] ${
                s.state === "done"
                  ? "font-medium text-white"
                  : s.state === "live"
                    ? "font-semibold text-ck-trLive"
                    : "font-medium text-ck-trRailMu"
              }`}
            >
              {SHORT[s.key] || s.title}
              {s.state === "done" && " ✓"}
            </span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-ck-trAccent px-5 text-[15px] font-bold leading-5 text-white transition hover:brightness-110"
      >
        Track Order →
      </button>
    </DarkCard>
  );
}

/* ── an ongoing order card ──────────────────────────────────────── */

function OngoingCard({ order, onOpen }) {
  const kind = kindOf(order);
  const chip = statusChipOf(order);
  const head = headlineOf(order);
  const items = (order.order || order).menu_sections || [];
  const units = items.reduce((n, m) => n + (Number(m?.quantity) || 0), 0);
  const eta = etaOf(order);
  const due = timeOf(dueAtOf(order));

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <KindChip kind={kind} />
        <StatusChip tone={chip.tone}>{chip.label}</StatusChip>
      </div>

      <p className="text-[13px] font-medium leading-[18px] text-ck-trBody">
        Order {orderRefOf(order)}
      </p>

      <div className="flex items-center gap-3">
        {/* Instamart leads with its products, the way the frame does. The
            tiles are deliberately plain: the shelf has no per-product art
            on our side, and three empty picture frames would be worse than
            three marked ones. */}
        {kind === "instamart" && items.length > 0 && (
          <span className="flex shrink-0 -space-x-2">
            {items.slice(0, 3).map((m, i) => (
              <span
                key={m.id || m.name || i}
                className="grid size-11 place-items-center rounded-2xl border border-ck-trLine bg-ck-trTile text-ck-trBody"
              >
                <IconCart size={16} />
              </span>
            ))}
          </span>
        )}
        <span className="flex min-w-0 flex-col gap-0.5">
          <h3 className="text-[16px] font-bold leading-[22px] text-ck-trInk">
            {vendorsOf(order).join(", ") || packagingOf(order)}
          </h3>
          <p className="text-[13px] font-medium leading-[18px] text-ck-trBody">
            Placed {dayTimeOf(order.createdAt) || "—"}
            {kind === "instamart"
              ? ` · ${items.length} product${items.length === 1 ? "" : "s"}`
              : guestsOf(order)
                ? ` · ${guestsOf(order)} guests`
                : ""}
            {/* Meal boxes come in boxes; a group order and an Instamart run
                come in items. Counting all three as "items" made 50 meal
                boxes read as 50 loose dishes. */}
            {units
              ? kind === "mealbox"
                ? ` · ${units} box${units === 1 ? "" : "es"}`
                : ` · ${units} item${units === 1 ? "" : "s"}`
              : ""}
          </p>
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <ProgressBar order={order} />
        <div className="flex items-center gap-1.5">
          <span className="size-2 shrink-0 rounded-full bg-ck-trLive" />
          <Eyebrow className="normal-case text-ck-trEyebrow">{head.label}</Eyebrow>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ck-trLine pt-3">
        <div className="flex min-w-0 items-baseline gap-3">
          <span className="flex min-w-0 flex-col">
            <Eyebrow className="text-ck-trBody">Arriving by</Eyebrow>
            <span className="truncate text-[16px] font-bold leading-[22px] text-ck-trInk">
              {due || "—"}{eta ? ` (${eta})` : ""}
            </span>
          </span>
        </div>
        <span className="text-[20px] font-bold leading-[26px] tracking-[-0.2px] tabular-nums text-ck-trInk">
          {inr(totalOf(order))}
        </span>
        <button
          type="button"
          onClick={onOpen}
          className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-ck-trAccent px-5 text-[13px] font-bold leading-[18px] text-white transition hover:brightness-110"
        >
          Track Order →
        </button>
      </div>
    </Card>
  );
}

/* ── a past order card ──────────────────────────────────────────── */

function PastCard({ order, onOpen }) {
  const kind = kindOf(order);
  const chip = statusChipOf(order);
  const cancelled = isCancelled(order);
  const items = (order.order || order).menu_sections || [];

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <KindChip kind={kind} />
        <StatusChip tone={chip.tone}>{chip.label}</StatusChip>
      </div>

      <p className="text-[13px] font-medium leading-[18px] text-ck-trBody">
        Order {orderRefOf(order)}
      </p>

      <div className="flex flex-col gap-0.5">
        <h3 className="text-[16px] font-bold leading-[22px] text-ck-trInk">
          {vendorsOf(order).join(", ") || KIND_LABEL[kind]}
        </h3>
        <p className="text-[13px] font-medium leading-[18px] text-ck-trBody">
          {dayOf(order.createdAt || dueAtOf(order)) || "—"}
          {guestsOf(order) ? ` · ${guestsOf(order)} guests` : ""}
        </p>
        <p className="text-[13px] font-medium leading-[18px] text-ck-trBody">
          {cancelled
            ? "Cancelled"
            : [
                items.length ? `${items.length} item${items.length === 1 ? "" : "s"}` : "",
                kind === "mealbox" ? `${packagingOf(order)}` : "Delivered together",
              ]
                .filter(Boolean)
                .join(" · ")}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ck-trLine pt-3">
        <span className="text-[20px] font-bold leading-[26px] tracking-[-0.2px] tabular-nums text-ck-trInk">
          {inr(totalOf(order))}
        </span>
        <span className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpen}
            className="flex min-h-[44px] items-center justify-center rounded-full border border-ck-trLine bg-white px-4 text-ck-trInk"
          >
            <Eyebrow className="normal-case">View Details</Eyebrow>
          </button>
          {!cancelled && (
            <Link
              to="/caterbox"
              className="flex min-h-[44px] items-center justify-center rounded-full px-3 text-ck-trEyebrow"
            >
              <Eyebrow className="normal-case">Reorder</Eyebrow>
            </Link>
          )}
        </span>
      </div>
    </Card>
  );
}

/* ── the dark "TODAY'S DELIVERIES" card ─────────────────────────── */

function TodaysDeliveries({ orders, where }) {
  return (
    <DarkCard className="flex flex-col gap-4">
      <div className="flex flex-col gap-2.5">
        <Eyebrow className="text-ck-trRailMu">Today&rsquo;s deliveries</Eyebrow>
        {orders.slice(0, 4).map((o) => {
          const Glyph = KIND_ICON[kindOf(o)] || IconUtensils;
          return (
            <div key={o._id} className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-1.5 text-white">
                <Glyph size={14} />
                <span className="truncate text-[13px] font-medium leading-[18px]">
                  {KIND_LABEL[kindOf(o)]}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2.5">
                <span className="text-[13px] font-medium leading-[18px] text-ck-trRailMu">
                  {timeOf(dueAtOf(o)) || "—"}
                </span>
                <span className="flex items-center gap-1">
                  <span className="size-2 rounded-full bg-ck-trLive" />
                  <span className="text-[13px] font-semibold leading-[18px] text-ck-trLive">
                    {statusChipOf(o).label}
                  </span>
                </span>
              </span>
            </div>
          );
        })}
      </div>

      {where && (
        <div className="flex items-start gap-2.5 border-t border-ck-trRailLn pt-[17px]">
          <span className="mt-0.5 shrink-0 text-ck-trRailMu">
            <IconMapPin size={16} />
          </span>
          <span className="flex min-w-0 flex-col">
            <Eyebrow className="text-ck-trRailMu">Delivering to</Eyebrow>
            <span className="text-[14px] font-medium leading-[21px] text-white">{where}</span>
          </span>
        </div>
      )}

      <Link
        to="/contact"
        className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-white px-5 text-[13px] font-bold leading-[18px] text-ck-trInk transition hover:brightness-95"
      >
        Need help with an order?
      </Link>
    </DarkCard>
  );
}

/* ── the dark "YOUR CATERKART HISTORY" card ─────────────────────── */

function HistoryCard({ ongoing, past }) {
  const delivered = past.filter((o) => statusOf(o) === "delivered");
  const cancelled = past.filter(isCancelled);
  const spent = delivered.reduce((n, o) => n + totalOf(o), 0);
  const last = delivered[0];
  const since = monthShortOf(past[past.length - 1]?.createdAt);

  return (
    <DarkCard className="flex flex-col gap-4">
      <Eyebrow className="text-ck-trRailMu">Your CaterKart history</Eyebrow>

      <div className="flex items-start justify-center gap-2">
        <Stat n={past.length + ongoing.length} k="Orders placed" />
        <Stat n={delivered.length} k="Delivered" />
        <Stat n={cancelled.length} k="Cancelled" />
      </div>

      <div className="flex flex-col gap-0.5 border-t border-ck-trRailLn pt-[17px]">
        {/*
          "Estimated", not "spent": CaterKart quotes the figure and the partner
          kitchen bills it, so what this adds up is what was quoted across
          delivered orders, not money that passed through here.
        */}
        <Eyebrow className="text-ck-trRailMu">Estimated across delivered</Eyebrow>
        <span className="text-[44px] font-extrabold leading-[48px] tracking-[-1px] tabular-nums text-ck-trLive">
          {inr(spent)}
        </span>
        {since && (
          <span className="text-[13px] font-medium leading-[18px] text-ck-trRailMu">
            Since {since}
          </span>
        )}
      </div>

      {last && (
        <div className="flex flex-col gap-3 border-t border-ck-trRailLn pt-[17px]">
          <Eyebrow className="text-ck-trRailMu">Order again</Eyebrow>
          <div className="flex items-center gap-3">
            <KindTile kind={kindOf(last)} />
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-[16px] font-bold leading-[22px] text-white">
                {KIND_LABEL[kindOf(last)]} · {vendorsOf(last).join(", ") || packagingOf(last)}
              </span>
              <span className="text-[13px] font-medium leading-[18px] text-ck-trRailMu">
                {guestsOf(last) ? `${guestsOf(last)} guests · ` : ""}{inr(totalOf(last))}
              </span>
            </span>
          </div>
          <Link
            to="/caterbox"
            className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-ck-trAccent px-5 text-[15px] font-bold leading-5 text-white transition hover:brightness-110"
          >
            Reorder →
          </Link>
        </div>
      )}

      <div className="border-t border-ck-trRailLn pt-[17px]">
        <Link
          to="/contact"
          className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-white px-5 text-[13px] font-bold leading-[18px] text-ck-trInk transition hover:brightness-95"
        >
          Need help with a past order?
        </Link>
      </div>
    </DarkCard>
  );
}

const Stat = ({ n, k }) => (
  <span className="flex min-w-0 flex-1 flex-col">
    <span className="text-[24px] font-extrabold leading-8 tracking-[-0.3px] tabular-nums text-white">
      {n}
    </span>
    <span className="truncate text-[13px] font-medium leading-[18px] text-ck-trRailMu">{k}</span>
  </span>
);
