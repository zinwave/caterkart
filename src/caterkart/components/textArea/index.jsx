import * as React from 'react';

/**
 * Special-requests textarea — Figma 1:3411.
 *
 * A 92px #faf2ee well with a 16px radius and no border. This was an MUI
 * `TextareaAutosize` in a grey/white palette with its own 1px border and
 * drop shadow, which the frame has none of; it is the only place in the app
 * that mounted it, so it is now a plain control and `@mui/base` is one fewer
 * thing on this route's critical path.
 *
 * Props are unchanged — checkout still passes `onChange` only.
 */
export default function Textarea({ value, onChange }) {
  return (
    <div className="pb-1">
      <textarea
        value={value}
        onChange={onChange}
        rows={3}
        aria-label="Special requests"
        placeholder="Any Special Request?"
        className="w-full resize-none rounded-3xl bg-ck-coField px-4 pb-14 pt-4 text-base leading-6 text-ck-signInk outline-none transition placeholder:text-ck-dlgHint focus:ring-2 focus:ring-ck-planOrange/30 sm:text-sm sm:leading-5"
      />
    </div>
  );
}
