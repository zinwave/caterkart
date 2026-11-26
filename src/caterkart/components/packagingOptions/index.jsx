import React from "react";
import { carrierSavingPerBox, CO_BRAND_PRICE, BIODEGRADABLE_PRICE } from "../../services/pricing";
import packStandard from "../../assets/figma/pack-standard.jpg";
import packBiodegradable from "../../assets/figma/pack-biodegradable.jpg";
import packCustomized from "../../assets/figma/pack-customized.jpg";
import packCarrier from "../../assets/figma/pack-carrier.jpg";
import checkIcon from "../../assets/figma/ic-check.svg";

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
 * Styled from Figma 1:2890 / 1:2907 (the /create-menu frame). This component
 * is also mounted by createSubscription, subscriptionDetails and
 * activeSubscription, so the new look lands on all four — intentionally: it
 * is one control and should not read differently per page. Its props are
 * unchanged, and the SCSS it used to carry is gone.
 */
const PackagingOptions = ({
  value = "plain",
  onChange,
  boxType = 3,
  label = "Packaging",
  className = "",
}) => {
  const carrierOff = carrierSavingPerBox(boxType);

  const OPTIONS = [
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
    },
    {
      id: "carrier",
      img: packCarrier,
      title: "Reusable carriers",
      tag: "Eco-friendly",
      price: carrierOff > 0 ? `−₹${carrierOff}/box` : null,
      desc: "Returnable carriers instead of disposables — lowers your per-box cost.",
    },
  ];

  return (
    <div className={`flex flex-col gap-2 ${className}`.trim()}>
      {label && (
        <span className="flex items-center gap-1 pb-4 text-[18px] font-bold uppercase leading-6 tracking-[0.9px] text-ck-signInk">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-ck-planOrange" />
          {label} (pick one)
        </span>
      )}
      {OPTIONS.map((o) => {
        const on = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange?.(o.id)}
            className={`flex w-full items-center gap-4 rounded-2xl p-4 text-left transition ${
              on
                ? "bg-ck-dlgTile shadow-[0_0_0_2px_#f97f1a,0_1px_2px_rgba(0,0,0,0.05)]"
                : "bg-white shadow-[0_1px_1px_rgba(0,0,0,0.05)] hover:bg-ck-dlgInfo"
            }`}
          >
            <span className="grid h-[72px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-[48px] bg-ck-cbTile">
              <img className="h-full w-full object-cover" src={o.img} alt="" loading="lazy" />
            </span>

            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-3 pb-0.5">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-base font-bold tracking-[-0.08px] text-ck-signInk">
                    {o.title}
                  </span>
                  {o.tag && (
                    <span className="shrink-0 rounded-full bg-ck-dlgWin px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.44px] text-ck-cbGreen">
                      {o.tag}
                    </span>
                  )}
                </span>
                {o.price ? (
                  <span className="shrink-0 text-sm font-bold tracking-[0.14px] text-ck-planOrange">
                    {o.price}
                  </span>
                ) : o.note ? (
                  <span className="shrink-0 text-xs font-semibold tracking-[0.24px] text-ck-dlgHint">
                    {o.note}
                  </span>
                ) : null}
              </span>
              <span className="block text-[13px] leading-[18px] text-ck-body">{o.desc}</span>
            </span>

            <span className="shrink-0 pl-2" aria-hidden="true">
              {on ? (
                <span className="grid h-6 w-6 place-items-center rounded-full bg-ck-planOrange shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
                  <img src={checkIcon} alt="" className="h-[8px] w-[11px]" />
                </span>
              ) : (
                <span className="block h-6 w-6 rounded-full border-2 border-ck-cbMute" />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default PackagingOptions;
