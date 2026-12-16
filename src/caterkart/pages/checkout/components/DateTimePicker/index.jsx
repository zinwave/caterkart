import React, { useMemo, useState } from "react";
import icCalPrev from "../../../../assets/checkout/cal-prev.svg";
import icCalNext from "../../../../assets/checkout/cal-next.svg";
import { IconChevronLeft, IconChevronRight } from "../../../../../components/icons/Icons";

// =====================================================
// Event date & time — Figma 1:3280 (calendar) + 1:3377 (time slots).
//
// Purpose-built rather than a restyle of react-datepicker, which this page
// used before. The frame puts a month grid beside a scrolling column of
// 30-minute slots, each a 48px pill; react-datepicker renders its own
// structure for both and the day/time nodes it emits cannot be made to match
// without fighting its stylesheet. Writing it out also drops the library (and
// its CSS import) from this route.
//
// The contract is unchanged: value and onChange speak the same
// "YYYY-MM-DDTHH:MM" local string the order persists, and `minDate` still
// enforces the lead time (ORDER_LEAD_DAYS in services/pricing.js).
// =====================================================

const DAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** "YYYY-MM-DDTHH:MM" → { dateKey, time } */
const splitValue = (value) => {
  if (!value || typeof value !== "string") return { dateKey: "", time: "" };
  const [dateKey, time = ""] = value.split("T");
  return { dateKey, time: time.slice(0, 5) };
};

/** 30-minute slots across the day, matching the old timeIntervals={30}. */
const ALL_SLOTS = Array.from({ length: 48 }, (_, i) => {
  const h = Math.floor(i / 2);
  const m = i % 2 === 0 ? 0 : 30;
  return `${pad(h)}:${pad(m)}`;
});

/**
 * When the meal is known, only offer the hours it is served. The column used
 * to list all 48 slots, so a breakfast order could be set to 11:30 pm and a
 * customer scrolled past twenty dead options to reach a plausible one.
 *
 * Windows match the hints on /caterbox ("7:00 AM - 10:00 AM", "4:00 PM -
 * 7:00 PM"). Lunch/Dinner is a single slot covering both services, so it runs
 * midday to late evening rather than pretending to be only one of them.
 * `preset` is where the picker lands before anyone touches it.
 */
export const MEAL_WINDOWS = {
  Breakfast: { from: "07:00", to: "10:00", preset: "08:00" },
  "Lunch/Dinner": { from: "12:00", to: "21:00", preset: "13:00" },
  Snacks: { from: "16:00", to: "19:00", preset: "17:00" },
};
export const windowFor = (slot) => MEAL_WINDOWS[slot] || null;

const slotsFor = (slot) => {
  const w = windowFor(slot);
  if (!w) return ALL_SLOTS;
  return ALL_SLOTS.filter((t) => t >= w.from && t <= w.to);
};

const prettyTime = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${pad(m)} ${period}`;
};

export default function DateTimePicker({ value, onChange, minDate, mealSlot = null }) {
  const { dateKey, time } = splitValue(value);
  const min = minDate ? startOfDay(minDate) : null;
  const slots = slotsFor(mealSlot);
  const win = windowFor(mealSlot);
  const defaultTime = win ? win.preset : "09:00";

  // Open on the selected month, else on the first month the customer can book.
  const [cursor, setCursor] = useState(() => {
    const base = dateKey ? new Date(`${dateKey}T00:00`) : min || new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  const cells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const lead = first.getDay();
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const out = [];
    // Trailing days of the previous month, shown greyed like the frame.
    for (let i = lead - 1; i >= 0; i -= 1) {
      out.push({ date: new Date(cursor.getFullYear(), cursor.getMonth(), -i), outside: true });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      out.push({ date: new Date(cursor.getFullYear(), cursor.getMonth(), d), outside: false });
    }
    // Pad to whole weeks so the grid never reflows between months.
    while (out.length % 7 !== 0) {
      const last = out[out.length - 1].date;
      out.push({ date: new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1), outside: true });
    }
    return out;
  }, [cursor]);

  const pickDay = (d) => {
    // Keep the chosen time when only the day changes; default to the first slot.
    onChange(`${dayKey(d)}T${time || defaultTime}`);
  };
  const pickTime = (t) => {
    const base = dateKey || (min ? dayKey(min) : dayKey(new Date()));
    onChange(`${base}T${t}`);
  };

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      {/* ── Month grid ── */}
      <div className="min-w-0 flex-1 rounded-[20px] bg-ck-coWell p-2 sm:p-4">
        <div className="flex items-center justify-between px-1">
          <span className="text-[16px] font-bold text-ck-coInkStrong">
            {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              className="grid size-11 place-items-center rounded-full text-ck-planInk transition hover:bg-white sm:size-8"
            >
              <img src={icCalPrev} alt="" aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              className="grid size-11 place-items-center rounded-full text-ck-planInk transition hover:bg-white sm:size-8"
            >
              <img src={icCalNext} alt="" aria-hidden="true" className="size-4" />
            </button>
          </div>
        </div>

        <div className="mt-2 grid grid-cols-7 gap-1">
          {DAY_LABELS.map((d, i) => (
            <div
              key={`${d}-${i}`}
              className="grid h-6 place-items-center text-[12px] font-bold uppercase tracking-[0.6px] text-ck-coMuted"
            >
              {d}
            </div>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-7 gap-1">
          {cells.map(({ date, outside }) => {
            const key = dayKey(date);
            const selected = key === dateKey;
            const disabled = outside || (min && startOfDay(date) < min);
            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => pickDay(date)}
                aria-pressed={selected}
                className={`grid h-11 place-items-center rounded-[48px] text-[13px] transition sm:h-9 ${
                  selected
                    ? "bg-ck-coAccent font-bold text-white shadow-[0_4px_6px_rgba(255,121,15,0.35)]"
                    : disabled
                      ? "cursor-not-allowed font-medium text-ck-coMuted/50"
                      : "font-bold text-ck-coInkStrong hover:bg-white"
                }`}
              >
                {date.getDate()}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Time slots ── */}
      <div className="flex w-full flex-col gap-1 lg:w-[228px]">
        <span className="text-[12px] font-bold uppercase leading-4 tracking-[0.6px] text-ck-coMuted">
          Time{win ? ` · ${prettyTime(win.from)}–${prettyTime(win.to)}` : ""}
        </span>
        <div className="max-h-[224px] space-y-1.5 overflow-y-auto overscroll-contain pr-1">
          {slots.map((t) => {
            const selected = t === time;
            return (
              <button
                key={t}
                type="button"
                onClick={() => pickTime(t)}
                aria-pressed={selected}
                className={`flex min-h-[44px] w-full items-center rounded-[48px] px-4 py-2 text-left text-[13px] font-bold transition ${
                  selected
                    ? "bg-ck-coAccent text-white shadow-[0_4px_6px_rgba(255,121,15,0.3)]"
                    : "text-ck-coInkStrong hover:bg-ck-coField"
                }`}
              >
                {prettyTime(t)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
