import React, { useEffect, useState } from "react";
import checkCircle from "../../assets/figma/ic-check-circle.svg";

/**
 * "Divide your guests" — Figma 189:2837.
 *
 * Opened when someone picks "Veg + Non veg". The split used to be two inline
 * inputs that appeared under the toggle; as a dialog it can show the running
 * arithmetic — total, remaining, a progress bar — which is the part people
 * actually got wrong.
 *
 * The two sides are deliberately NOT auto-balanced here. Inline, typing one
 * side filled the other because there was nowhere to show the mismatch; a
 * dialog can let you set both freely, say how many are still unassigned, and
 * refuse to confirm until they add up. That is less magic and fewer surprises
 * than a field that rewrites itself while you type.
 *
 * total:    head count the two sides must sum to
 * value:    { vegGuests, nonVegGuests } as strings, the shape dietConfig uses
 * onCancel: dismiss without changing anything
 * onConfirm: ({ vegGuests, nonVegGuests }) — only reachable when it balances
 */
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

const GuestSplitModal = ({ open, total = 0, value, onCancel, onConfirm }) => {
  const [veg, setVeg] = useState(0);
  const [nonVeg, setNonVeg] = useState(0);

  // Seed from whatever the order already carries. An unset split opens on a
  // sensible halfway house rather than 0/0, which would show the dialog in
  // its own error state the moment it appears.
  useEffect(() => {
    if (!open) return;
    const v = Number(value?.vegGuests) || 0;
    const nv = Number(value?.nonVegGuests) || 0;
    if (v + nv === total && total > 0) {
      setVeg(v);
      setNonVeg(nv);
    } else {
      setVeg(Math.ceil(total / 2));
      setNonVeg(Math.floor(total / 2));
    }
  }, [open, total, value?.vegGuests, value?.nonVegGuests]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onCancel?.();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onCancel]);

  if (!open) return null;

  const assigned = veg + nonVeg;
  const remaining = total - assigned;
  const balanced = remaining === 0 && total > 0;
  const pct = total > 0 ? clamp((assigned / total) * 100, 0, 100) : 0;

  const rows = [
    {
      key: "veg",
      label: "Vegetarian guests",
      tone: "text-ck-gsVeg border-ck-gsVeg bg-ck-gsVeg",
      n: veg,
      set: (x) => setVeg(clamp(x, 0, total)),
    },
    {
      key: "nonveg",
      label: "Non-vegetarian guests",
      tone: "text-ck-gsNonVeg border-ck-gsNonVeg bg-ck-gsNonVeg",
      n: nonVeg,
      set: (x) => setNonVeg(clamp(x, 0, total)),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[1500] flex animate-fade-in items-end justify-center bg-[rgba(30,19,11,0.45)] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Divide your guests"
      onClick={onCancel}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-[460px] animate-sheet-up flex-col gap-4 overflow-y-auto rounded-t-[20px] border border-ck-gsLine bg-white p-6 pb-[calc(24px+env(safe-area-inset-bottom,0px))] shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] sm:animate-pop sm:rounded-[20px] sm:pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* The sheet's grab handle — phones only, where this is anchored to
            the bottom edge rather than floating as a dialog. */}
        <span
          aria-hidden="true"
          className="mx-auto -mt-2 h-1 w-10 shrink-0 rounded-full bg-ck-gsLine sm:hidden"
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="text-[20px] font-bold leading-7 tracking-[-0.2px] text-ck-gsInk">
              Divide your guests
            </h2>
            <p className="text-[14px] leading-5 text-ck-gsMuted">
              Tell us how many guests are vegetarian and non-vegetarian.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            className="grid size-8 shrink-0 place-items-center rounded-full bg-ck-gsWell text-ck-gsMuted transition hover:brightness-95"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Total / remaining */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3 rounded-[14px] bg-ck-gsWell px-4 py-2.5">
            <span className="text-[14px] leading-5 text-ck-gsInk">
              Total guests: <b className="font-bold">{total}</b>
            </span>
            <span
              className={`flex items-center gap-1 text-[14px] font-semibold leading-5 ${
                balanced ? "text-ck-gsVeg" : "text-ck-gsNonVeg"
              }`}
            >
              {balanced && <img src={checkCircle} alt="" className="size-3.5" />}
              Remaining: {remaining}
            </span>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-ck-gsLine"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={assigned}
          >
            <div
              className="h-full rounded-full bg-ck-gsBar transition-[width] duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Steppers */}
        <div className="flex flex-col gap-4 pt-1">
          {rows.map((r) => (
            <div key={r.key} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2.5">
                <span
                  className={`grid size-5 shrink-0 place-items-center rounded-[6px] border bg-white p-px ${
                    r.key === "veg" ? "border-ck-gsVeg" : "border-ck-gsNonVeg"
                  }`}
                >
                  <span
                    className={`size-2.5 rounded-full ${
                      r.key === "veg" ? "bg-ck-gsVeg" : "bg-ck-gsNonVeg"
                    }`}
                  />
                </span>
                <span className="text-[14px] font-semibold leading-5 text-ck-gsInk">{r.label}</span>
              </span>

              <span className="flex min-w-[168px] items-center gap-2.5 rounded-full bg-ck-gsWell p-1.5">
                <button
                  type="button"
                  onClick={() => r.set(r.n - 1)}
                  disabled={r.n <= 0}
                  aria-label={`Fewer ${r.label.toLowerCase()}`}
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-ck-gsInk drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition hover:brightness-95 disabled:opacity-40"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                    <path d="M5 12h14" />
                  </svg>
                </button>

                <input
                  value={r.n}
                  onChange={(e) => r.set(Number(e.target.value.replace(/\D/g, "")) || 0)}
                  inputMode="numeric"
                  aria-label={r.label}
                  className="w-12 bg-transparent text-center text-[20px] font-bold leading-7 tracking-[-0.2px] text-ck-gsInk outline-none"
                />

                <button
                  type="button"
                  onClick={() => r.set(r.n + 1)}
                  disabled={r.n >= total}
                  aria-label={`More ${r.label.toLowerCase()}`}
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-ck-gsInk drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition hover:brightness-95 disabled:opacity-40"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </button>
              </span>
            </div>
          ))}
        </div>

        {/* Validation line */}
        <p
          className={`text-[12px] leading-[18px] ${balanced ? "text-ck-gsVeg" : "text-ck-gsNonVeg"}`}
          role="status"
        >
          {balanced
            ? `All ${total} guests assigned.`
            : remaining > 0
              ? `${remaining} guest${remaining === 1 ? "" : "s"} still to assign.`
              : `${-remaining} too many — the split must total ${total}.`}
        </p>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full bg-ck-gsWell px-6 py-3 text-[14px] font-semibold leading-5 text-ck-gsInk transition hover:brightness-95"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!balanced}
            onClick={() => onConfirm?.({ vegGuests: String(veg), nonVegGuests: String(nonVeg) })}
            className="rounded-full bg-ck-gsCta px-6 py-3 text-[14px] font-semibold leading-5 text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Confirm selection
          </button>
        </div>
      </div>
    </div>
  );
};

export default GuestSplitModal;
