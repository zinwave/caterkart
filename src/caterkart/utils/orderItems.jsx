import React from "react";

/**
 * One reading of an order's line items, shared by every screen that shows them.
 *
 * The CaterBox menu builder emits a FLAT list: each diet track's combo, then
 * that track's add-ons, then the order-level packaging — all as sibling lines
 * (see CaterBoxFoodSelector). That is the right shape to bill from and the
 * wrong shape to read: a bottle of water sat at the same visual weight as the
 * box it belongs to, and the combo's actual contents were nowhere.
 *
 * These helpers turn that list into what a person expects — a box, with its
 * contents and extras beneath it — without changing what is billed. Every
 * screen reads from here so the checkout rail, the confirmation page and the
 * admin bill cannot drift apart.
 */

/**
 * Is this line vegetarian?
 *
 * Combos carry `veg` outright. Add-ons do not: they belong to a diet track and
 * inherit it, which is why a water bottle on the non-veg track must still show
 * a red mark — it is part of the non-veg box. Order-level packaging belongs to
 * no track and is not food at all, so it gets no mark (see `dietOf`).
 */
export function isVegItem(item) {
  if (typeof item?.veg === "boolean") return item.veg;
  if (item?.dietTrack) return item.dietTrack !== "nonveg";
  return true;
}

/**
 * "veg" | "nonveg" | null — null meaning "not a food line", so callers can tell
 * the difference between a vegetarian item and packaging, which previously
 * both fell through to a green dot.
 */
export function dietOf(item) {
  if (item?.isAddOn && !item?.dietTrack) return null; // packaging, cutlery, …
  return isVegItem(item) ? "veg" : "nonveg";
}

/**
 * Group the flat list into combos with their add-ons nested underneath.
 *
 * Add-ons are matched to their parent by `dietTrack`, which is the only link
 * the builder leaves behind. Anything that cannot be matched — order-level
 * packaging, or an add-on from a track whose combo is gone — stays a top-level
 * line rather than being silently dropped: it is still being charged for.
 *
 * Returns `[{ item, children, isGroup }]` in the original order.
 */
export function groupOrderItems(items = []) {
  const list = Array.isArray(items) ? items : [];
  const combos = list.filter((i) => !i?.isAddOn);
  const addOns = list.filter((i) => i?.isAddOn);

  const claimed = new Set();
  const groups = combos.map((item) => {
    const children = addOns.filter((a) => {
      if (!a.dietTrack || a.dietTrack !== item.dietTrack) return false;
      claimed.add(a);
      return true;
    });
    return { item, children, isGroup: true };
  });

  const orphans = addOns
    .filter((a) => !claimed.has(a))
    .map((item) => ({ item, children: [], isGroup: false }));

  return [...groups, ...orphans];
}

/**
 * The dishes inside a combo, as one short line of text.
 *
 * `comboItems` are the customised picks and `comboCommon` the things every box
 * of that combo includes. Shown together and truncated by the caller — this is
 * orientation ("what's in the box"), not an itemised list.
 */
export function comboContentsLabel(item) {
  const pick = (v) =>
    typeof v === "string" ? v : (v?.name ?? v?.label ?? v?.title ?? v?.option ?? "");
  const chosen = Array.isArray(item?.comboItems) ? item.comboItems.map(pick) : [];
  const common = Array.isArray(item?.comboCommon) ? item.comboCommon.map(pick) : [];
  return [...chosen, ...common].map((s) => String(s).trim()).filter(Boolean).join(" · ");
}

/**
 * The veg / non-veg mark, to FSSAI's convention: a dot inside a square outline,
 * green for vegetarian and red for non-vegetarian. Rendering a green mark on a
 * non-veg box is a labelling error, not a styling one, which is why this is one
 * component rather than a colour chosen per screen.
 *
 * `size` accommodates the denser rails; `onDark` lightens the square's edge so
 * it stays visible on the dark summary panels.
 */
export function DietMark({ veg, size = 16, onDark = false }) {
  const color = veg ? "bg-ck-ocVeg" : "bg-swiggy-red";
  const edge = veg ? "border-ck-ocVeg" : "border-swiggy-red";
  return (
    <span
      title={veg ? "Vegetarian" : "Non-vegetarian"}
      aria-label={veg ? "Vegetarian" : "Non-vegetarian"}
      role="img"
      className={`grid shrink-0 place-items-center rounded-[3px] border ${edge} ${
        onDark ? "bg-white/5" : "bg-white"
      }`}
      style={{ width: size, height: size }}
    >
      <span
        aria-hidden="true"
        className={`block rounded-full ${color}`}
        style={{ width: Math.round(size * 0.46), height: Math.round(size * 0.46) }}
      />
    </span>
  );
}

/** The orange plus used for a non-food add-on (packaging, cutlery). */
export function AddOnMark({ size = 16, tone = "light" }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-[3px] ${
        tone === "dark" ? "bg-ck-planOrange text-white" : "bg-ck-chipFoodBg text-ck-planOrange"
      }`}
      style={{ width: size, height: size }}
    >
      <svg
        width={Math.round(size * 0.56)}
        height={Math.round(size * 0.56)}
        viewBox="0 0 12 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      >
        <path d="M6 2v8M2 6h8" />
      </svg>
    </span>
  );
}

/** The mark for any line: diet mark for food, plus for packaging. */
export function ItemMark({ item, size = 16, onDark = false }) {
  const diet = dietOf(item);
  if (diet === null) return <AddOnMark size={size} tone={onDark ? "dark" : "light"} />;
  return <DietMark veg={diet === "veg"} size={size} onDark={onDark} />;
}
