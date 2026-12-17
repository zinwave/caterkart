/** @type {import('tailwindcss').Config} */
// =====================================================
// CaterKart theme — aligned to Swiggy MCP Builders Club
// design tokens (extracted from mcp.swiggy.com/builders).
// Brand orange #FF5200, navy ink #0A2540, Gilroy/Plus Jakarta.
// =====================================================
export default {
  /**
   * `jsx` and `js` matter here, not just `ts`/`tsx`.
   *
   * The CaterBox half of the app (src/caterkart/**) is plain JSX carried over
   * from the original app. While this glob covered only {ts,tsx}, Tailwind
   * never saw those files, so every utility class in them was purged from the
   * build — the markup referenced classes that did not exist in the CSS. Those
   * pages looked almost right only because they also carry hand-written SCSS.
   */
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        // === Swiggy brand ===
        swiggy: {
          orange: '#FF5200',  // primary
          DEFAULT: '#FF5200',
          dark: '#E04800',     // hover / active
          green: '#1BA672',    // positive
          red: '#FA3C5A',      // negative
          mart: '#7E3FBF',     // Instamart accent
        },
        // === Cater accent (warm secondary) ===
        cater: {
          50:  '#FFF6EE',
          100: '#FFE6D0',
          500: '#FF5200',
          600: '#E04800',
          coral: '#FF7A45',   // matches MCP hero second stop
          peach: '#FFB088',   // matches MCP hero third stop
        },
        // === Ink (text) — navy-leaning per MCP ===
        ink: {
          primary:   '#0A2540',
          secondary: '#425466',
          tertiary:  '#6B7C93',
          disabled:  '#99A5B4',
          inverse:   '#F6F9FC',
        },
        // === Surfaces & borders ===
        surface: {
          primary:   '#FFFFFF',
          secondary: '#F6F9FC',
          tertiary:  '#EDF0F4',
          elevated:  '#FFFFFF',
        },
        line: {
          default: '#E3E8EE',
          subtle:  '#EDF0F4',
        },
        /**
         * === Home palette, taken from Figma ===
         *
         * The landing page is designed in a warmer orange than the Swiggy
         * brand colour above (#fb7f1a vs #FF5200) on a cream ground, and the
         * two are deliberately different: the Swiggy orange marks what is
         * genuinely Swiggy's, and this one is CaterKart's own surface.
         *
         * Named here rather than inlined as arbitrary hex across the page, so
         * a redesign changes one file. Values are exact from the Figma frames
         * (desktop 1:2, mobile 1:342).
         */
        ck: {
          orange:     '#fb7f1a',  // primary action, hero ground
          orangeDeep: '#f4730b',  // hero gradient end
          // The flat ground of the hero banner illustration. Sampled from the
          // artwork itself (it is uniform to within a channel across the whole
          // empty upper area), so the colour can carry on above the image and
          // the seam is invisible at any viewport width.
          hbOrange:   '#f78b34',
          orangeLift: '#ff8c2b',  // track-banner gradient end
          rust:       '#b8480a',  // section eyebrows
          ink:        '#221a15',  // headings
          inkSoft:    '#2f2c2a',  // subheadings, track banner text
          inkMobile:  '#1f1915',  // mobile headings (Figma uses a hair darker)
          body:       '#574236',  // body copy
          espresso:   '#372f29',  // dark card + footer ground
          mocha:      '#685c53',  // dark-card chips and tags
          cream:      '#fff8f5',  // desktop page ground
          creamWarm:  '#fff8f2',  // mobile page ground
          peach:      '#fbebe2',  // peach cards and panels
          peachDeep:  '#f5e5dc',  // icon circles, light chips
          peachPale:  '#fff1e9',  // card header icon circle
          blush:      '#feeee5',  // pill text on orange
          butter:     '#fff1cc',  // BUFFET chip

          // Meal-box configurator (Figma 1:962 / 1:1475). A slightly
          // different warm set from the landing page — same family, but the
          // frames do not reuse the exact hexes, so they are listed rather
          // than approximated to the nearest landing-page token.
          panel:      '#362f2b',  // order summary, selected occasion chip
          chipIdle:   '#f8ebe4',  // unselected chip, CTA label on dark
          clay:       '#ecddd2',  // subscription card, selected meal card
          inkDeep:    '#201a16',  // page H1 and field labels
          amber:      '#e8873a',  // step-number badge
          rustDeep:   '#954a00',  // "STEP 1 OF 6"
          cream2:     '#fbeee7',  // sidebar heading on dark
          mealOn:     '#f3e6df',  // chosen meal row (Figma 1:1568)
          mealRing:   '#ede0d9',  // its empty radio on the rows beside it
          mute:       '#d1c4bd',  // sidebar row labels on dark

          // Plan the get-together — /create (Figma 1:2015). The planning
          // steps share the sign-in frame's orange (#f97f1a) rather than the
          // landing page's #fb7f1a, and add a dark panel a shade warmer than
          // ck.espresso.
          planInk:     '#3a2f2a',  // H1 ink, and the ground of the guest panel
          planOrange:  '#f97f1a',  // headline accent + primary action
          planWell:    '#faf2ee',  // text-input fill (at 60%)
          planSunken:  '#332924',  // empty-state well inside the dark panel
          planOnDark:  '#d6d3d1',  // body copy on the dark panel
          planMeta:    '#a8a29e',  // 12px status note on the dark panel
          planAccent:  '#ffa96b',  // "+ Add your first guest" on dark

          // The three promise chips under the H1. Each is its own hue, so
          // they are listed as pairs rather than pulled from Tailwind's
          // default orange/green/blue ramps, which do not match the frame.
          chipFoodBg:  '#fff0e6', chipFood:  '#f97f1a',
          chipMoveBg:  '#edf8f1', chipMove:  '#1f874c',
          chipSplitBg: '#eef5fc', chipSplit: '#2a75c7',

          // "Invite a guest" dialog (Figma 1:2648). Warmer and lighter than
          // the page behind it, so the card reads as lifted off the cream.
          dlgLine:   '#f0e5df',  // header rule + info-card border
          dlgTile:   '#fbe9e0',  // the 48px icon tile
          dlgMute:   '#7a6f68',  // subtitle, inactive tab, secondary rows
          dlgTrack:  '#f5ede8',  // segmented-control track
          dlgField:  '#faf4f0',  // search input fill
          dlgHint:   '#8b7264',  // search placeholder
          dlgAvatar: '#8e807a',  // contact avatar fallback
          dlgInfo:   '#fff5ee',  // "Fast link sharing" card
          // "<name> is invited" success state (Figma 1:2207).
          dlgWin:     '#eaf7ee',  // 72px success circle
          dlgOutline: '#e0d7d0',  // outlined secondary button

          // CaterBox menu builder — /create-menu (Figma 1:2796). The dark
          // order rail is the same #3a2f2a as ck.planInk; these are the tones
          // that only appear on or beside it.
          // "Who cooks your food" vendor dialog (Figma 1:2709). A peach
          // identity rail beside a white fact panel. Reuses dlgTile (#fbe9e0)
          // for the rail, planInk for headings, planOrange for the badge and
          // planWell for the close button — only the new tones are listed.
          vdHair:     '#f0e8e2',  // hairlines between facts, and above the note
          vdMuted:    '#6e625b',  // fact body copy
          vdLabel:    '#7a6e67',  // "Lic. No." caption
          vdNote:     '#8c7f77',  // the closing disclaimer
          vdChipBg:   '#faf5f2',  // coverage chip
          vdChipLine: '#e6ddd8',  // coverage chip border
          vdChipInk:  '#7e7068',  // coverage chip label
          vdChipOnBg: '#fcebe2',  // the area this order is actually in
          vdChipOn:   '#e06500',  // ...and its label, darker than planOrange
                                  //    because it sits on a tinted fill

          // Build the group cart — /group (Figma 7:3170). The Celebrations
          // half is migrating off the navy Swiggy palette onto this warm one
          // frame by frame; this is that frame's share of it. Reuses
          // ocInkOr (#b24a0b) for the headline accent, ocLabel (#6b5f58) for
          // secondary copy, ocOnDarkMu (#d8cec6) on the rail and cream for the
          // page ground — only what is genuinely new is listed here.
          // (The frame's plum guest avatar is not a token — member colours
          //  come from Member.color in the data.)
          gcInk:    '#382f2b',  // dark rail ground, and label text ON orange fills
          gcOrange: '#e98639',  // progress segments, cart total, primary fill
          gcRaised: '#4c423c',  // HOST tag and unselected pill, lifted off gcInk

          // Group cart rail (Figma 261:22627). A deeper, warmer ground than
          // gcInk — the frame sets the cart apart from the restaurant list
          // beside it rather than matching the page chrome.
          gcRail:    '#33251d',  // rail ground
          gcRailIn:  '#423128',  // the inner per-guest panel
          gcRailLn:  '#4e3b30',  // hairline between sections
          gcInkHi:   '#faf6f0',  // names, dish titles, amounts
          gcInkLo:   '#c4b5aa',  // restaurant line, labels, captions
          gcAccent:  '#f27024',  // total, CTA, stepper glyphs
          gcAccentLo:'#c24e0b',  // the CTA's resting edge
          // Guest avatars cycle these; the host keeps gcAccent.
          gcAv1:     '#2563eb',
          gcAv2:     '#b45309',
          gcAv3:     '#7c3aed',

          // Sticky group bar + "select for whom" picker (Figma 261:23793).
          gbInk:     '#1e1b19',  // names and the celebration count
          gbMute:    '#695c56',  // the label, "1 not opened", popover footer
          gbReady:   '#17663c',  // "N ready" and its dot
          gbIdle:    '#7a6f68',  // the not-opened dot
          gbSep:     '#dec1b0',  // the 4px dot between the two statuses
          gbBrand:   '#b24a0b',  // label bar, trigger border, selected rail
          gbTint:    '#f8eae1',  // selected row fill and the trigger's HOST pill
          gbTintLn:  '#ebdcd3',  // the popover row's HOST pill
          gbTintInk: '#7a3408',  // HOST label on both
          gbPopLn:   '#eee7e3',  // the popover's footer rule
          // Avatar hues, in assignment order. The host always takes the first.
          gbA1:      '#dd701b',
          gbA2:      '#87baf9',
          gbA3:      '#dd9c1b',
          gbA4:      '#8b3a62',
          gbA5:      '#1d70b8',
          gbA6:      '#107c41',
          gbAInk:    '#3d1d00',  // initials on the light avatars

          // Order confirmation — /caterbox/order-confirmed (Figma 5:273).
          // Shares planOrange/planInk with the planning frames, and adds the
          // warm neutrals the summary card is built from. The hero gradient
          // ends a touch duller than planOrange, and the "ink orange" is its
          // own darker step — neither is ck.rust (#b8480a), so both are listed.
          ocHeroEnd:  '#e98639',  // hero band gradient, bottom stop
          ocFleck:    '#ffe5d3',  // confetti flecks on the hero
          ocTile:     '#f9f2ee',  // the four detail tiles
          ocLabel:    '#6b5f58',  // tile eyebrows, secondary copy
          ocHair:     '#e9e1dd',  // hairline dividers around the menu list
          ocInkOr:    '#b24a0b',  // ADD-ON pill text, secondary button label
          ocPeach:    '#f8eae1',  // ADD-ON pill fill, secondary button fill
          ocOnDark:   '#fef8f5',  // "Total payable" on the dark strip
          ocOnDarkMu: '#d8cec6',  // "Taxes & delivery included"
          ocVeg:      '#1e8e3e',  // veg mark dot

          cbStageTop: '#2f2520',  // spotlight stage gradient, top
          cbStageBot: '#251d19',  // spotlight stage gradient, bottom
          cbVeil:     '#1e1714',  // floating "what's in the box" tag (at 80%)
          cbGlow:     '#ffb689',  // tag text, "Selected" chip
          cbMute:     '#dec1b0',  // secondary copy on the rail, radio rings
          cbPaper:    '#f7efeb',  // primary copy on the rail
          cbBtnInk:   '#6d605a',  // "View details" label on its #efdcd4 pill
          cbTile:     '#eee7e3',  // 72px product-image tile
          cbGreen:    '#1e8e3e',  // ECO-FRIENDLY / INCLUDED chip text
          cbRust:     '#974800',  // "CUSTOMISE YOUR N-ITEM BOX" eyebrow

          // The combo grid — /caterbox/menu rebuilt from Figma 143:3488. That
          // frame runs the grid on its own orange, a step hotter than
          // planOrange, and sets the rest of the screen in Tailwind's stone /
          // neutral / emerald ramps, so only these four are listed.
          cbPick:   '#ff6b00',  // section dot, /box price, selected card edge
          cbCardOn: '#fff8f4',  // ground of the selected combo card
          cbPanel:  '#fff6ee',  // the interjected customise panel
          cbPanelEye: '#cc4e00', // its "CUSTOMISE YOUR N-ITEM BOX" eyebrow

          // Checkout — /checkout (Figma 1:3162). Reuses the CaterBox rail
          // tones; only these three are new.
          coChip:  '#f4ece8',  // neutral "OPTIONAL" pill
          coCount: '#d96500',  // "2 items" count pill text
          coFree:  '#34d399',  // "Free" delivery on the dark rail

          // Sign-in (Figma 1:1934). Again a near-but-not-identical warm set.
          signBadge:  '#efdcd4',  // overline pill + feature icon tiles
          signTint:   '#ffdbc7',  // Swiggy mark circle inside the CTA

          // Order summary rail on the menu builder (Figma 223:16434). The card
          // itself is planInk and the CTA planOrange — both already exact — but
          // the copy inside it runs cooler than the cb* tones used elsewhere on
          // the rail, so the panel carries its own six.
          osLine:     '#4e3b30',  // hairline between summary groups
          osInk:      '#faf6f0',  // combo names, amounts
          osMute:     '#c4b5aa',  // labels, quantities, captions
          osVeg:      '#1e824c',  // veg mark on the summary
          osNonVeg:   '#b8332a',  // non-veg mark on the summary
          osTotal:    '#f27024',  // the grand total figure
          signInk:    '#1e1b19',  // headline, CTA label, feature titles
          signBody:   '#695c56',  // feature body copy
          signRing:   '#f97f1a',  // 2px ring around the primary action

          // Review & place — /confirm, the last step of the Swiggy group flow
          // (Figma 192:11258 synced / 192:11715 independent). The screen is
          // built on two dark panels (gcInk) over cream, so most of it reuses
          // the gc*/oc* tones already here; these are the ones it adds.
          cnRust:    '#974800',  // synced toggle ON, the "ready by" flag, ACTIVE chip ink
          cnTint:    '#ffdbc7',  // restaurant lane chip, HOST pill, auto-coordinated chip
          cnMart:    '#5b2e9e',  // Instamart lane fill
          cnMartBg:  '#f1eafb',  // its lane track and chip
          cnMartDot: '#9e7ad2',  // the Instamart dot on the hero clock pill
          cnMartInk: '#c9b3f2',  // and its label
          cnTrack:   '#f4ece8',  // the food lanes' empty track
          cnSaveBg:  '#dff3e6',  // "You saved" strip and the applied-coupon row
          cnSaveInk: '#17663c',  // its figure, and the "Ready" status dot
          cnPeople:  '#204830',  // "N people" chip on the dark bill panel
          cnLive:    '#ba1a1a',  // the live dot on the timeline heading

          // Order tracking — /caterbox/track and its detail pages, rebuilt
          // mobile-first from Figma 505:18394 (the phone gate), 505:18493 and
          // 505:18766 (My Orders, ongoing + past) and 505:19001 / 19280 /
          // 19528 / 19750 (the four detail states). These are that set's
          // values; the earlier 272:/279: tones they replace were a cooler,
          // greyer take on the same screens.
          trAccent:  '#c2500a',  // the "order"/"Orders" in the headline, CTAs
          trEyebrow: '#a84300',  // ORDER TRACKING, Change number, kind chips
          trInk:     '#251912',  // headings, card titles, amounts
          trBody:    '#6c5b52',  // secondary copy, labels, idle step titles
          trHint:    '#a08b80',  // placeholders
          trBg:      '#fff6f2',  // the page ground
          trWell:    '#fae8e0',  // tab track, kind chip fill, address pill
          trTile:    '#efece8',  // item thumbnails, count pill, clear button
          trLine:    '#e6d5cc',  // every card border and hairline
          trStep:    '#fff0e8',  // the highlighted in-progress timeline row
          trRail:    '#382d27',  // the dark card — top of its gradient
          trRail2:   '#2b221d',  //   ... and the bottom
          trRailLn:  '#473a33',  // hairlines and inner tiles on that card
          trRailMu:  '#d9c2b7',  // its labels and secondary copy
          trLive:    '#ff790f',  // step in progress, the big time, dark totals
          trLiveBg:  '#ffede5',  // the "In progress" / "Packing" status chip
          trLiveInk: '#532200',  //   ... its ink
          trDone:    '#15803d',  // completed step dots and rails
          trDoneBg:  '#dcfce7',  // the "Delivered" chip
          trDoneInk: '#14532d',  //   ... its ink
          trStop:    '#ffdad6',  // the "Cancelled" chip
          trStopInk: '#410002',  //   ... its ink
          trMart:    '#5b21b6',  // the Instamart kind chip
          trMartBg:  '#f3e8ff',  //   ... and its fill
          trErr:     '#ba1a1a',  // invalid-number ring and message

          // "Invite a guest" dialog (Figma 208:12665). A near-neutral warm
          // grey set, cooler than the CaterBox peaches around it.
          igInk:    '#2b2623',  // title, labels, entered values
          igMuted:  '#6e6762',  // subtitle, placeholders, helper copy
          igLine:   '#efeae6',  // header rule
          igField:  '#f5f0eb',  // resting field fill, tablist track, Optional pill
          igTile:   '#fceee3',  // header icon tile + the Create invite link fill
          igCtaInk: '#7a3400',  // that button's label
          igNoteBg: '#fdf5ee',  // "Fast link sharing" card
          igNoteLn: '#f5d8be',  // its border
          igDivide: '#e6dfd8',  // the divider beside +91
          igErr:    '#d33a2c',  // field-level validation copy and ring
          igOk:     '#1e8e3e',  // the "link ready" tick

          // What the GUEST sees on a shared invite link (Figma 356:22 /
          // 356:482 / 356:1257). A warmer, browner set than the ig* group
          // above, which is the HOST's side of the same feature.
          giLine:   '#ddc1b2',  // card border, field border, rules
          giAccent: '#9a4600',  // eyebrow accent, host avatar, state icons
          giInk:    '#241914',  // headings and field labels
          giBody:   '#564338',  // body copy and the eyebrow itself
          giTint:   '#fff1eb',  // selected diet chip, state icon disc
          giCta:    '#feeae0',  // the primary button's fill
          giRing:   '#eb7b2d',  // the selected chip's ring
          giVeg:    '#1e7a44',  // pure-veg radio
          giNonVeg: '#ba1a1a',  // veg+non-veg radio, and the required asterisk

          // ── Checkout, mobile (Figma 498:14656) ──
          // A warmer, peachier set than the planWell/planInk pair this page
          // used: the fields and wells are #fae8e0/#fff0e8 rather than the
          // greyer #faf2ee, and the summary and sticky bar share one espresso.
          coInk:    '#382d27',  // collapsed summary card AND the sticky bar
          coField:  '#fae8e0',  // inputs, textarea, icon tiles, idle time chips
          coWell:   '#fff0e8',  // calendar ground and the lead-time note
          coAccent: '#ff790f',  // selected day/time, Confirm order
          coInkStrong: '#251912',  // h1, card titles, day numbers, time labels,
                                   //   AND the Confirm button's label — the
                                   //   frame puts dark ink on the orange fill,
                                   //   not white (7:1, so it passes AA)
          coMuted:     '#6c5b52',  // field labels, placeholders, weekdays, notes
          coIconInk:   '#a84300',  // the glyph inside each card's peach disc
          coOnDarkMu:  '#d9c2b7',  // TOTAL PAYABLE and the per-guest line

          // "Divide your guests" dialog (Figma 189:2837). A cooler, higher
          // contrast set than the warm CaterBox palette — it is a decision
          // dialog, not a product surface.
          gsInk:    '#1e130b',  // title, stepper value, labels
          gsMuted:  '#6e5a4f',  // subtitle and the close glyph
          gsLine:   '#efe6de',  // dialog border + progress track
          gsWell:   '#faf2ec',  // total bar, stepper ground, Cancel
          gsVeg:    '#026d33',  // veg mark, "Remaining", the all-assigned line
          gsNonVeg: '#9e3324',  // non-veg mark
          gsBar:    '#d96b27',  // progress fill
          gsCta:    '#a04100',  // Confirm selection

          // Home page — rebuilt from Figma 192:4790. The two service cards and
          // the benefit row introduce a browner, lower-contrast set than the
          // landing palette above; only what is genuinely new is listed.
          hmTagInk:   '#3d342e',  // "POWERED BY SWIGGY" + cost-panel body
          hmLabel:    '#7a6e66',  // "IDEAL FOR:" caption
          hmCtaInk:   '#5d2900',  // CTA label on the orange fill
          hmBullet:   '#984800',  // bullet in the peach cost panel
          hmPackInk:  '#ffdbc8',  // "PICK YOUR PACKAGING" on the dark card
          hmArtLine:  '#e8ddd1',  // benefit card border
          hmArtHead:  '#492f24',  // benefit card heading
          hmArtBody:  '#765d4e',  // benefit card body
          hmArtTick:  '#986035',  // its ✓
          hmArtNote:  '#76543c',  // the line beside the ✓
          hmArtNum:   '#7a5c45',  // 01 / 02 / 03 / 04
          hmArtHair:  '#ece2d6',  // hairline above that line

          // Swiggy restaurant menu, mobile — the dense list behind /group
          // (Figma 537:22526). A cooler, greyer set than the CaterBox
          // peaches around it: this screen is Swiggy's surface inside our
          // flow, and the warm palette made it read as a CaterKart page.
          rmBg:      '#faf8f5',  // the page ground behind the list
          rmLine:    '#e8e2dc',  // row rules, chip borders, the stack's edge
          rmInk:     '#241c18',  // dish names, prices, chip labels
          rmMuted:   '#6f655e',  // descriptions, the FOR label, placeholder
          rmTint:    '#fff3eb',  // search pill, the picked member, the stepper
          rmTintLn:  '#f5dec9',  // the search pill's border
          rmAccent:  '#f5721e',  // ADD, stepper, View Cart, the member ring
          rmVeg:     '#16a34a',  // the diet mark on a dish
          rmRate:    '#15803d',  // the ★ rating chip's ink
          rmRateBg:  '#ecfdf3',  //   ... and its fill
          rmBest:    '#c24b0a',  // the Bestseller chip's ink
          rmBestBg:  '#fff2e6',  //   ... and its fill
          rmShelf:   '#f3efea',  // the square behind a dish photo
          rmBar:     '#2e231d',  // the sticky cart bar

          // Instamart add-ons — /add-ons (Figma 7:4281). The step runs on
          // Swiggy's Instamart purple rather than the warm palette, so the
          // shelf reads as a different service from the food above it.
          imInk:   '#5b2e9e',  // Instamart purple: headline accent, Add label
          imTint:  '#f1eafb',  // its wash — tags, discount pills
          imCard:  '#fbf9ff',  // the intro card's ground
          imLine:  '#e5ddf5',  // hairline inside that card
        },
        // === Status ===
        info:    '#5D8FD5',
        warning: '#D07D00',
      },
      fontFamily: {
        // Plus Jakarta Sans is the closest free match to GilroyforSwiggy
        sans: [
          '"Plus Jakarta Sans"',
          '"Gilroy"',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        fredoka: ['"Fredoka"', '"Poppins"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        // The benefit cards on the home page set their micro-copy in DM Sans
        // (Figma 192:5157 / 5159 / 5160) — the only place the app uses it.
        dm: ['"DM Sans"', '"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: [
          '"Plus Jakarta Sans"',
          '"Gilroy"',
          'ui-sans-serif',
          'system-ui',
          'sans-serif',
        ],
        mono: [
          '"JetBrains Mono"',
          '"Fira Code"',
          'ui-monospace',
          'monospace',
        ],
      },
      fontWeight: {
        medium:   '500',
        semibold: '600',
        bold:     '700',
        black:    '900',
      },
      borderRadius: {
        md:    '8px',
        lg:    '12px',
        xl:    '16px',
        '2xl': '20px',
      },
      boxShadow: {
        card:     '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
        floating: '0 8px 30px -6px rgba(0,0,0,0.12)',           // MCP token
        pop:      '0 12px 32px -8px rgba(255,82,0,0.18), 0 4px 12px rgba(0,0,0,0.05)',
        glow:     '0 0 0 4px rgba(255,82,0,0.15), 0 8px 24px rgba(255,82,0,0.25)',
      },
      backgroundImage: {
        // === MCP hero gradient (dark, dramatic) ===
        'mcp-hero': 'linear-gradient(135deg, #0A2540 0%, #FF5200 50%, #FF7A45 80%, #FFB088 100%)',
        // === MCP hero (light variant) ===
        'mcp-hero-light': 'linear-gradient(135deg, #F6F9FC 0%, #FF5200 50%, #FF7A45 80%, #FFD4BB 100%)',
        // === Warm mesh (kept for cards/accents) ===
        'mesh-warm':
          'radial-gradient(at 12% 18%, #FFB088 0px, transparent 45%), radial-gradient(at 80% 12%, #FF7A45 0px, transparent 50%), radial-gradient(at 70% 80%, #FF5200 0px, transparent 55%), linear-gradient(135deg, #FF5200 0%, #FF7A45 100%)',
        'shimmer': 'linear-gradient(110deg, transparent 35%, rgba(255,255,255,0.55) 50%, transparent 65%)',
      },
      transitionTimingFunction: {
        smooth: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        'fade-in':       { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        'fade-in-up':    { '0%': { opacity: '0', transform: 'translateY(14px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        'fade-in-down':  { '0%': { opacity: '0', transform: 'translateY(-10px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        'pop':           { '0%': { opacity: '0', transform: 'scale(0.94)' }, '60%': { transform: 'scale(1.02)' }, '100%': { opacity: '1', transform: 'scale(1)' } },
        'float':         { '0%, 100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        'float-slow':    { '0%, 100%': { transform: 'translateY(0) rotate(0)' }, '50%': { transform: 'translateY(-14px) rotate(4deg)' } },
        'shimmer':       { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        'pulse-soft':    { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0.65' } },
        'pulse-ring':    { '0%': { transform: 'scale(0.9)', opacity: '0.5' }, '100%': { transform: 'scale(1.6)', opacity: '0' } },
        'spin-slow':     { '0%': { transform: 'rotate(0deg)' }, '100%': { transform: 'rotate(360deg)' } },
        'confetti':      { '0%': { transform: 'translateY(0) rotate(0)', opacity: '1' }, '100%': { transform: 'translateY(-220px) rotate(540deg)', opacity: '0' } },
        'gradient-shift':{ '0%, 100%': { backgroundPosition: '0% 50%' }, '50%': { backgroundPosition: '100% 50%' } },
        // Occasion ambience in the page gutters. Drift is per-flake, passed
        // in as --drift so one keyframe serves the whole fall.
        'snowfall':      { '0%':   { transform: 'translate3d(0, -12vh, 0) rotate(0deg)', opacity: '0' },
                           '12%':  { opacity: '1' },
                           '88%':  { opacity: '1' },
                           '100%': { transform: 'translate3d(var(--drift, 10px), 108vh, 0) rotate(220deg)', opacity: '0' } },
        'twinkle':       { '0%, 100%': { opacity: '0.25', transform: 'scale(0.85)' },
                           '50%':      { opacity: '0.9',  transform: 'scale(1)' } },
        // The occasion motif rising into the gutter, with a small overshoot.
        // A bottom sheet rising into place. Distinct from `pop-from-bottom`,
        // which is the 0.85s occasion motif and both too slow and too bouncy
        // for a control the user is waiting on.
        'sheet-up': { '0%': { transform: 'translateY(100%)' }, '100%': { transform: 'translateY(0)' } },
        'pop-from-bottom': { '0%':   { transform: 'translateY(55%) scale(0.88)', opacity: '0' },
                             '60%':  { transform: 'translateY(-5%) scale(1.03)', opacity: '1' },
                             '100%': { transform: 'translateY(0) scale(1)', opacity: '1' } },
        // A slow sway so the motif is not a frozen sticker once it lands.
        'sway':          { '0%, 100%': { transform: 'rotate(-1.4deg)' },
                           '50%':      { transform: 'rotate(1.4deg)' } },
        // New Year: embers lifting rather than falling.
        'emberrise':     { '0%':   { transform: 'translate3d(0, 108vh, 0) scale(0.6)', opacity: '0' },
                           '15%':  { opacity: '1' },
                           '80%':  { opacity: '0.9' },
                           '100%': { transform: 'translate3d(var(--drift, 10px), -8vh, 0) scale(1)', opacity: '0' } },
      },
      animation: {
        'fade-in':       'fade-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in-up':    'fade-in-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in-down':  'fade-in-down 0.4s cubic-bezier(0.16, 1, 0.3, 1) both',
        'pop':           'pop 0.45s cubic-bezier(0.2, 0.9, 0.3, 1.2) both',
        'float':         'float 4s ease-in-out infinite',
        'float-slow':    'float-slow 6s ease-in-out infinite',
        'shimmer':       'shimmer 2.4s linear infinite',
        'pulse-soft':    'pulse-soft 2.5s ease-in-out infinite',
        'pulse-ring':    'pulse-ring 1.6s cubic-bezier(0.16, 1, 0.3, 1) infinite',
        'spin-slow':     'spin-slow 18s linear infinite',
        'confetti':      'confetti 2.4s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'snowfall':      'snowfall linear infinite',
        'twinkle':       'twinkle 3s ease-in-out infinite',
        'emberrise':     'emberrise linear infinite',
        'pop-from-bottom': 'pop-from-bottom 0.85s cubic-bezier(0.2, 0.9, 0.3, 1.25) both',
        'sheet-up':        'sheet-up 0.22s cubic-bezier(0.32, 0.72, 0, 1) both',
        'sway':          'sway 5s ease-in-out infinite',
        'gradient-shift':'gradient-shift 8s ease infinite',
      },
    },
  },
  plugins: [],
};
