// src/pages/create-menu/components/ConfigModal.jsx
import React, { useState, useEffect, useCallback } from "react";
import { FaArrowRight, FaRegCalendarAlt } from "react-icons/fa";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "./ConfigModal.scss";
import { ORDER_LEAD_DAYS, getMinEventDate } from "../../../services/pricing";

/**
 * ConfigModal (full-page panel)
 *
 * - All fields required except kids (defaults to 0).
 * - veg + nonVeg must equal guestsFromRoute when provided; the two inputs are
 *   auto-linked so the total is always satisfied while typing.
 * - veg-only forces nonVeg = 0 and collapses the split.
 * - Event must be at least ORDER_LEAD_DAYS out (picker min and validation share one instant).
 *
 * Props: show, initial, guestsFromRoute, onSave, onClose
 */

const pad = (n) => String(n).padStart(2, "0");

/** Earliest selectable event datetime, plus the <input type=datetime-local> form of it. */
const getMinEventDateTime = () => {
  const d = getMinEventDate();
  const minStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T00:00`;
  return { minDate: d, minStr };
};

const isPositiveInteger = (val) => {
  const n = Number(val);
  return Number.isInteger(n) && n >= 0;
};

/** Convert between a Date and the "YYYY-MM-DDTHH:MM" string the form persists. */
const dateToString = (date) =>
  date
    ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
    : "";

const stringToDate = (s) => {
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
};


/**
 * Delivery windows per meal slot, matching the hints on /caterbox
 * ("7:00 AM - 10:00 AM", "4:00 PM - 7:00 PM"). The picker used to offer every
 * half-hour of the day, so a breakfast order could be set to 11pm.
 *
 * Lunch/Dinner is one slot covering both services, so its window spans midday
 * to late evening rather than pretending to be only one of them.
 */
const MEAL_WINDOWS = {
  Breakfast: { from: [7, 0], to: [10, 0], preset: [8, 0] },
  "Lunch/Dinner": { from: [12, 0], to: [21, 0], preset: [13, 0] },
  Snacks: { from: [16, 0], to: [19, 0], preset: [17, 0] },
};
const DEFAULT_WINDOW = { from: [7, 0], to: [21, 0], preset: [13, 0] };
const windowFor = (slot) => MEAL_WINDOWS[slot] || DEFAULT_WINDOW;


const SLOT_LABEL = { Breakfast: "Breakfast", "Lunch/Dinner": "Lunch / dinner", Snacks: "High tea & snacks" };
const slotLabel = (slot) => SLOT_LABEL[slot] || slot;
const hhmm = ([h, m]) => {
  const ampm = h >= 12 ? "pm" : "am";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return m ? `${hr}:${String(m).padStart(2, "0")}${ampm}` : `${hr}${ampm}`;
};
const windowLabel = (w) => `${hhmm(w.from)}-${hhmm(w.to)}`;

/** A Date on `day` at [h, m]. */
const at = (day, [h, m]) => {
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d;
};

const ConfigModal = ({ show, inline = false, hideDate = false, initial = {}, mealSlot = null, guestsFromRoute = null, onSave, onChange, onClose }) => {
  const total = typeof guestsFromRoute === "number" ? guestsFromRoute : null;
  const isEditing = Boolean(initial?.eventTime);

  const [dietMode, setDietMode] = useState(initial.dietMode || "veg-only");
  const [vegGuests, setVegGuests] = useState(initial.vegGuests ?? "");
  const [nonVegGuests, setNonVegGuests] = useState(initial.nonVegGuests ?? "");
  const [kidsCount, setKidsCount] = useState(initial.kidsCount ?? "0");
  const slot = mealSlot || initial.mealSlot || null;
  const win = windowFor(slot);
  const [eventTime, setEventTime] = useState(initial.eventTime || "");
  const [errors, setErrors] = useState({});

  // Sync from `initial` whenever the panel opens.
  useEffect(() => {
    if (!show) return;
    setDietMode(initial.dietMode || "veg-only");
    setVegGuests(initial.vegGuests ?? "");
    setNonVegGuests(initial.nonVegGuests ?? "");
    setKidsCount(initial.kidsCount ?? "0");
    setEventTime(initial.eventTime || "");
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, initial]);

  // veg-only → non-veg is always 0, veg defaults to the full headcount.
  useEffect(() => {
    if (dietMode === "veg-only") {
      setNonVegGuests("0");
      if (total != null) setVegGuests(String(total));
    }
  }, [dietMode, total]);

  // Inline mode (e.g. on the landing page): emit the live config to the parent.
  useEffect(() => {
    if (!inline || !onChange) return;
    onChange({
      dietMode,
      vegGuests,
      nonVegGuests: dietMode === "veg-only" ? "0" : nonVegGuests,
      kidsCount,
      eventTime,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inline, dietMode, vegGuests, nonVegGuests, kidsCount, eventTime]);

  const clearErrors = useCallback((...keys) => {
    setErrors((prev) => {
      const next = { ...prev };
      keys.forEach((k) => delete next[k]);
      return next;
    });
  }, []);


  /*
   * Preselect rather than open empty: the earliest bookable date (today + 7)
   * at the hour this meal is normally served. Someone ordering breakfast gets
   * 8:00 am on the first available day and can move it from there, instead of
   * being handed a blank field and a lead-time rule to work out.
   *
   * When the meal slot changes under an existing pick, the time is pulled
   * back into the new window — switching Breakfast to Snacks must not leave
   * 8:00 am on a 4-7 pm service.
   */
  useEffect(() => {
    if (hideDate) return;
    const { minDate } = getMinEventDateTime();
    const current = stringToDate(eventTime);

    if (!current) {
      setEventTime(dateToString(at(minDate, win.preset)));
      return;
    }
    const from = at(current, win.from);
    const to = at(current, win.to);
    if (current < from || current > to) {
      setEventTime(dateToString(at(current, win.preset)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot, hideDate]);

  const validate = () => {
    const errs = {};

    if (vegGuests === "" || !isPositiveInteger(vegGuests)) {
      errs.vegGuests = "Enter a valid number of veg guests.";
    }
    if (dietMode === "veg+nonveg" && (nonVegGuests === "" || !isPositiveInteger(nonVegGuests))) {
      errs.nonVegGuests = "Enter a valid number of non-veg guests.";
    }
    if (kidsCount === "" || !isPositiveInteger(kidsCount)) {
      errs.kidsCount = "Enter a valid number of kids (0 if none).";
    }

    if (total != null) {
      const v = Number(vegGuests || 0);
      const nv = dietMode === "veg-only" ? 0 : Number(nonVegGuests || 0);
      if (v + nv !== total) {
        errs.sum = `Veg + Non-veg must equal ${total} guests (currently ${v + nv}).`;
      }
    }

    const { minDate, minStr } = getMinEventDateTime();
    if (!eventTime) {
      errs.eventTime = "Please select the event date & time.";
    } else {
      const dt = new Date(eventTime);
      if (Number.isNaN(dt.getTime())) {
        errs.eventTime = "Invalid date / time.";
      } else if (dt.getTime() < minDate.getTime()) {
        errs.eventTime = `Event must be on or after ${minStr.split("T")[0]} (at least ${ORDER_LEAD_DAYS} days from now).`;
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (inline) return; // inline mode emits via onChange; the page handles continue
    if (!validate()) return;
    onSave({
      dietMode,
      vegGuests,
      nonVegGuests: dietMode === "veg-only" ? "0" : nonVegGuests,
      kidsCount,
      eventTime,
    });
  };

  if (!show) return null;

  const { minDate, minStr } = getMinEventDateTime();

  return (
    <div
      className={inline ? "config-inline" : "config-page"}
      {...(inline ? {} : { role: "dialog", "aria-modal": "true", "aria-label": "Event configuration" })}
    >
      <form className="cfgCard" onSubmit={onSubmit} noValidate>
        {/* Diet preference & veg/non-veg split are temporarily removed — the menu
            is pure-veg for now. dietMode stays "veg-only" internally (vegGuests is
            auto-set to the full headcount) so pricing keeps working. Restore this
            block when non-veg items are added to the menu. */}

        {/* Event time */}
        {!hideDate && (
          <div className="cfgField">
            <label className="cfgLabel" htmlFor="eventTime">Event date &amp; time</label>
            <div className={`cfgDate ${errors.eventTime ? "is-invalid" : ""}`}>
              <FaRegCalendarAlt className="cfgDate__icon" aria-hidden="true" />
              <DatePicker
                id="eventTime"
                selected={stringToDate(eventTime)}
                onChange={(date) => { clearErrors("eventTime"); setEventTime(dateToString(date)); }}
                showTimeSelect
                timeIntervals={30}
                timeCaption="Time"
                minDate={minDate}
                openToDate={stringToDate(eventTime) || minDate}
                // Only the hours this meal is actually served.
                minTime={at(stringToDate(eventTime) || minDate, win.from)}
                maxTime={at(stringToDate(eventTime) || minDate, win.to)}
                dateFormat="EEE, dd MMM yyyy · h:mm aa"
                placeholderText="Select date & time"
                className="cfgDate__input"
                wrapperClassName="cfgDate__wrap"
                calendarClassName="cfgCal"
                popperClassName="cfgPopper"
                shouldCloseOnSelect={false}
              />
            </div>
            {errors.eventTime ? (
              <div className="cfgError" role="alert">{errors.eventTime}</div>
            ) : (
              <p className="cfgHint">
                {slot ? `${slotLabel(slot)} delivery ${windowLabel(win)} · ` : ""}
                earliest {minStr.split("T")[0]}, book at least {ORDER_LEAD_DAYS} days ahead.
              </p>
            )}
          </div>
        )}

        {!inline && (
          <div className="cfgActions">
            {isEditing && (
              <button type="button" className="cfgBtn cfgBtn--ghost" onClick={onClose}>
                Cancel
              </button>
            )}
            <button type="submit" className="cfgBtn cfgBtn--primary">
              Save &amp; Continue <FaArrowRight />
            </button>
          </div>
        )}
      </form>
    </div>
  );
};

export default ConfigModal;
