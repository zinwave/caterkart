import { IconBolt, IconCheck, IconStore, IconMapPin, IconWallet, IconTruck } from './icons/Icons';
import Spinner from './Spinner';

export type OrderPreviewLine = { id: string; label: string; sublabel?: string; amount?: number };

/**
 * The last thing standing between a click and a REAL, paid Swiggy order.
 *
 * There is no Swiggy sandbox: `place_food_order` / `checkout` act on the user's
 * live account and spend real money (COD in v1). It is also NOT idempotent, so a
 * double-fire can double-charge. Every code path that can place an order must go
 * through this modal first — do not add a placement button without one.
 */
export default function RealOrderWarning({
  open,
  lines,
  total,
  addressLabel,
  paymentNote = 'Cash on delivery',
  busy = false,
  confirmLabel,
  note,
  testMode = false,
  onToggleTestMode,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  /** one row per real Swiggy order that will be placed */
  lines: OrderPreviewLine[];
  total: number;
  addressLabel?: string;
  paymentNote?: string;
  busy?: boolean;
  confirmLabel?: string;
  /** extra caveat, e.g. "orders are staggered over 30 min — keep this tab open" */
  note?: string;
  /** When on, placement is MOCKED — no real order, nothing charged. */
  testMode?: boolean;
  /** Figma 505:18310 puts a mode switch in the sheet's own header. */
  onToggleTestMode?: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  const n = lines.length;
  const plural = n === 1 ? '' : 's';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-ink-primary/60 backdrop-blur-sm animate-fade-in sm:grid sm:place-items-center sm:px-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="real-order-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-lg animate-fade-in-up flex-col overflow-hidden rounded-t-[28px] bg-white shadow-floating sm:max-h-[90vh] sm:animate-pop sm:rounded-3xl">
        {/* Grabber — the phone sheet's affordance only. */}
        <span aria-hidden className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-ck-ocHair sm:hidden" />
        {/*
          The frame drops the coloured banner this used to have: a dark
          "TEST MODE" chip when rehearsing, and nothing when it is real.
          The real variant keeps its sentence, though — the frame shows no
          warning at all before money moves, and losing the only line that
          says "you will be charged" is a safety regression, not a tidy-up.
        */}
        <div className="shrink-0 border-b border-line-subtle px-5 py-4 sm:px-6 sm:py-5">
          {testMode && (
            <span className="mb-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#2e231d] px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-white">
              <IconBolt size={12} /> Test mode
            </span>
          )}
          <div className="flex items-start justify-between gap-3">
            <h2 id="real-order-title" className="text-[24px] font-bold leading-[30px] tracking-[-0.3px] text-ink-primary sm:text-xl sm:font-black sm:tracking-tight">
              Place {n} {testMode ? 'test ' : ''}order{plural}?
            </h2>
            {onToggleTestMode && (
              <button
                type="button"
                onClick={onToggleTestMode}
                className="shrink-0 rounded-full bg-ck-coField px-4 py-2 text-[13px] font-semibold text-[#8c3b0b] transition hover:brightness-95"
              >
                Switch {testMode ? 'Live' : 'Test'} Mode
              </button>
            )}
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">
            {testMode ? (
              <>
                Runs the full flow but <strong>does not place a real Swiggy order</strong> — nothing
                is cooked and nothing is charged. Order ids are fake (TEST-…).
              </>
            ) : (
              <>
                This places <strong>genuine, paid Swiggy order{plural}</strong>. Food will actually be
                cooked and delivered, and you will be charged.
              </>
            )}
          </p>
        </div>

        {/* Body — scrolls if there are many orders */}
        <div className="p-5 overflow-y-auto">
          <div className="mb-3 text-[12px] font-bold uppercase leading-4 tracking-[0.6px] text-ck-coMuted sm:mb-2 sm:text-[10px] sm:tracking-[0.14em] sm:text-ink-tertiary">
            {n} order{plural} · one Swiggy checkout each
          </div>

          <div className="space-y-2">
            {lines.map((l) => {
              const isMart = l.id === 'instamart';
              return (
                <div
                  key={l.id}
                  className="flex items-center gap-3 rounded-[16px] border border-ck-ocHair px-3 py-2.5 sm:rounded-xl sm:border-line-subtle"
                >
                  <span
                    className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${
                      isMart ? 'bg-purple-50 text-swiggy-mart' : 'bg-orange-50 text-swiggy-orange'
                    }`}
                  >
                    {isMart ? <IconBolt size={17} /> : <IconStore size={17} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink-primary text-sm leading-snug">
                      {l.label}
                    </span>
                    {l.sublabel && (
                      <span className="block text-[11px] text-ink-tertiary mt-0.5">{l.sublabel}</span>
                    )}
                  </span>
                  {l.amount != null && (
                    <span className="font-bold tabular-nums shrink-0 text-sm text-ink-primary">
                      ₹{l.amount}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Total + details */}
          {/*
            "(not charged)" is true only in test mode. The real frame carries
            the same words, which would tell someone their cash-on-delivery
            order costs nothing — so the label still switches.
          */}
          <div className="mt-4 rounded-2xl bg-ck-gcRail p-4 text-white">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-bold text-ck-gcInkLo">
                {testMode ? 'Total (not charged)' : 'Total to pay'}
              </span>
              <span className="text-[30px] font-black leading-9 tabular-nums text-white">₹{total}</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-ck-gcRailLn pt-3 text-[13px]">
              {addressLabel && (
                <div className="min-w-0">
                  <span className="flex items-center gap-1.5 text-[12px] text-ck-gcInkLo">
                    <IconMapPin size={13} /> Delivering to
                  </span>
                  <span className="mt-0.5 block truncate font-semibold text-white">{addressLabel}</span>
                </div>
              )}
              <div className="min-w-0">
                <span className="flex items-center gap-1.5 text-[12px] text-ck-gcInkLo">
                  <IconWallet size={13} /> Payment
                </span>
                <span className="mt-0.5 block truncate font-semibold text-white">{paymentNote}</span>
              </div>
            </div>
          </div>

          {note && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-line-subtle border-l-[3px] border-l-swiggy-orange bg-orange-50/50 px-3 py-2.5 text-[12px] leading-snug text-ink-secondary">
              <IconTruck size={15} className="mt-0.5 shrink-0 text-swiggy-orange" />
              <span>{note}</span>
            </div>
          )}

          <p className="mt-3 text-[11px] text-ink-tertiary leading-snug">
            Orders can't be cancelled from CaterKart — use the Swiggy app.
            {n > 1 && ' Each restaurant is placed as its own order.'}
          </p>
        </div>

        {/* Actions — pinned */}
        <div className="flex shrink-0 gap-3 border-t border-line-subtle p-5 pb-[calc(20px+env(safe-area-inset-bottom,0px))] pt-3 sm:gap-2 sm:pb-5">
          <button onClick={onCancel} disabled={busy} className="btn-ghost min-h-[52px] flex-1 rounded-full disabled:opacity-50 sm:min-h-0">
            Cancel
          </button>
          <button onClick={onConfirm} disabled={busy} className="btn-primary min-h-[52px] flex-[1.6] rounded-full disabled:opacity-60 sm:min-h-0 sm:flex-1">
            {busy ? (
              <>
                <Spinner tone="onBrand" />
                Placing…
              </>
            ) : (
              <>
                <IconCheck size={16} />
                {confirmLabel ?? 'Yes, place orders'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
