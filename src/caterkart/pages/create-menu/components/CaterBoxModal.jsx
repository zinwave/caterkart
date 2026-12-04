import React, { useEffect, useRef, useState } from "react";
import BoxLayoutIcon from "../../../components/boxLayoutIcon";
import GuestSplitModal from "../../../components/guestSplitModal";
import "./CaterBoxModal.scss";

// =====================================================
// Edit the choices made on /caterbox, from the menu builder.
//
// This sheet is what the pencil on the order summary opens. It is not a
// second configurator — it only re-asks the filters the previous page set, so
// it is built from the same numbered step cards that page uses and nothing
// else. No pricing: the rail behind it already shows the live total, and a
// second set of figures inside a dialog that can be cancelled would be two
// sources of truth for the same number.
//
// Three things the old version did that this one does not:
//
//  1. It rendered a SECOND diet picker (an inline <ConfigModal>) directly
//     under its own "Veg or mixed" buttons. The user answered the question
//     twice and `onSave` silently discarded the inline answer, so the two
//     could disagree on screen and only one counted.
//  2. It had no pincode field, although the pincode is part of the config it
//     saves and is the one filter most likely to be wrong.
//  3. It advertised subscriptions. That is a promo, not a filter.
//
// Packaging is deliberately absent too: the menu page already has its own
// "Pick your packaging" section a scroll below this dialog.
// =====================================================

const BOX_OPTIONS = [3, 8];
const MEAL_SLOTS = ["Breakfast", "Lunch/Dinner", "Snacks"];

const CaterBoxModal = ({ show, initial = {}, guestsFromRoute = null, onSave, onClose }) => {
  const [boxType, setBoxType] = useState(initial.boxType ?? null);
  const [mealSlot, setMealSlot] = useState(initial.mealSlot ?? null);
  const [guests, setGuests] = useState(String(initial.guests ?? guestsFromRoute ?? "") || "");
  const [pincode, setPincode] = useState(String(initial.pincode ?? ""));
  const [dietMode, setDietMode] = useState(initial.dietMode || "veg-only");
  const [split, setSplit] = useState({
    vegGuests: String(initial.vegGuests ?? ""),
    nonVegGuests: String(initial.nonVegGuests ?? ""),
  });
  const [splitOpen, setSplitOpen] = useState(false);

  // Carried through untouched: this dialog does not ask for them, so saving
  // must not drop what the configure screen already recorded.
  const passthrough = useRef({
    kidsCount: initial.kidsCount ?? 0,
    eventTime: initial.eventTime || "",
  });

  const guestsNum = Number(guests) || 0;
  const splitTotal = Number(split.vegGuests || 0) + Number(split.nonVegGuests || 0);
  const splitOk = dietMode !== "veg+nonveg" || (splitTotal === guestsNum && guestsNum > 0);
  const pinOk = pincode === "" || pincode.length === 6;
  const canSave = Boolean(boxType) && Boolean(mealSlot) && guestsNum >= 1 && splitOk && pinOk;

  useEffect(() => {
    if (!show) return;
    setBoxType(initial.boxType ?? null);
    setMealSlot(initial.mealSlot ?? null);
    setGuests(String(initial.guests ?? guestsFromRoute ?? "") || "");
    setPincode(String(initial.pincode ?? ""));
    setDietMode(initial.dietMode || "veg-only");
    setSplit({
      vegGuests: String(initial.vegGuests ?? ""),
      nonVegGuests: String(initial.nonVegGuests ?? ""),
    });
    passthrough.current = { kidsCount: initial.kidsCount ?? 0, eventTime: initial.eventTime || "" };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, initial]);

  // Escape closes, like every other dialog in the app.
  useEffect(() => {
    if (!show) return undefined;
    const onKey = (e) => e.key === "Escape" && !splitOpen && onClose?.();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [show, splitOpen, onClose]);

  if (!show) return null;

  const setGuestCount = (n) => setGuests(String(Math.max(0, Math.min(2000, n))));

  const onSubmit = (e) => {
    e.preventDefault();
    if (!canSave) return;
    onSave({
      ...initial,
      ...passthrough.current,
      dietMode,
      // A pure-veg order is every guest on the veg side; the menu step reads
      // these two to size each box track.
      vegGuests: dietMode === "veg+nonveg" ? String(split.vegGuests) : String(guestsNum),
      nonVegGuests: dietMode === "veg+nonveg" ? String(split.nonVegGuests) : "0",
      guests: guestsNum,
      pincode,
      boxType,
      mealSlot,
      mealType: "caterbox",
    });
  };

  return (
    <div
      className="cbEdit"
      role="dialog"
      aria-modal="true"
      aria-label="Edit your CaterBox"
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <GuestSplitModal
        open={splitOpen}
        total={guestsNum}
        value={split}
        onCancel={() => setSplitOpen(false)}
        onConfirm={(next) => { setSplit(next); setSplitOpen(false); }}
      />

      <form className="cbEdit__sheet" onSubmit={onSubmit} noValidate>
        <header className="cbEdit__head">
          <div className="min-w-0">
            <span className="text-[11px] font-extrabold uppercase leading-4 tracking-[0.55px] text-ck-rustDeep">
              Edit your order
            </span>
            <h2 className="text-[20px] font-extrabold leading-[28px] tracking-[-0.4px] text-ck-inkDeep">
              Change your box setup
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="cbEdit__close">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div className="cbEdit__body">
          <EditStep n={1} title="Guests & delivery" done={guestsNum >= 1}>
            <div className="flex flex-col gap-4">
              <div>
                <FieldLabel>Number of guests</FieldLabel>
                <div className="mt-2 flex items-center gap-3">
                  <StepperBtn onClick={() => setGuestCount(guestsNum - 10)} label="Decrease guests">−</StepperBtn>
                  <input
                    value={guests}
                    onChange={(e) => setGuests(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    inputMode="numeric"
                    aria-label="Number of guests"
                    className="w-full min-w-0 flex-1 rounded-[14px] border border-[rgba(222,193,176,0.6)] bg-white px-4 py-3 text-center text-[17px] font-extrabold text-ck-inkDeep outline-none focus:border-ck-orange"
                  />
                  <StepperBtn onClick={() => setGuestCount(guestsNum + 10)} label="Increase guests">+</StepperBtn>
                </div>
                <div className="mt-2 flex gap-1.5">
                  {[50, 100, 200, 350].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setGuestCount(n)}
                      className={`rounded-full px-3 py-1 text-[12px] font-bold transition ${
                        guestsNum === n ? "bg-ck-panel text-ck-chipIdle" : "bg-ck-chipIdle text-ck-body hover:bg-ck-clay"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[12px] text-ck-body/70">
                  That&rsquo;s {guestsNum || 0} individually packed {guestsNum === 1 ? "box" : "boxes"}.
                </p>
              </div>

              <div>
                <FieldLabel>Delivery pincode</FieldLabel>
                <input
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  placeholder="560038"
                  aria-label="Delivery pincode"
                  className="mt-2 w-full rounded-[14px] border border-[rgba(222,193,176,0.6)] bg-white px-4 py-3 text-[15px] font-bold text-ck-inkDeep outline-none placeholder:font-medium placeholder:text-ck-body/40 focus:border-ck-orange"
                />
                <p className="mt-2 text-[12px]">
                  {!pinOk ? (
                    <span className="font-bold text-swiggy-red">A pincode is 6 digits.</span>
                  ) : (
                    <span className="text-ck-body/70">Bengaluru service coverage check</span>
                  )}
                </p>
              </div>
            </div>
          </EditStep>

          <EditStep n={2} title="Veg or mixed?" done={splitOk && Boolean(dietMode)}>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Diet preference">
              {[["veg-only", "🟢 Pure veg"], ["veg+nonveg", "🔴 Veg + Non veg"]].map(([mode, label]) => (
                <Choice
                  key={mode}
                  on={dietMode === mode}
                  onClick={() => {
                    setDietMode(mode);
                    if (mode === "veg+nonveg") setSplitOpen(true);
                  }}
                >
                  {label}
                </Choice>
              ))}
            </div>

            {dietMode === "veg+nonveg" && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ck-chipIdle px-3 py-1.5 text-[12.5px] font-bold text-ck-inkDeep">
                  <span className="size-2 rounded-full bg-ck-gsVeg" />
                  {Number(split.vegGuests) || 0} veg
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ck-chipIdle px-3 py-1.5 text-[12.5px] font-bold text-ck-inkDeep">
                  <span className="size-2 rounded-full bg-ck-gsNonVeg" />
                  {Number(split.nonVegGuests) || 0} non-veg
                </span>
                <button
                  type="button"
                  onClick={() => setSplitOpen(true)}
                  className="text-[12.5px] font-bold text-ck-rustDeep underline underline-offset-2"
                >
                  Change split
                </button>
                {!splitOk && (
                  <p className="w-full text-[12px] font-bold text-swiggy-red" role="alert">
                    Veg + Non veg must total {guestsNum} guests (currently {splitTotal}).
                  </p>
                )}
              </div>
            )}
          </EditStep>

          <EditStep n={3} title="Which meal?" done={Boolean(mealSlot)}>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Meal slot">
              {MEAL_SLOTS.map((slot) => (
                <Choice key={slot} on={mealSlot === slot} onClick={() => setMealSlot(slot)}>
                  {slot}
                </Choice>
              ))}
            </div>
          </EditStep>

          <EditStep n={4} title="Pick your box" done={Boolean(boxType)}>
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Box options">
              {BOX_OPTIONS.map((n) => {
                const on = boxType === n;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setBoxType(n)}
                    aria-pressed={on}
                    className={`flex flex-col items-start gap-2 rounded-[18px] border p-3 text-left transition ${
                      on
                        ? "border-ck-orange bg-ck-clay ring-2 ring-ck-orange"
                        : "border-[rgba(222,193,176,0.6)] bg-white hover:border-ck-orange/40"
                    }`}
                  >
                    <BoxLayoutIcon size={n} className="h-[86px] w-full rounded-[12px] bg-white object-contain" />
                    <span className="text-[14px] font-extrabold text-ck-inkDeep">{n}-item box</span>
                  </button>
                );
              })}
            </div>
          </EditStep>
        </div>

        <footer className="cbEdit__foot">
          <button type="button" className="cbEdit__ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="cbEdit__save" disabled={!canSave}>
            Save changes
          </button>
        </footer>
      </form>
    </div>
  );
};

/** The numbered card from /caterbox, without the collapse — a dialog this
 *  short has nothing to gain from hiding four sections. */
function EditStep({ n, title, done, children }) {
  return (
    <section className="rounded-[22px] bg-white p-5 drop-shadow-[0px_4px_10px_rgba(58,50,45,0.03)]">
      <div className="flex w-full items-center gap-2">
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-full text-[14px] font-extrabold text-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] ${
            done ? "bg-swiggy-green" : "bg-ck-amber"
          }`}
        >
          {done ? (
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m5 13 4 4L19 7" />
            </svg>
          ) : (
            n
          )}
        </span>
        <h3 className="flex-1 text-[17px] font-extrabold text-ck-inkDeep">{title}</h3>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

const FieldLabel = ({ children }) => (
  <span className="text-[14px] font-bold leading-[18px] tracking-[0.14px] text-ck-inkDeep">{children}</span>
);

const StepperBtn = ({ onClick, label, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className="grid size-9 shrink-0 place-items-center rounded-full bg-ck-chipIdle text-[18px] font-bold text-ck-inkDeep transition hover:bg-ck-clay active:scale-95"
  >
    {children}
  </button>
);

const Choice = ({ on, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={on}
    className={`rounded-full border px-4 py-2 text-[13.5px] font-bold transition ${
      on
        ? "border-ck-orange bg-ck-clay text-ck-inkDeep ring-2 ring-ck-orange"
        : "border-[rgba(222,193,176,0.6)] bg-white text-ck-body hover:border-ck-orange/40"
    }`}
  >
    {children}
  </button>
);

export default CaterBoxModal;
