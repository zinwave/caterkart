import React, { useCallback, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Seo from "../../../components/Seo";
import Wrapper from "../../components/wrapper";
import CaterBoxHeader from "../../components/caterboxHeader";
import { sendOTP, isBypassed } from "../../services/otp";
import { fetchOrdersByPhone } from "../../services/order";
import { ButtonSpinner, RowListSkeleton } from "../../components/skeleton";
import {
  KIND_LABEL, dayOf, dayTimeOf, dueAtOf, guestsOf, headlineOf, inr, isCancelled, isPast,
  kindOf, orderRefOf, packagingOf, progressOf, statusOf, timeOf, totalOf, vendorsOf,
} from "./trackModel";
import "./styles.scss";

// =====================================================
// Track your order — Figma 272:26373 (the phone gate), 279:27002 (ongoing)
// and 279:26742 (past).
//
// Two screens in one route: the gate, then "My Orders" with an Ongoing /
// Past split and a summary rail. Each row links to /caterbox/track/:id,
// which renders the per-order timeline (OrderTrack.jsx).
//
// The number is verified the same way it always was — OTP, or straight
// through while OTP_BYPASS is on — and then held in sessionStorage so the
// detail page can re-fetch without asking again. sessionStorage, not local:
// a shared machine should not keep someone's order history after the tab
// closes.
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
    return kindFilter === "all" ? list : list.filter((o) => kindOf(o) === kindFilter);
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

        <div className="font-sans min-h-[520px] bg-ck-cream pb-12 pt-4 sm:pt-6 md:pt-8">
          <div className="mx-auto w-full max-w-[1152px] px-4 sm:px-5 md:px-6">
            {/*
              A spinner inside the button is not enough on its own: the lookup
              swaps the whole gate for a list, so the page height changes under
              the press. The skeleton holds that room while it is in flight.
            */}
            {busy && !orders ? (
              <div className="mx-auto w-full max-w-[440px]">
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

/** Figma 272:26373 — the only thing on screen until a number is verified. */
function PhoneGate({ phone, setPhone, busy, error, onSubmit }) {
  const ready = phone.length === 10 && !busy;
  return (
    <form
      onSubmit={onSubmit}
      className="mx-auto flex w-full max-w-[440px] flex-col gap-5 rounded-[24px] border border-[rgba(230,221,212,0.7)] bg-white p-6 drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]"
    >
      <div className="flex flex-col gap-1">
        <span className="text-[11px] font-semibold uppercase leading-[15px] tracking-[0.55px] text-ck-trAccent">
          Order tracking
        </span>
        <h1 className="text-[28px] font-extrabold leading-[34px] tracking-[-0.5px] text-ck-trInk sm:text-[30px] sm:leading-[38px] sm:tracking-[-0.6px] md:text-[36px] md:leading-[42px]">
          Track your <span className="text-ck-trAccent">order</span>
        </h1>
        <p className="text-[14px] leading-5 text-ck-trBody">
          Enter the phone number used while placing your order to view your ongoing and past
          orders.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-bold leading-4 tracking-[0.4px] text-ck-trInk">
            Mobile number
          </span>
          <span className="flex items-center rounded-2xl border border-ck-trLine bg-ck-trWell p-px focus-within:border-ck-trAccent">
            <span className="border-r border-ck-trLine py-3 pl-4 pr-[17px] text-[14px] font-bold leading-[19px] text-ck-trInk">
              +91
            </span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              inputMode="numeric"
              autoFocus
              placeholder="98765 43210"
              aria-label="Mobile number"
              className="min-w-0 flex-1 bg-transparent px-3 py-3 text-[14px] font-bold text-ck-trInk outline-none placeholder:font-bold placeholder:text-ck-trHint"
            />
          </span>
        </label>

        {error && (
          <p role="alert" className="text-[13px] font-semibold text-swiggy-red">{error}</p>
        )}

        <button
          type="submit"
          disabled={!ready}
          aria-busy={busy}
          className={`flex w-full items-center justify-center gap-2 rounded-full border px-5 py-3 text-[14px] font-bold leading-5 transition ${
            ready
              ? "border-ck-trAccent bg-ck-trAccent text-white hover:brightness-110"
              : "border-ck-trLine bg-ck-trWell text-ck-trBody"
          } disabled:cursor-not-allowed`}
        >
          {busy && <ButtonSpinner size={15} />}
          {busy ? "Looking up…" : "Continue →"}
        </button>

        <p className="text-center text-[13px] leading-[18px] text-ck-trBody">
          We&rsquo;ll show all CaterKart orders linked to this number.
        </p>
      </div>
    </form>
  );
}

/** Figma 279:27002 / 279:26742 — the list, its two tabs, and the rail. */
function MyOrders({
  phone, ongoing, past, shown, tab, setTab, kindFilter, setKindFilter, onChangeNumber, onOpen,
}) {
  const kinds = [["all", "All"], ["mealbox", "Meal Boxes"], ["group", "Group Ordering"], ["instamart", "Instamart"]];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.55px] text-ck-trBody">
            Orders for +91 {phone}
            <button
              type="button"
              onClick={onChangeNumber}
              className="text-[12px] font-bold normal-case tracking-normal text-ck-trAccent underline underline-offset-2"
            >
              Change number
            </button>
          </div>
          <h1 className="text-[28px] font-extrabold leading-[34px] tracking-[-0.5px] text-ck-trInk sm:text-[30px] sm:leading-[38px] sm:tracking-[-0.6px] md:text-[36px] md:leading-[44px]">
            My <span className="text-ck-trAccent">Orders</span>
          </h1>
          <p className="text-[13.5px] text-ck-trBody">Your ongoing and previous orders, all in one place.</p>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* Tabs */}
          <div className="inline-flex w-fit rounded-full bg-ck-trWell p-1">
            {[["ongoing", `Ongoing Orders (${ongoing.length})`], ["past", `Past Orders (${past.length})`]].map(
              ([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTab(k)}
                  aria-pressed={tab === k}
                  className={`rounded-full px-4 py-2 text-[13px] font-bold transition ${
                    tab === k ? "bg-white text-ck-trInk drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]" : "text-ck-trBody"
                  }`}
                >
                  {label}
                </button>
              ),
            )}
          </div>

          {/* The kind filter only earns its place on the past tab, where a
              history can run long enough to need narrowing. */}
          {tab === "past" && past.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {kinds.map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKindFilter(k)}
                  aria-pressed={kindFilter === k}
                  className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-bold transition ${
                    kindFilter === k
                      ? "bg-ck-trAccent text-white"
                      : "bg-white text-ck-trBody drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {shown.length === 0 ? (
            <div className="rounded-3xl bg-white p-10 text-center">
              <div className="text-[15px] font-bold text-ck-trInk">
                {tab === "ongoing" ? "Nothing in flight right now" : "No past orders yet"}
              </div>
              <p className="mx-auto mt-1 max-w-sm text-[13px] text-ck-trBody">
                {tab === "ongoing"
                  ? "Orders you place will show here while they're being prepared and delivered."
                  : "Delivered and cancelled orders will be listed here."}
              </p>
            </div>
          ) : (
            shown.map((o) => <OrderRow key={o._id} order={o} onOpen={() => onOpen(o)} />)
          )}
        </div>

        <HistoryRail tab={tab} ongoing={ongoing} past={past} onOpen={onOpen} />
      </div>
    </>
  );
}

function OrderRow({ order, onOpen }) {
  const kind = kindOf(order);
  const head = headlineOf(order);
  const prog = progressOf(order);
  const done = statusOf(order) === "delivered";
  const cancelled = isCancelled(order);
  const items = (order.order || order).menu_sections || [];

  return (
    <article className="overflow-hidden rounded-3xl bg-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <span className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${
              kind === "instamart" ? "bg-ck-trMartBg text-ck-trMart" : "bg-ck-chipFoodBg text-ck-trAccent"
            }`}
          >
            {KIND_LABEL[kind]}
          </span>
          <span className="text-[12.5px] font-semibold text-ck-trBody">Order {orderRefOf(order)}</span>
        </span>
        <span
          className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${
            done
              ? "bg-ck-trDoneBg text-ck-trDone"
              : cancelled
                ? "bg-ck-trWell text-ck-trBody"
                : "bg-ck-chipFoodBg text-ck-trLive"
          }`}
        >
          {head.label}{done && " ✓"}
        </span>
      </div>

      <div className="px-5 pb-4 pt-2">
        <h3 className="text-[16px] font-bold text-ck-trInk">
          {vendorsOf(order).join(", ") || packagingOf(order)}
        </h3>
        <p className="mt-0.5 text-[12.5px] text-ck-trBody">
          {dayOf(order.createdAt) || "—"} · {guestsOf(order)} guests · {items.length} item
          {items.length === 1 ? "" : "s"}
        </p>

        {!cancelled && (
          <div className="mt-3 flex gap-1.5">
            {Array.from({ length: prog.total }, (_, i) => (
              <span
                key={i}
                className={`h-1.5 flex-1 rounded-full ${
                  done || i < prog.done ? "bg-ck-trDone" : i === prog.done ? "bg-ck-trLive" : "bg-ck-trIdle/60"
                }`}
              />
            ))}
          </div>
        )}
        {!done && !cancelled && (
          <p className="mt-2 text-[12.5px] font-bold text-ck-trLive">
            Step {Math.min(prog.done + 1, prog.total)} of {prog.total} &middot; {head.body}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ck-trLine px-5 py-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.5px] text-ck-trBody">
            {done ? "Delivered" : "Arriving by"}
          </div>
          <div className="text-[14px] font-bold text-ck-trInk">{dayTimeOf(dueAtOf(order)) || "—"}</div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[17px] font-extrabold tabular-nums text-ck-trInk">{inr(totalOf(order))}</span>
          <button
            type="button"
            onClick={onOpen}
            className="rounded-full bg-ck-planOrange px-4 py-2 text-[13px] font-bold text-white transition hover:brightness-105"
          >
            {done || cancelled ? "View details" : "Track Order →"}
          </button>
        </div>
      </div>
    </article>
  );
}

function HistoryRail({ tab, ongoing, past, onOpen }) {
  const next = ongoing[0];
  const delivered = past.filter((o) => statusOf(o) === "delivered");
  const cancelled = past.filter(isCancelled);
  const spent = delivered.reduce((n, o) => n + totalOf(o), 0);
  const lastDelivered = delivered[0];

  // Ongoing shows what lands next; past shows what it all added up to.
  if (tab === "ongoing") {
    if (!next) return null;
    const head = headlineOf(next);
    return (
      <aside className="min-w-0 lg:sticky lg:top-28">
        <div className="flex flex-col gap-4 rounded-3xl bg-ck-trRail p-5 text-white shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1)]">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.5px] text-white/55">Arriving next</div>
            <div className="mt-1 text-[15px] font-bold">{vendorsOf(next).join(", ") || KIND_LABEL[kindOf(next)]}</div>
            <div className="mt-1 text-[26px] font-extrabold leading-8 text-ck-planOrange">
              {timeOf(dueAtOf(next)) || "—"}
            </div>
            <div className="text-[12px] text-white/60">{head.label}</div>
          </div>

          <div className="h-px w-full bg-ck-trRailLn" />

          <div className="flex flex-col gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.5px] text-white/55">Today&rsquo;s deliveries</div>
            {ongoing.slice(0, 4).map((o) => (
              <button
                key={o._id}
                type="button"
                onClick={() => onOpen(o)}
                className="flex items-center justify-between gap-3 rounded-lg px-1 py-1 text-left transition hover:bg-white/10"
              >
                <span className="truncate text-[13px] text-white/90">{KIND_LABEL[kindOf(o)]}</span>
                <span className="shrink-0 text-[12px] font-semibold text-ck-planOrange">
                  {timeOf(dueAtOf(o)) || "—"}
                </span>
              </button>
            ))}
          </div>

          <Link
            to="/contact"
            className="grid h-11 w-full place-items-center rounded-full bg-white text-[13.5px] font-bold text-ck-trInk transition hover:brightness-95"
          >
            Need help with an order?
          </Link>
        </div>
      </aside>
    );
  }

  return (
    <aside className="min-w-0 lg:sticky lg:top-28">
      <div className="flex flex-col gap-4 rounded-3xl bg-ck-trRail p-5 text-white shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1)]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.5px] text-white/55">
          Your CaterKart history
        </div>
        <dl className="flex flex-col gap-1.5 text-[13px]">
          <RailRow k="Orders placed" v={past.length + ongoing.length} />
          <RailRow k="Delivered" v={delivered.length} />
          <RailRow k="Cancelled" v={cancelled.length} />
        </dl>

        <div className="h-px w-full bg-ck-trRailLn" />

        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.5px] text-white/55">Total spent</div>
          <div className="text-[26px] font-extrabold leading-8 text-ck-planOrange">{inr(spent)}</div>
          <div className="text-[12px] text-white/55">Across delivered orders</div>
        </div>

        {lastDelivered && (
          <>
            <div className="h-px w-full bg-ck-trRailLn" />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.5px] text-white/55">Order again</div>
              <div className="mt-1 text-[13.5px] font-bold">
                {vendorsOf(lastDelivered).join(", ") || KIND_LABEL[kindOf(lastDelivered)]}
              </div>
              <div className="text-[12px] text-white/55">
                {guestsOf(lastDelivered)} guests · {inr(totalOf(lastDelivered))}
              </div>
              <Link
                to="/caterbox"
                className="mt-3 grid h-11 w-full place-items-center rounded-full bg-ck-planOrange text-[14px] font-bold text-white transition hover:brightness-105"
              >
                Reorder →
              </Link>
            </div>
          </>
        )}

        <Link
          to="/contact"
          className="grid h-11 w-full place-items-center rounded-full bg-white text-[13.5px] font-bold text-ck-trInk transition hover:brightness-95"
        >
          Need help with a past order?
        </Link>
      </div>
    </aside>
  );
}

const RailRow = ({ k, v }) => (
  <div className="flex items-center justify-between gap-3">
    <dt className="text-white/70">{k}</dt>
    <dd className="font-bold tabular-nums text-white">{v}</dd>
  </div>
);
