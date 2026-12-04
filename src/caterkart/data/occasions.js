/**
 * The occasions a CaterBox order can be for.
 *
 * Shared rather than declared on the configure screen, because the order rail
 * on the menu builder shows the chosen one back and needs the same label and
 * icon. Two copies drift: the rail would still say "Birthday Party" after the
 * list was retitled "Birthday".
 *
 * `v` is what travels with the order (and what the admin side reads), `label`
 * is what a person sees. The two differ where the stored value is more
 * explicit than the chip needs to be.
 */
export const OCCASIONS = [
  // Seasonal, and first so they are the default selection while they are the
  // occasions people are actually ordering for. Move them down the list (or
  // drop them) once the season passes — `selectedEvent` defaults to
  // OCCASIONS[0], so whatever sits here is what an untouched form submits.
  { v: "New Year", label: "New Year", icon: "🎉" },
  { v: "Christmas", label: "Christmas", icon: "🎄" },
  { v: "Birthday Party", label: "Birthday", icon: "🎂" },
  { v: "House Party", label: "House party", icon: "🏡" },
  { v: "Corporate Event", label: "Corporate", icon: "💼" },
  { v: "Kitty Party", label: "Kitty party", icon: "🫖" },
  { v: "Wedding Function", label: "Wedding", icon: "💍" },
  { v: "Housewarming", label: "Housewarming", icon: "🪔" },
  { v: "Anniversary", label: "Anniversary", icon: "❤️" },
  { v: "Baby Shower", label: "Baby shower", icon: "🍼" },
  { v: "Festival", label: "Festival", icon: "🎊" },
  { v: "Pooja / Ceremony", label: "Pooja", icon: "🙏" },
  { v: "Farewell", label: "Farewell", icon: "👋" },
  { v: "Get-together", label: "Get-together", icon: "🥳" },
];

/**
 * Look one up by its stored value. Falls back to the value itself so an
 * occasion saved before it was added to this list still reads correctly
 * instead of disappearing from the recap.
 */
export const occasionFor = (value) => {
  if (!value) return null;
  return (
    OCCASIONS.find((o) => o.v === value) || { v: value, label: value, icon: "🎈" }
  );
};
