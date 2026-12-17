import xmasPlumCake from '../assets/home2/belt/xmas-plum-cake.svg';
import xmasGingerbread from '../assets/home2/belt/xmas-gingerbread.svg';
import xmasCupcake from '../assets/home2/belt/xmas-cupcake.svg';
import xmasYuleLog from '../assets/home2/belt/xmas-yule-log.svg';
import xmasCandyCane from '../assets/home2/belt/xmas-candy-cane.svg';
import xmasPudding from '../assets/home2/belt/xmas-pudding.svg';

import nyCake from '../assets/home2/belt/ny-celebration-cake.svg';
import nyPizza from '../assets/home2/belt/ny-pizza.svg';
import nyBurger from '../assets/home2/belt/ny-burger.svg';
import nyDonut from '../assets/home2/belt/ny-donut.svg';
import nyCupcake from '../assets/home2/belt/ny-cupcake.svg';
import nyPlatter from '../assets/home2/belt/ny-dessert-platter.svg';

/**
 * What the home banner's conveyor carries, and what the headline says while
 * it carries it.
 *
 * One list per occasion, and the headline reads the SAME index of the SAME
 * array, so the two cannot drift: whatever is on the belt is what the words
 * say. Adding an occasion is adding an entry here — nothing in Home.tsx
 * changes.
 *
 * Art is from Figma: Christmas 439:171 / 439:194 / 439:253 / 439:230 /
 * 439:270 / 437:2, New Year 439:67 / 439:86 / 439:104 / 439:126 / 439:141 /
 * 439:152, each exported as a flat SVG.
 */
export type BeltOccasion = {
  /** What the headline says: "Order for <label>". */
  label: string;
  /** The illustrations that ride the belt while that label is showing. */
  items: string[];
};

const CHRISTMAS = [
  xmasPlumCake,
  xmasGingerbread,
  xmasCupcake,
  xmasYuleLog,
  xmasCandyCane,
  xmasPudding,
];

const NEW_YEAR = [nyCake, nyPizza, nyBurger, nyDonut, nyCupcake, nyPlatter];

/**
 * "Any Occasion" opens on a mix of both sets — it is the general claim, so a
 * belt of only Christmas puddings under it would be a smaller promise than
 * the words make. The themed entries carry only their own.
 */
export const BANNER_BELT: BeltOccasion[] = [
  {
    label: 'Any Occasion',
    items: [nyCake, xmasPlumCake, nyBurger, xmasGingerbread, nyDonut, xmasCupcake],
  },
  { label: 'Christmas', items: CHRISTMAS },
  { label: 'New Year', items: NEW_YEAR },
];

/**
 * How long the conveyor takes to travel one full pass of every occasion.
 *
 * The headline is derived from the belt's own animation clock rather than a
 * separate timer, so this is the ONLY duration in play — the words cannot
 * drift out of step with the items no matter how long the tab has been open
 * or how often it was backgrounded.
 */
export const BELT_CYCLE_MS = 30000;

/** Each occasion's block gets an equal share of the pass. */
export const BELT_SLICE_MS = BELT_CYCLE_MS / BANNER_BELT.length;
