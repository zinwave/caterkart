/**
 * What the home banner's conveyor carries, and what the headline says while
 * it carries it.
 *
 * One list per occasion, and the headline is driven by the SAME index, so the
 * two cannot drift: whatever is on the belt is what the words say. Adding an
 * occasion is adding an entry here — nothing in Home.tsx needs to change.
 *
 * ── Adding the real artwork ──
 * The Christmas and New Year illustrations live in Figma (439:171, 439:194,
 * 439:253, 439:230, 439:270, 437:2 and 439:67, 439:86, 439:104, 439:126,
 * 439:141, 439:152). They are 500x500 multi-vector frames, and the Figma MCP
 * times out trying to serialise them, so they could not be pulled in
 * automatically. Export each as SVG into `src/assets/home2/belt/`, import it
 * here, and replace the placeholder array for that occasion. Nothing else
 * has to change — the belt and the headline read from this file.
 */
export type BeltOccasion = {
  /** What the headline says: "Order for <label>". */
  label: string;
  /** The illustrations that ride the belt while that label is showing. */
  items: string[];
};

/**
 * Empty `items` on purpose. The only art to hand was the four generic dish
 * PHOTOGRAPHS from the old mobile hero, and on a flat orange band they read
 * as floating photo tiles rather than things standing on a table — worse
 * than an unadorned belt. The belt runs either way; fill these in and the
 * illustrations start riding it.
 */
export const BANNER_BELT: BeltOccasion[] = [
  { label: 'Any Occasion', items: [] },
  { label: 'Christmas', items: [] },
  { label: 'New Year', items: [] },
  { label: 'Birthday', items: [] },
  { label: 'House Party', items: [] },
];

/** How long each occasion holds the belt and the headline. */
export const BELT_DWELL_MS = 5600;
