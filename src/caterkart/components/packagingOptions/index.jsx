import React from "react";
import { carrierSavingPerBox, CO_BRAND_PRICE, BIODEGRADABLE_PRICE } from "../../services/pricing";
// The real product renders, not stock photography: the black
// compartment box we actually ship, the bagasse tray, the branded
// sleeve mock-up and the returnable carrier.
import packStandard from "../../assets/box3.png";
import packBiodegradable from "../../assets/biodegradable.png";
import packCustomized from "../../assets/cobrand3.png";
import packCarrier from "../../assets/carrier.png";
import tickRadio from "../../assets/figma/ic-tick-radio.svg";

/**
 * PackagingOptions — shared, controlled packaging chooser used across the
 * CaterBox order and subscription flows. The options are mutually exclusive
 * (a single value), so eco, co-branded and reusable choices can never be
 * picked together.
 *
 * value:    "plain" | "biodegradable" | "cobrand" | "carrier"
 * onChange: (next) => void
 * boxType:  used to show the carrier saving for that box size
 *
 * The four thumbnails are the frame's own photographs (Figma 1:2893 / 1:2909
 * / 1:2926 / 1:2940), and the tick is its own glyph. These replaced the
 * per-box-size renders (box3/5/8, cobrand3/5/8) that the old design swapped
 * by `boxType` — the frame shows one photo per option, whatever the size.
 *
 * Styled from Figma 143:3306 ("Section 2: Packaging (pick one)"), which
 * tightens the earlier 1:2890 treatment: a 56px square-ish thumbnail instead
 * of a 72px circle, selection carried by a 1px orange edge rather than a 2px
 * ring, and a radio on the right where the tick used to be — so the four rows
 * read as one radio group and not four independent buttons.
 *
 * This component is also mounted by createSubscription, subscriptionDetails
 * and activeSubscription, so the new look lands on all four — intentionally:
 * it is one control and should not read differently per page. Its props are
 * unchanged.
 */
/**
 * The four packaging choices, built once.
 *
 * Exported because the mobile flow splits them across three surfaces — the
 * selected one in a summary card, all four in a bottom sheet, and the inline
 * list on desktop. They have to agree on titles, prices and which is included.
 */
export function packagingOptionList(boxType = 3) {
  const carrierOff = carrierSavingPerBox(boxType);
return [
  {
    id: "plain",
    img: packStandard,
    title: "Standard packaging",
    note: "Included",
    desc: "Individually sealed disposable boxes — included, no extra cost.",
  },
  {
    id: "biodegradable",
    img: packBiodegradable,
    title: "Biodegradable packaging",
    tag: "Eco-friendly",
    price: `+₹${BIODEGRADABLE_PRICE}/box`,
    desc: "Compostable, plant-based boxes & wooden cutlery — better for the planet.",
  },
  {
    id: "cobrand",
    img: packCustomized,
    title: "Customized packaging",
    price: `+₹${CO_BRAND_PRICE}/box`,
    desc: "Add your brand or event details to every box's sleeve.",
    // Nothing is designed at checkout — the sleeve artwork is agreed
    // afterwards, so say so here rather than let someone assume they have
    // just ordered something specific.
    followUp: "Our team will contact you to finalise the exact design.",
  },
  {
    id: "carrier",
    img: packCarrier,
    title: "Reusable carriers",
    tag: "Eco-friendly",
    // A saving, not a surcharge — the frame prints it in emerald, not orange.
    price: carrierOff > 0 ? `−₹${carrierOff}/box` : null,
    saving: true,
    desc: "Returnable carriers instead of disposables — lowers your per-box cost.",
  },
];
}

const PackagingOptions = ({
  value = "plain",
  onChange,
  boxType = 3,
  label = "Packaging",
  className = "",
}) => {
  const OPTIONS = packagingOptionList(boxType);

  return (
    <div className={`flex flex-col gap-4 ${className}`.trim()}>
      {label && (
        <span className="flex items-center gap-2 text-xs font-bold uppercase leading-4 tracking-[0.6px] text-neutral-800">
          <span className="h-2 w-2 shrink-0 rounded-full bg-ck-cbPick" />
          {label} (pick one)
        </span>
      )}

      <div className="flex flex-col gap-3" role="radiogroup" aria-label={`${label} options`}>
        {OPTIONS.map((o) => {
          const on = value === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange?.(o.id)}
              className={`flex w-full items-center justify-between gap-3 rounded-2xl border bg-white p-[15px] text-left transition ${
                on
                  ? "border-orange-400 shadow-[0_0_0_1px_rgba(254,215,170,0.5)]"
                  : "border-stone-200 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.05)] hover:border-orange-200"
              }`}
            >
              <span className="flex min-w-0 items-center gap-[14px]">
                <span className="block h-14 w-14 shrink-0 overflow-hidden rounded-xl">
                  <img className="h-full w-full object-contain" src={o.img} alt="" loading="lazy" />
                </span>

                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold leading-[21px] text-neutral-900">
                      {o.title}
                    </span>
                    {o.tag && (
                      <span className="shrink-0 rounded border border-emerald-200 bg-emerald-50 px-[9px] py-[3px] text-[9px] font-bold uppercase leading-[13.5px] tracking-[0.45px] text-emerald-700">
                        {o.tag}
                      </span>
                    )}
                  </span>
                  <span className="text-xs leading-[18px] text-neutral-500">{o.desc}</span>
                  {o.followUp && (
                    <span className="text-[11px] font-semibold leading-4 text-ck-ocInkOr">
                      {o.followUp}
                    </span>
                  )}
                </span>
              </span>

              <span className="flex shrink-0 items-center gap-3 pl-3">
                {o.price ? (
                  <span
                    className={`whitespace-nowrap text-xs font-bold leading-4 ${
                      o.saving ? "text-emerald-600" : "text-ck-cbPick"
                    }`}
                  >
                    {o.price}
                  </span>
                ) : o.note ? (
                  <span className="whitespace-nowrap text-xs font-medium leading-4 text-neutral-500">
                    {o.note}
                  </span>
                ) : null}

                {/* The radio itself. Filled-and-ticked when on, a hollow ring
                    otherwise — same 20px box either way, so the row does not
                    shift as the choice moves down the list. */}
                <span aria-hidden="true">
                  {on ? (
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-ck-cbPick">
                      <img src={tickRadio} alt="" className="h-[14px] w-[14px]" />
                    </span>
                  ) : (
                    <span className="block h-5 w-5 rounded-full border-2 border-stone-300" />
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default PackagingOptions;
