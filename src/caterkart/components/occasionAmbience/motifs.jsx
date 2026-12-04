import React from "react";

// =====================================================
// The occasion motifs that stand in the page gutters.
//
// Drawn inline rather than imported as assets: each is a handful of flat
// shapes, they must take brand colours from the same palette the page uses,
// and an <svg> scales into a gutter that is 84px wide at 1320px and 224px at
// 1600px without shipping four raster sizes.
//
// Every fill is a ck.* token via currentColor-free literals kept in one
// place below, so the motifs cannot drift away from the rest of the page.
// =====================================================

const C = {
  pine: "#1e8e3e", // ck.ocVeg
  pineDeep: "#17702f",
  trunk: "#954a00", // ck.rustDeep
  orange: "#fb7f1a", // ck.orange
  amber: "#e8873a", // ck.amber
  rust: "#b8480a", // ck.rust
  butter: "#fff1cc", // ck.butter
  peach: "#fbebe2", // ck.peach
  clay: "#ecddd2", // ck.clay
  accent: "#ffa96b", // ck.planAccent
  cream: "#fff8f5", // ck.cream
};

/** Christmas — a tiered pine with a star, baubles and a snow mound. */
export const TreeMotif = (props) => (
  <svg viewBox="0 0 120 170" fill="none" {...props}>
    <ellipse cx="60" cy="158" rx="46" ry="9" fill={C.clay} opacity="0.55" />
    <rect x="53" y="132" width="14" height="24" rx="3" fill={C.trunk} />
    <path d="M60 14 L88 60 H32 Z" fill={C.pine} />
    <path d="M60 46 L96 100 H24 Z" fill={C.pineDeep} />
    <path d="M60 80 L104 140 H16 Z" fill={C.pine} />
    {/* star */}
    <path
      d="M60 0 l4.6 9.6 10.4 1.5-7.5 7.4 1.8 10.5L60 24l-9.3 5 1.8-10.5-7.5-7.4 10.4-1.5z"
      fill={C.amber}
    />
    {/* baubles */}
    <circle cx="48" cy="54" r="4.5" fill={C.orange} />
    <circle cx="72" cy="88" r="5" fill={C.rust} />
    <circle cx="44" cy="120" r="5.5" fill={C.amber} />
    <circle cx="80" cy="126" r="4" fill={C.orange} />
    <circle cx="62" cy="106" r="3.5" fill={C.butter} />
  </svg>
);

/**
 * New Year — a firework at the moment it opens.
 *
 * The first attempt was a rocket standing on the ground, which read as a
 * toy on a shelf. A burst mid-air is what people picture at midnight, and
 * it pairs with the embers lifting through the gutter behind it.
 */
export const FirecrackerMotif = (props) => (
  <svg viewBox="0 0 120 170" fill="none" {...props}>
    {/* outer rays */}
    <g stroke={C.amber} strokeWidth="3.5" strokeLinecap="round" opacity="0.85">
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
        <path key={deg} d="M60 64 V22" transform={`rotate(${deg} 60 64)`} />
      ))}
    </g>
    {/* inner rays, offset so the burst reads as two shells */}
    <g stroke={C.orange} strokeWidth="4" strokeLinecap="round">
      {[15, 75, 135, 195, 255, 315].map((deg) => (
        <path key={deg} d="M60 64 V36" transform={`rotate(${deg} 60 64)`} />
      ))}
    </g>
    {/* spark tips */}
    {[0, 60, 120, 180, 240, 300].map((deg, i) => (
      <circle key={deg} cx="60" cy="20" r={i % 2 ? 3 : 4}
        fill={i % 2 ? C.butter : C.orange} transform={`rotate(${deg} 60 64)`} />
    ))}
    <circle cx="60" cy="64" r="9" fill={C.butter} />
    <circle cx="60" cy="64" r="4.5" fill={C.orange} />
    {/* the trail it came up on */}
    <path d="M60 86 q-5 28 2 52" stroke={C.accent} strokeWidth="3" strokeLinecap="round"
      strokeDasharray="7 9" fill="none" opacity="0.9" />
    <circle cx="63" cy="142" r="3.5" fill={C.amber} />
    <ellipse cx="60" cy="158" rx="30" ry="7" fill={C.clay} opacity="0.45" />
  </svg>
);

/** Birthday — a two-tier cake with lit candles. */
export const CakeMotif = (props) => (
  <svg viewBox="0 0 120 170" fill="none" {...props}>
    <ellipse cx="60" cy="158" rx="46" ry="9" fill={C.clay} opacity="0.55" />
    {/* candles */}
    {[40, 60, 80].map((x, i) => (
      <g key={x}>
        <rect x={x - 3} y={34 + i % 2 * 4} width="6" height="26" rx="3" fill={i === 1 ? C.orange : C.accent} />
        <path
          d={`M${x} ${24 + (i % 2) * 4} c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z`}
          fill={C.amber}
        />
        <path
          d={`M${x} ${31 + (i % 2) * 4} c2 2.5 3 4 3 5.5a3 3 0 0 1-6 0c0-1.5 1-3 3-5.5z`}
          fill={C.butter}
        />
      </g>
    ))}
    {/* top tier */}
    <rect x="34" y="62" width="52" height="34" rx="6" fill={C.peach} stroke={C.rust} strokeWidth="2.5" />
    <path d="M34 72 q8 7 13 0 q5 7 13 0 q8 7 13 0 q5 7 13 0 v-4 a6 6 0 0 0-6-6H40a6 6 0 0 0-6 6z" fill={C.orange} />
    {/* bottom tier */}
    <rect x="18" y="96" width="84" height="44" rx="7" fill={C.cream} stroke={C.rust} strokeWidth="2.5" />
    <path d="M18 108 q9 8 15 0 q6 8 15 0 q9 8 15 0 q6 8 15 0 q9 8 15 0 v-5 a7 7 0 0 0-7-7H25a7 7 0 0 0-7 7z" fill={C.accent} />
    {/* plate */}
    <rect x="10" y="140" width="100" height="9" rx="4.5" fill={C.clay} />
    {/* sprinkles */}
    <circle cx="36" cy="124" r="2.5" fill={C.orange} />
    <circle cx="58" cy="130" r="2.5" fill={C.amber} />
    <circle cx="80" cy="122" r="2.5" fill={C.rust} />
  </svg>
);

/* ── A shared ground shadow, so every motif stands on the same floor. ── */
const Ground = ({ rx = 44 }) => (
  <ellipse cx="60" cy="158" rx={rx} ry="9" fill={C.clay} opacity="0.55" />
);

/** House Party — a little house under a string of lights. */
export const HouseMotif = (props) => (
  <svg viewBox="0 0 120 170" fill="none" {...props}>
    <Ground />
    <path d="M8 36 q52 26 104 0" stroke={C.clay} strokeWidth="2.5" fill="none" />
    {[16, 38, 60, 82, 104].map((x, i) => (
      <circle key={x} cx={x} cy={i === 2 ? 49 : i % 2 ? 46 : 41} r="4"
        fill={[C.orange, C.amber, C.butter, C.accent, C.rust][i]} />
    ))}
    <path d="M60 62 L104 96 H16 Z" fill={C.rust} />
    <rect x="26" y="96" width="68" height="56" rx="5" fill={C.cream} stroke={C.rust} strokeWidth="2.5" />
    <rect x="50" y="118" width="20" height="34" rx="3" fill={C.orange} />
    <rect x="33" y="108" width="14" height="14" rx="2.5" fill={C.butter} stroke={C.rust} strokeWidth="2" />
    <rect x="73" y="108" width="14" height="14" rx="2.5" fill={C.butter} stroke={C.rust} strokeWidth="2" />
  </svg>
);

/** Corporate Event — a presentation board with a rising bar chart. */
export const CorporateMotif = (props) => (
  <svg viewBox="0 0 120 170" fill="none" {...props}>
    <Ground rx={38} />
    <rect x="18" y="26" width="84" height="64" rx="6" fill={C.cream} stroke={C.rust} strokeWidth="2.5" />
    <rect x="30" y="62" width="13" height="18" rx="2" fill={C.accent} />
    <rect x="49" y="50" width="13" height="30" rx="2" fill={C.orange} />
    <rect x="68" y="38" width="13" height="42" rx="2" fill={C.rust} />
    <path d="M60 90 v34" stroke={C.rust} strokeWidth="4" strokeLinecap="round" />
    <path d="M34 150 L60 124 L86 150" stroke={C.rust} strokeWidth="4" strokeLinecap="round" fill="none" />
    <rect x="16" y="132" width="26" height="18" rx="3" fill={C.amber} />
  </svg>
);

/**
 * Kitty Party — a teapot mid-pour over a cup, with steam.
 *
 * The first version was a pot sitting next to a cup, which read as
 * kitchenware. The pour is what makes it an afternoon with friends.
 */
export const TeapotMotif = (props) => (
  <svg viewBox="0 0 120 170" fill="none" {...props}>
    <Ground rx={48} />
    {/* steam */}
    <g stroke={C.clay} strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.9">
      <path d="M34 36 q7-9 0-18" />
      <path d="M48 30 q7-10 0-20" />
    </g>
    {/* lid + knob */}
    <circle cx="42" cy="48" r="4" fill={C.rust} />
    <ellipse cx="42" cy="58" rx="24" ry="6" fill={C.orange} />
    {/* body, tipped toward the cup */}
    <path d="M20 60 h44 a7 7 0 0 1 7 7 v10 a26 26 0 0 1-26 26h-6a26 26 0 0 1-26-26V67a7 7 0 0 1 7-7z" fill={C.peach} stroke={C.rust} strokeWidth="2.5" />
    {/* handle */}
    <path d="M18 70 q-13 5-7 19 q3 7 10 6" stroke={C.rust} strokeWidth="4" fill="none" strokeLinecap="round" />
    {/* spout, angled down-right */}
    <path d="M70 70 q16 2 20 16" stroke={C.rust} strokeWidth="6" fill="none" strokeLinecap="round" />
    {/* the pour */}
    <path d="M90 90 q3 14 1 24" stroke={C.amber} strokeWidth="4" fill="none" strokeLinecap="round" />
    {/* cup + saucer */}
    <path d="M70 118 h40 v10a20 20 0 0 1-20 20h0a20 20 0 0 1-20-20z" fill={C.cream} stroke={C.rust} strokeWidth="2.5" />
    <ellipse cx="90" cy="118" rx="20" ry="5" fill={C.amber} />
    <path d="M110 124 q10 3 6 12 q-2 5-7 4" stroke={C.rust} strokeWidth="3.5" fill="none" strokeLinecap="round" />
    <rect x="62" y="148" width="56" height="6" rx="3" fill={C.clay} />
  </svg>
);

/** Wedding Function — two rings under a garland. */
export const WeddingMotif = (props) => (
  <svg viewBox="0 0 120 170" fill="none" {...props}>
    <Ground />
    <path d="M10 30 q50 30 100 0" stroke={C.pine} strokeWidth="3" fill="none" />
    {[22, 42, 60, 78, 98].map((x, i) => (
      <circle key={x} cx={x} cy={i === 2 ? 45 : i % 2 ? 40 : 35} r="5"
        fill={[C.orange, C.butter, C.amber, C.butter, C.orange][i]} />
    ))}
    <circle cx="46" cy="104" r="26" stroke={C.amber} strokeWidth="7" fill="none" />
    <circle cx="76" cy="112" r="22" stroke={C.orange} strokeWidth="7" fill="none" />
    <path d="M46 70 l5 10 11 1.6-8 7.8 1.9 11L46 95l-9.9 5.4 1.9-11-8-7.8 11-1.6z" fill={C.butter} />
  </svg>
);

/** Housewarming — a lit diya on a step. */
export const DiyaMotif = (props) => (
  <svg viewBox="0 0 120 170" fill="none" {...props}>
    <Ground />
    <g opacity="0.5">
      <circle cx="60" cy="86" r="34" fill={C.butter} />
    </g>
    <path d="M60 52 c9 13 13 21 13 28a13 13 0 0 1-26 0c0-7 4-15 13-28z" fill={C.orange} />
    <path d="M60 70 c4.5 7 6.5 11 6.5 14.5a6.5 6.5 0 0 1-13 0c0-3.5 2-7.5 6.5-14.5z" fill={C.butter} />
    <path d="M20 110 h80 q-6 28-40 28 t-40-28z" fill={C.rust} />
    <ellipse cx="60" cy="110" rx="40" ry="8" fill={C.amber} />
    <rect x="30" y="142" width="60" height="8" rx="4" fill={C.clay} />
  </svg>
);

/** Anniversary — two glasses meeting over a heart. */
export const AnniversaryMotif = (props) => (
  <svg viewBox="0 0 120 170" fill="none" {...props}>
    <Ground />
    <path d="M60 46 c-7-11-26-9-26 6 0 12 16 20 26 30 10-10 26-18 26-30 0-15-19-17-26-6z" fill={C.rust} />
    <path d="M26 92 h30 l-8 26a7 7 0 0 1-14 0z" fill={C.peach} stroke={C.rust} strokeWidth="2.5" />
    <path d="M64 92 h30 l-8 26a7 7 0 0 1-14 0z" fill={C.peach} stroke={C.rust} strokeWidth="2.5" />
    <path d="M41 124 v22" stroke={C.rust} strokeWidth="3.5" strokeLinecap="round" />
    <path d="M79 124 v22" stroke={C.rust} strokeWidth="3.5" strokeLinecap="round" />
    <rect x="28" y="146" width="26" height="5" rx="2.5" fill={C.clay} />
    <rect x="66" y="146" width="26" height="5" rx="2.5" fill={C.clay} />
    <circle cx="41" cy="104" r="4" fill={C.orange} />
    <circle cx="79" cy="104" r="4" fill={C.amber} />
  </svg>
);

/** Baby Shower — a rattle with a bow and balloons. */
export const BabyMotif = (props) => (
  <svg viewBox="0 0 120 170" fill="none" {...props}>
    <Ground rx={34} />
    <path d="M36 30 q6 18 16 26" stroke={C.clay} strokeWidth="2" fill="none" />
    <path d="M86 26 q-8 20-18 28" stroke={C.clay} strokeWidth="2" fill="none" />
    <ellipse cx="34" cy="24" rx="14" ry="17" fill={C.accent} />
    <ellipse cx="88" cy="20" rx="12" ry="15" fill={C.butter} />
    <circle cx="60" cy="86" r="30" fill={C.peach} stroke={C.rust} strokeWidth="2.5" />
    <circle cx="50" cy="80" r="5" fill={C.orange} />
    <circle cx="70" cy="80" r="5" fill={C.orange} />
    <path d="M48 98 q12 10 24 0" stroke={C.rust} strokeWidth="3" fill="none" strokeLinecap="round" />
    <rect x="54" y="116" width="12" height="26" rx="6" fill={C.amber} />
    <rect x="44" y="140" width="32" height="10" rx="5" fill={C.rust} />
  </svg>
);

/** Festival — a row of lamps under bunting. */
export const FestivalMotif = (props) => (
  <svg viewBox="0 0 120 170" fill="none" {...props}>
    <Ground />
    <path d="M6 24 q54 26 108 0" stroke={C.clay} strokeWidth="2.5" fill="none" />
    {[18, 40, 62, 84, 104].map((x, i) => (
      <path key={x} d={`M${x} ${i % 2 ? 34 : 30} l9 0 -4.5 14z`}
        fill={[C.orange, C.amber, C.rust, C.accent, C.orange][i]} />
    ))}
    {[32, 60, 88].map((x, i) => (
      <g key={x}>
        <path d={`M${x} ${72 + i % 2 * 6} c6 9 9 14 9 19a9 9 0 0 1-18 0c0-5 3-10 9-19z`} fill={C.orange} />
        <path d={`M${x - 20} ${100 + (i % 2) * 6} h40 q-3 16-20 16 t-20-16z`} fill={C.rust} />
        <ellipse cx={x} cy={100 + (i % 2) * 6} rx="20" ry="4.5" fill={C.amber} />
      </g>
    ))}
  </svg>
);

/**
 * Pooja / Ceremony — an aarti thali: lit diya, flowers and incense.
 *
 * Replaced a bare kalash, which at gutter size was just an urn shape and
 * could have been anything. A thali with a flame on it is unmistakable.
 */
export const PoojaMotif = (props) => (
  <svg viewBox="0 0 120 170" fill="none" {...props}>
    <Ground rx={46} />
    {/* incense smoke */}
    <path d="M90 76 q8-12 0-22 q-8-10 2-20" stroke={C.clay} strokeWidth="2.5" fill="none" strokeLinecap="round" />
    <path d="M88 86 v-12" stroke={C.rust} strokeWidth="2.5" strokeLinecap="round" />
    {/* glow behind the flame */}
    <circle cx="48" cy="84" r="24" fill={C.butter} opacity="0.55" />
    {/* diya flame */}
    <path d="M48 58 c7 10 10 16 10 21a10 10 0 0 1-20 0c0-5 3-11 10-21z" fill={C.orange} />
    <path d="M48 72 c3.5 5 5 8 5 10.5a5 5 0 0 1-10 0c0-2.5 1.5-5.5 5-10.5z" fill={C.butter} />
    {/* diya bowl */}
    <path d="M28 92 h40 q-4 16-20 16 t-20-16z" fill={C.rust} />
    <ellipse cx="48" cy="92" rx="20" ry="4.5" fill={C.amber} />
    {/* thali */}
    <ellipse cx="60" cy="126" rx="50" ry="16" fill={C.amber} />
    <ellipse cx="60" cy="122" rx="50" ry="16" fill={C.butter} stroke={C.rust} strokeWidth="2.5" />
    {/* petals on the thali */}
    <circle cx="86" cy="120" r="5.5" fill={C.orange} />
    <circle cx="96" cy="126" r="4" fill={C.rust} />
    <circle cx="30" cy="124" r="5" fill={C.accent} />
    <circle cx="20" cy="119" r="3.5" fill={C.orange} />
    <circle cx="66" cy="128" r="4" fill={C.pine} />
  </svg>
);

/** Farewell — a bouquet wrapped in paper. */
export const FarewellMotif = (props) => (
  <svg viewBox="0 0 120 170" fill="none" {...props}>
    <Ground rx={34} />
    <path d="M60 96 L40 40" stroke={C.pine} strokeWidth="3.5" strokeLinecap="round" />
    <path d="M60 96 L60 32" stroke={C.pine} strokeWidth="3.5" strokeLinecap="round" />
    <path d="M60 96 L82 42" stroke={C.pine} strokeWidth="3.5" strokeLinecap="round" />
    <circle cx="40" cy="36" r="13" fill={C.orange} />
    <circle cx="60" cy="28" r="14" fill={C.rust} />
    <circle cx="82" cy="38" r="12" fill={C.amber} />
    <circle cx="40" cy="36" r="5" fill={C.butter} />
    <circle cx="60" cy="28" r="5" fill={C.butter} />
    <circle cx="82" cy="38" r="4.5" fill={C.butter} />
    <path d="M38 94 h44 l-12 52H50z" fill={C.cream} stroke={C.rust} strokeWidth="2.5" />
    <rect x="40" y="110" width="40" height="8" rx="4" fill={C.accent} />
  </svg>
);

/**
 * Get-together — a laid table: one shared bowl, plates set around it.
 *
 * A single floating platter read as "a dish". Several covers around one
 * bowl is what a get-together actually looks like from above.
 */
export const PlatterMotif = (props) => (
  <svg viewBox="0 0 120 170" fill="none" {...props}>
    <Ground rx={50} />
    <path d="M6 22 q54 24 108 0" stroke={C.clay} strokeWidth="2.5" fill="none" />
    {[20, 42, 64, 86, 104].map((x, i) => (
      <path key={x} d={`M${x - 7} ${i % 2 ? 28 : 24} h14 l-7 13z`}
        fill={[C.orange, C.butter, C.amber, C.accent, C.rust][i]} />
    ))}

    {/* table */}
    <ellipse cx="60" cy="112" rx="54" ry="26" fill={C.cream} stroke={C.rust} strokeWidth="2.5" />
    {/* place settings around it */}
    {[
      { cx: 24, cy: 108, r: 9 },
      { cx: 60, cy: 92, r: 8 },
      { cx: 96, cy: 108, r: 9 },
      { cx: 42, cy: 128, r: 8 },
      { cx: 78, cy: 128, r: 8 },
    ].map((p) => (
      <g key={`${p.cx}-${p.cy}`}>
        <circle cx={p.cx} cy={p.cy} r={p.r} fill={C.peach} stroke={C.rust} strokeWidth="1.8" />
        <circle cx={p.cx} cy={p.cy} r={p.r - 4} fill={C.clay} />
      </g>
    ))}
    {/* the shared bowl in the middle */}
    <ellipse cx="60" cy="112" rx="17" ry="8" fill={C.amber} />
    <path d="M43 112 h34 q-3 13-17 13 t-17-13z" fill={C.rust} />
    <circle cx="54" cy="109" r="3" fill={C.orange} />
    <circle cx="64" cy="110" r="3" fill={C.butter} />
    {/* table leg */}
    <path d="M52 136 h16 l4 18H48z" fill={C.clay} />
  </svg>
);
