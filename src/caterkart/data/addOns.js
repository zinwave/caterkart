/**
 * The CaterBox add-on catalogue — the things that turn catering into an
 * occasion: a cake and candles, a balloon arch, return gifts, a server.
 *
 * Held here rather than fetched, for now. The shape deliberately mirrors what
 * an API would return (`id`, `price`, `unit`, `occasions`) so swapping the
 * constant for a `fetchAddOns()` is a one-line change in the page and nothing
 * else moves.
 *
 * `occasions` is what makes the page event-dependent:
 *   "all"      — offered whatever the order is for (staff, water, plates)
 *   [ "..." ]  — only for those occasions, by the SAME value the configure
 *                screen stores (see data/occasions.js), not the display label
 *
 * `unit` decides how a line is priced and therefore how it is picked:
 *   "flat"  — one charge for the order; a toggle
 *   "guest" — × the head count; a toggle
 *   "unit"  — × a quantity the customer sets; a stepper (`unitLabel`, `max`).
 *             `unitPlural` only where adding an "s" would be wrong — "2 kg",
 *             "2 staff".
 */

export const ADD_ON_GROUPS = [
  { id: "cake", title: "Cake & candles", hint: "Ordered fresh, delivered with the boxes." },
  { id: "decor", title: "Decor", hint: "Set up before guests arrive, cleared after." },
  { id: "gifting", title: "Gifting", hint: "Hand these out as people leave." },
  { id: "rituals", title: "Rituals & ceremony", hint: "Prepared to order by the kitchen." },
  { id: "festive", title: "Christmas & New Year", hint: "Only while the season lasts." },
  { id: "service", title: "Service & essentials", hint: "Available for every occasion." },
];

const CELEBRATORY = [
  "Birthday Party",
  "Anniversary",
  "Baby Shower",
  "New Year",
  "Christmas",
  "Get-together",
  "House Party",
  "Kitty Party",
  "Farewell",
];

export const ADD_ONS = [
  // ── Cake & candles ───────────────────────────────────────
  {
    id: "cake-eggless",
    group: "cake",
    icon: "🎂",
    name: "Eggless celebration cake",
    desc: "Fresh cream, written on in your words. Chocolate, butterscotch or red velvet.",
    price: 650,
    unit: "unit",
    unitLabel: "kg",
    unitPlural: "kg",
    max: 10,
    occasions: CELEBRATORY,
  },
  {
    id: "candles",
    group: "cake",
    icon: "🕯️",
    name: "Candles & cake knife",
    desc: "Numeral or taper candles, a knife and plates for the cutting.",
    price: 120,
    unit: "flat",
    occasions: CELEBRATORY,
  },
  {
    id: "cake-boxes",
    group: "cake",
    icon: "🍰",
    name: "Individual cake slices",
    desc: "One boxed slice per guest instead of a cake to cut — no queue, no knife.",
    price: 45,
    unit: "guest",
    occasions: CELEBRATORY,
  },

  // ── Decor ────────────────────────────────────────────────
  {
    id: "balloon-arch",
    group: "decor",
    icon: "🎈",
    name: "Balloon arch",
    desc: "Two-tone arch over the serving table, in colours you pick.",
    price: 1800,
    unit: "flat",
    occasions: ["Birthday Party", "Baby Shower", "Anniversary", "New Year", "Get-together"],
  },
  {
    id: "name-banner",
    group: "decor",
    icon: "🪧",
    name: "Personalised name banner",
    desc: "Printed with the name and the date. Yours to keep.",
    price: 450,
    unit: "flat",
    occasions: ["Birthday Party", "Baby Shower", "Anniversary", "Farewell", "Housewarming"],
  },
  {
    id: "table-decor",
    group: "decor",
    icon: "💐",
    name: "Fresh flower table decor",
    desc: "Seasonal arrangements down the length of the buffet table.",
    price: 1500,
    unit: "flat",
    occasions: [
      "Wedding Function",
      "Anniversary",
      "Housewarming",
      "Pooja / Ceremony",
      "Festival",
      "Corporate Event",
    ],
  },
  {
    id: "festive-decor",
    group: "decor",
    icon: "✨",
    name: "Festive lighting & drapes",
    desc: "String lights and fabric around the serving area.",
    price: 2200,
    unit: "flat",
    occasions: ["Christmas", "New Year", "Festival", "Wedding Function", "Housewarming"],
  },
  {
    id: "welcome-board",
    group: "decor",
    icon: "🖼️",
    name: "Branded welcome board",
    desc: "Your logo or event name at the entrance, on an easel.",
    price: 900,
    unit: "flat",
    occasions: ["Corporate Event", "Wedding Function", "Farewell"],
  },

  // ── Gifting ──────────────────────────────────────────────
  {
    id: "return-gifts",
    group: "gifting",
    icon: "🎁",
    name: "Customised return gifts",
    desc: "A small boxed gift per guest, with a printed tag in your words.",
    price: 95,
    unit: "guest",
    occasions: [
      "Birthday Party",
      "Baby Shower",
      "Wedding Function",
      "Housewarming",
      "Anniversary",
      "Pooja / Ceremony",
      "Festival",
    ],
  },
  {
    id: "sweet-box",
    group: "gifting",
    icon: "🍬",
    name: "Sweet box per guest",
    desc: "Two pieces of mithai in a sealed box, to carry home.",
    price: 60,
    unit: "guest",
    occasions: [
      "Festival",
      "Pooja / Ceremony",
      "Housewarming",
      "Wedding Function",
      "Anniversary",
      "New Year",
    ],
  },
  {
    id: "corporate-hamper",
    group: "gifting",
    icon: "🧺",
    name: "Corporate gift hamper",
    desc: "Dry fruits, a candle and a card, co-branded with your logo.",
    price: 450,
    unit: "guest",
    occasions: ["Corporate Event", "Farewell", "New Year", "Christmas"],
  },

  // ── Rituals ──────────────────────────────────────────────
  {
    id: "puja-thali",
    group: "rituals",
    icon: "🪔",
    name: "Puja thali",
    desc: "Diya, incense, kumkum, flowers and a coconut, arranged and ready.",
    price: 550,
    unit: "flat",
    occasions: ["Pooja / Ceremony", "Housewarming", "Festival", "Wedding Function"],
  },
  {
    id: "prasad-boxes",
    group: "rituals",
    icon: "🙏",
    name: "Prasad boxes",
    desc: "Individually sealed prasad for every guest.",
    price: 35,
    unit: "guest",
    occasions: ["Pooja / Ceremony", "Festival", "Housewarming"],
  },

  // ── Christmas & New Year ─────────────────────────────────
  // Sample data for the two seasonal occasions, pending sign-off. Prices are
  // placeholders; the shape is what matters until the catalogue moves behind
  // an API.
  {
    id: "plum-cake",
    group: "festive",
    icon: "🍮",
    name: "Christmas plum cake",
    desc: "Rum-soaked fruit, baked a fortnight ahead. Sliced and boxed per guest.",
    price: 70,
    unit: "guest",
    occasions: ["Christmas"],
  },
  {
    id: "gingerbread",
    group: "festive",
    icon: "🍪",
    name: "Gingerbread cookie set",
    desc: "Three iced cookies in a window box, tied with twine.",
    price: 90,
    unit: "guest",
    occasions: ["Christmas"],
  },
  {
    id: "santa-caps",
    group: "festive",
    icon: "🎅",
    name: "Santa caps",
    desc: "One per guest, handed out with the boxes.",
    price: 40,
    unit: "guest",
    occasions: ["Christmas"],
  },
  {
    id: "christmas-tree",
    group: "festive",
    icon: "🎄",
    name: "Decorated tree & stockings",
    desc: "Five-foot tree, lights and stockings, set up beside the serving table.",
    price: 3200,
    unit: "flat",
    occasions: ["Christmas"],
  },
  {
    id: "secret-santa",
    group: "gifting",
    icon: "🎁",
    name: "Secret Santa wrapping",
    desc: "We wrap and number the gifts you send ahead, and run the draw.",
    price: 60,
    unit: "guest",
    occasions: ["Christmas", "Corporate Event"],
  },
  {
    id: "mulled-punch",
    group: "festive",
    icon: "☕",
    name: "Hot spiced punch",
    desc: "Non-alcoholic mulled apple and cinnamon, kept warm in an urn.",
    price: 55,
    unit: "guest",
    occasions: ["Christmas", "New Year"],
  },
  {
    id: "party-poppers",
    group: "festive",
    icon: "🎉",
    name: "Poppers, horns & streamers",
    desc: "A party kit per guest for the countdown.",
    price: 50,
    unit: "guest",
    occasions: ["New Year"],
  },
  {
    id: "countdown-booth",
    group: "decor",
    icon: "📸",
    name: "Countdown photo booth",
    desc: "Backdrop, props and a ring light. Two hours, attendant included.",
    price: 4500,
    unit: "flat",
    occasions: ["New Year", "Birthday Party", "Corporate Event"],
  },
  {
    id: "sparklers",
    group: "decor",
    icon: "🎇",
    name: "Midnight sparkler set",
    desc: "Handheld sparklers and a safe lighting station, with a steward.",
    price: 1400,
    unit: "flat",
    occasions: ["New Year", "Birthday Party"],
  },
  {
    id: "toast-mocktail",
    group: "service",
    icon: "🥂",
    name: "Midnight toast mocktail",
    desc: "Sparkling grape in a flute, poured and passed at the countdown.",
    price: 85,
    unit: "guest",
    occasions: ["New Year", "Anniversary", "Wedding Function"],
  },
  {
    id: "nye-dj",
    group: "service",
    icon: "🎧",
    name: "DJ & sound system",
    desc: "Four hours, speakers and a lighting bar. Requests taken on the night.",
    price: 12000,
    unit: "flat",
    occasions: ["New Year", "Christmas", "Wedding Function", "Corporate Event"],
  },
  {
    id: "calendar-gift",
    group: "gifting",
    icon: "🗓️",
    name: "New Year desk calendar",
    desc: "Personalised with your photo or logo. One per guest.",
    price: 130,
    unit: "guest",
    occasions: ["New Year", "Corporate Event"],
  },

  // ── Service & essentials ─────────────────────────────────
  {
    id: "serving-staff",
    group: "service",
    icon: "🧑‍🍳",
    name: "Serving staff",
    desc: "Uniformed server for four hours — handing out boxes, clearing up.",
    price: 900,
    unit: "unit",
    unitLabel: "staff",
    unitPlural: "staff",
    max: 12,
    occasions: "all",
  },
  {
    id: "water-bottles",
    group: "service",
    icon: "💧",
    name: "Sealed water bottles",
    desc: "500ml, one per guest, chilled on arrival.",
    price: 12,
    unit: "guest",
    occasions: "all",
  },
  {
    id: "welcome-drink",
    group: "service",
    icon: "🥤",
    name: "Welcome drink",
    desc: "Buttermilk, jaljeera or lemonade, served as guests arrive.",
    price: 35,
    unit: "guest",
    occasions: "all",
  },
  {
    id: "buffet-table",
    group: "service",
    icon: "🪑",
    name: "Buffet table & cloth",
    desc: "Six-foot trestle with a clean cloth, set up and taken away.",
    price: 700,
    unit: "unit",
    unitLabel: "table",
    max: 10,
    occasions: "all",
  },
];

/** The add-ons offered for one occasion, in catalogue order. */
export const addOnsForOccasion = (eventType) =>
  ADD_ONS.filter(
    (a) => a.occasions === "all" || (eventType && a.occasions.includes(eventType)),
  );

/**
 * What one picked line costs. `qty` is the stepper value for "unit" add-ons
 * and ignored for the other two, which are simply on or off.
 */
export const addOnLineTotal = (addOn, { guests = 0, qty = 1 } = {}) => {
  if (!addOn) return 0;
  if (addOn.unit === "guest") return addOn.price * (Number(guests) || 0);
  if (addOn.unit === "unit") return addOn.price * (Number(qty) || 0);
  return addOn.price;
};

/** "₹95 × 50 guests" — the maths, spelled out under each line. */
export const addOnRateLabel = (addOn, { guests = 0, qty = 1 } = {}) => {
  if (!addOn) return "";
  if (addOn.unit === "guest") return `₹${addOn.price} × ${guests} guests`;
  if (addOn.unit === "unit") {
    const n = Number(qty) || 0;
    const label = n === 1 ? addOn.unitLabel : addOn.unitPlural || `${addOn.unitLabel}s`;
    return `₹${addOn.price} × ${n} ${label}`;
  }
  return "One-off charge";
};
