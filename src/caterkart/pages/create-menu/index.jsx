// src/pages/create-menu/index.jsx
import React, { useEffect, useState, useMemo, useCallback } from "react";
import icGuests from "../../assets/figma/ic-guests.svg";
import { IconAlertTriangle, IconArrowRight, IconGift, IconUtensils } from "../../../components/icons/Icons";
import Seo from "../../../components/Seo";
import CaterBoxHeader from "../../components/caterboxHeader";
import OccasionAmbience from "../../components/occasionAmbience";
import { useNavigate, useLocation } from "react-router-dom";
import Wrapper from "../../components/wrapper";
import PageIntro from "../../components/pageIntro";
import StateMessage from "../../components/stateMessage";
import { isLiveCounter } from "../../data/services/celebrationsData";
import { getPricing } from "../../utils/util";
import ConfigModal from "./components/ConfigModal";
import CaterBoxModal from "./components/CaterBoxModal";
import LiveCountersSection from "./components/LiveCountersSection";
import FoodSelectionSection from "./components/FoodSelectionSection";
import CaterBoxFoodSelector from "./components/CaterBoxFoodSelector";
import EventSummary from "./components/EventSummary";
import { fetchFoodByArea } from "../../services/food";
import { ComboGridSkeleton } from "../../components/skeleton";
import "./styles.scss";

const CONFIG_KEY = "celebration-config";
const SERVICES_KEY = "celebration-services";

const EMPTY_RECOMMENDED = { Items: [] };

const DEFAULT_DIET_CONFIG = {
  dietMode: "veg-only",
  vegGuests: "",
  nonVegGuests: "",
  kidsCount: 0,
  eventTime: "",
  pincode: "",
};

const MEAL_TYPE_INFO = {
  buffet: {
    mealIcon: <IconUtensils />,
    mealLabel: "Buffet (with service staff)",
    mealDesc: "Full-service buffet with dedicated servers.",
  },
  caterbox: {
    mealIcon: <IconGift />,
    mealLabel: "CaterBox (boxed catering)",
    mealDesc: "Individual meal boxes for easy bulk delivery and distribution.",
  },
};

/* ---- pure helpers (no component state, hoisted for clarity + stable refs) ---- */

const perGuestRatioForProduct = (product) =>
  product && typeof product.servingsPerGuest === "number" ? product.servingsPerGuest : 0;

const computePlatesFromGuests = (product, guests) => {
  if ((guests === null || guests === undefined) && product?.extraInfo?.plates) {
    return Number(product.extraInfo.plates);
  }
  const guestsNum = Number(guests) || 0;
  const ratio = perGuestRatioForProduct(product);
  return guestsNum > 0 ? Math.max(1, Math.ceil(guestsNum * ratio)) : 1;
};

const distributeChoicesEvenly = (product, plates) => {
  const keys = (product.recommendedChoices || []).map((c) => c.key);
  if (!keys.length) return {};
  const base = Math.floor(plates / keys.length);
  const remainder = plates - base * keys.length;
  return keys.reduce((acc, key, idx) => {
    acc[key] = base + (idx < remainder ? 1 : 0);
    return acc;
  }, {});
};

const computeChoicesForProduct = (product, plates) => {
  const fromExtra = product?.extraInfo?.choices;
  if (fromExtra && Object.keys(fromExtra).length > 0) return fromExtra;
  return distributeChoicesEvenly(product, plates);
};

const buildBreakdownForProduct = (product, guests) => {
  const extra = product?.extraInfo;
  if (extra && Object.keys(extra).length > 0) {
    const platesFromExtra = extra.plates != null ? Number(extra.plates) : NaN;
    const plates = Number.isFinite(platesFromExtra)
      ? platesFromExtra
      : computePlatesFromGuests(product, guests);
    const choices =
      extra.choices && Object.keys(extra.choices).length > 0
        ? extra.choices
        : computeChoicesForProduct(product, plates);
    return { plates, choices, note: extra.note || "" };
  }
  const plates = computePlatesFromGuests(product, guests);
  return { plates, choices: computeChoicesForProduct(product, plates), note: "" };
};

const readConfig = () => {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return DEFAULT_DIET_CONFIG;
};

const CreateMenu = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const nav = location.state || {};

  /*
   * The page used to read its whole setup out of router state alone. Anything
   * that arrived without it — the "Menu builder" breadcrumb back from
   * checkout, a refresh, a bookmark, a shared link — looked like a brand new
   * BUFFET order: `isCaterBox` was false, so a CaterBox customer coming back
   * from checkout was shown the buffet's date-only config modal on a page
   * whose breadcrumb still said CaterBox / Menu builder.
   *
   * The config is already persisted to localStorage on every save, so fall
   * back to it. Route state still wins when present; this only fills the gap.
   */
  const savedConfig = useMemo(() => readConfig(), []);
  const incomingMealType =
    typeof nav.mealType === "string" ? nav.mealType : savedConfig.mealType || null;
  const isCaterBox = (incomingMealType || "").toLowerCase() === "caterbox";
  const routeGuests =
    nav.guests != null
      ? Number(nav.guests)
      : savedConfig.guests != null && savedConfig.guests !== ""
        ? Number(savedConfig.guests)
        : null;
  const routePincode = nav.pincode || savedConfig.pincode || "";
  // Meal config is now chosen on the home page (box/meal for CaterBox, the event
  // config for Buffet), so create-menu skips the modal when it's provided.
  const navBoxType = nav.boxType ?? savedConfig.boxType ?? null;
  const navMealSlot = nav.mealSlot ?? savedConfig.mealSlot ?? null;
  const navReusableCarrier = !!nav.reusableCarrier;
  // The configure screen now sends the full four-way choice; the boolean above
  // is kept so an older link (or a buffet order) still behaves.
  const navPackaging = typeof nav.packaging === "string" ? nav.packaging : null;
  const navDietConfig = nav.dietConfig || (savedConfig.eventTime ? savedConfig : null);
  const caterBoxPreselected = isCaterBox && navBoxType != null;
  const buffetPreselected = !isCaterBox && navDietConfig && navDietConfig.eventTime;
  const preselected = caterBoxPreselected || buffetPreselected;

  const [showConfig, setShowConfig] = useState(() =>
    preselected ? false : !localStorage.getItem(CONFIG_KEY)
  );
  const [dietConfig, setDietConfig] = useState(() => {
    const base = readConfig();
    if (caterBoxPreselected) return { ...base, ...(navDietConfig || {}), mealType: "caterbox", boxType: navBoxType, mealSlot: navMealSlot };
    if (buffetPreselected) return { ...base, ...navDietConfig };
    return base;
  });
  // The head count the rest of the page bills against. The route carries the
  // number chosen on the configure screen; the edit sheet can overwrite it,
  // and that choice wins because it is the later of the two.
  const guests =
    dietConfig.guests != null && dietConfig.guests !== ""
      ? Number(dietConfig.guests)
      : routeGuests;

  const [servicesState, setServicesState] = useState(() =>
    Array.isArray(nav.products) ? nav.products : []
  );
  const [selectedMenu, setSelectedMenu] = useState(EMPTY_RECOMMENDED);

  // The vendor profile dialog is rendered by CaterBoxFoodSelector but opened
  // from the breadcrumb bar, so the flag and the name both live up here.
  const [vendorOpen, setVendorOpen] = useState(false);
  const [vendorName, setVendorName] = useState("");

  const [menuItems, setMenuItems] = useState({});
  const [categories, setCategories] = useState({});
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [menuError, setMenuError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const retryMenu = useCallback(() => setReloadKey((k) => k + 1), []);

  // Derived menu-fetch params (single source of truth — drives the fetch effect).
  // NOTE: food is keyed by named service regions (e.g. "Bangalore-North"), not by
  // pincode — so we fetch the full menu here. The delivery pincode is captured at
  // checkout. Use a named service area only when one is explicitly provided.
  const area = dietConfig.serviceArea || "";
  const vegOnly = dietConfig.dietMode === "veg-only";

  // Scroll to top when the config panel opens/closes (route changes are handled
  // globally by <ScrollToTop />).
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [showConfig]);

  // Persist services so back/refresh keeps the selection.
  useEffect(() => {
    try {
      localStorage.setItem(SERVICES_KEY, JSON.stringify(servicesState));
    } catch {
      /* ignore */
    }
  }, [servicesState]);

  // Single menu fetch — re-runs whenever area or diet mode changes.
  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingMenu(true);
      setMenuError(null);
      try {
        const data = await fetchFoodByArea(area, vegOnly);
        if (!active) return;
        setCategories(data?.categories || {});
        setMenuItems(data?.menuItems || {});
      } catch (err) {
        if (!active) return;
        console.error("Failed to fetch menu", err);
        setMenuError(String(err?.message || err) || "Failed to fetch menu");
        setCategories({});
        setMenuItems({});
      } finally {
        if (active) setLoadingMenu(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [area, vegOnly, reloadKey]);

  const selectedLiveCounters = useMemo(
    () =>
      servicesState
        .filter(isLiveCounter)
        .map((p) => ({ ...p, breakdown: buildBreakdownForProduct(p, guests) })),
    [servicesState, guests]
  );

  const handleUpdateLiveCounter = useCallback((updated) => {
    setServicesState((prev) => {
      const exists = prev.some((p) => p.title === updated.title);
      return exists
        ? prev.map((p) => (p.title === updated.title ? { ...updated } : p))
        : [...prev, updated];
    });
  }, []);

  const handleSaveConfig = useCallback((cfg) => {
    setDietConfig(cfg);
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
    } catch {
      /* ignore */
    }
    setShowConfig(false); // the fetch effect re-runs if area / dietMode changed
  }, []);

  const handleCheckout = useCallback(
    (menuSelection) => {
      // the CaterBox selector may override the carrier choice made on the prior page
      const selectedCarrier = menuSelection?.Items?.[0]?.reusableCarrier;
      navigate("/caterbox/checkout", {
        state: {
          eventType: nav.eventType,
          totalPrice: getPricing(menuSelection),
          selectedItems: menuSelection,
          guests,
          services: servicesState,
          mealType: incomingMealType,
          dietConfig,
          reusableCarrier: selectedCarrier ?? navReusableCarrier,
          date: dietConfig.eventTime,
          pincode: routePincode || dietConfig.pincode || "",
        },
      });
    },
    [navigate, nav.eventType, guests, servicesState, incomingMealType, dietConfig, navReusableCarrier, routePincode]
  );

  const mealTypeDisplay = useMemo(() => {
    if (!incomingMealType) return null;
    const key = incomingMealType.toLowerCase();
    return (
      MEAL_TYPE_INFO[key] || { mealIcon: <IconGift />, mealLabel: incomingMealType, mealDesc: "" }
    );
  }, [incomingMealType]);

  const hasMenuItems = selectedMenu.Items?.length > 0;
  const hasServices = servicesState.length > 0;
  const isCheckoutDisabled = !hasMenuItems && !hasServices;

  /*
   * /caterbox/menu with nothing to go on — no router state and no saved
   * config — cannot build anything: there is no box size, meal or head count
   * to price against. It used to fall through to the buffet's date-only
   * modal, on a page whose breadcrumb says CaterBox / Menu builder. Send
   * those visitors to the configure screen that collects exactly that.
   */
  const unconfigured = !isCaterBox && !navDietConfig && !savedConfig.mealType;
  useEffect(() => {
    if (unconfigured) navigate("/caterbox", { replace: true });
  }, [unconfigured, navigate]);
  if (unconfigured) return null;

  return (
    <>
      <Seo
        title="Create Your Menu"
        description="Build a custom catering menu in minutes — pick your favourite dishes and quantities for your event, and get instant pricing from CaterKart in Bangalore."
        path="/caterbox/menu"
        keywords="custom catering menu, build catering menu Bangalore, event food menu, CaterKart menu builder"
      />

      <Wrapper headertext="CaterKart" footer bleed>
        {/*
          App.tsx stands the global header down for every /caterbox route in
          favour of the product nav, so this page has to mount it or carry no
          header at all. Width matched to the content box below.
        */}
        <CaterBoxHeader
          backTo="/caterbox"
          backLabel="CaterBox"
          trail="Menu builder"
          maxWidth={1152}
          noteAction={
            isCaterBox && vendorName
              ? { label: `About ${vendorName}`, onClick: () => setVendorOpen(true) }
              : null
          }
        />

        {/* Frame 143:3489 — a 1180px content box, exactly the width the
            676 + 24 + 480 column split below needs. The frame's 80px of air
            above the eyebrow is not reproduced: it assumes no chrome, and
            here the nav and breadcrumb already sit in that space. */}
        <div className="cmPage font-sans min-h-[720px] bg-ck-cream pt-4 sm:pt-6 md:pt-8 lg:pb-12">
          {/* Same gutter decoration as the configure step, so the occasion
              carries through the flow instead of vanishing after step 1. */}
          <OccasionAmbience occasion={nav.eventType || savedConfig.eventType} />

          <div className="mx-auto flex w-full max-w-[1152px] flex-col gap-6 px-4 sm:px-5 md:px-6 lg:gap-8 lg:pb-8">
        {/*
          No "For N guests" badge on the CaterBox path: the order rail now
          carries the head count as a chip beside the meal and box size, and
          it is editable there — two copies of the same number, one of them
          stale-looking, is worse than one.
        */}
        <PageIntro
          /* Figma 505:21437 breaks this after "Create your" — two lines, 84px
             tall. At 34px it otherwise sits on one 357px line. Deliberate
             break on phones only; desktop has room for one line. */
          title={
            <>
              Create your{' '}
              <span className="block font-normal text-ck-planOrange lg:inline">food menu</span>
            </>
          }
          subtitle="Choose your favorite dish and quantity"
          badge={
            !isCaterBox && guests ? (
              <><img src={icGuests} alt="" className="h-[9px] w-[18px]" /> For {guests} guests</>
            ) : null
          }
        />

        {!showConfig && !isCaterBox && (
          <EventSummary
            dietConfig={dietConfig}
            guestsFromRoute={guests}
            onEdit={() => setShowConfig(true)}
          />
        )}

        {isCaterBox ? (
          <CaterBoxModal
            show={showConfig}
            initial={dietConfig}
            guestsFromRoute={guests}
            onClose={() => setShowConfig(false)}
            onSave={handleSaveConfig}
          />
        ) : (
          <ConfigModal
            show={showConfig}
            initial={dietConfig}
            // Drives the delivery window and the preselected time.
            mealSlot={dietConfig.mealSlot || navMealSlot}
            guestsFromRoute={guests}
            onClose={() => setShowConfig(false)}
            onSave={handleSaveConfig}
          />
        )}

        {!showConfig && (
          <>
            <LiveCountersSection
              guests={guests}
              liveCounters={selectedLiveCounters}
              onUpdate={handleUpdateLiveCounter}
            />

            {mealTypeDisplay && !isCaterBox && (
              <div className="selectedMealType" role="status" aria-live="polite">
                <div className="selectedMealType__icon" aria-hidden="true">
                  <span className="selectedMealType__emoji">{mealTypeDisplay.mealIcon}</span>
                </div>
                <div className="selectedMealType__meta">
                  <div className="selectedMealType__label">{mealTypeDisplay.mealLabel}</div>
                  {mealTypeDisplay.mealDesc && (
                    <div className="selectedMealType__desc">{mealTypeDisplay.mealDesc}</div>
                  )}
                </div>
              </div>
            )}

            {loadingMenu ? (
              /*
                A skeleton of the grid, not a centred "Loading…" card. The
                card was ~140px and the grid that replaced it is several
                hundred, so everything below it jumped the instant the fetch
                landed. This occupies the same room, so arrival is a swap
                rather than a shove.
              */
              <ComboGridSkeleton rows={2} cols={2} label="Loading your menu…" />
            ) : menuError ? (
              <StateMessage
                variant="error"
                emoji={<IconAlertTriangle />}
                title="Couldn’t load the menu"
                description="We couldn’t fetch dishes for this area right now. Please check your connection and try again."
                action={
                  <button type="button" onClick={retryMenu}>Retry</button>
                }
              />
            ) : isCaterBox ? (
              <CaterBoxFoodSelector
                menuItems={menuItems}
                boxType={dietConfig.boxType || 3}
                mealSlot={dietConfig.mealSlot}
                eventType={nav.eventType}
                guests={guests}
                dietConfig={dietConfig}
                initialReusableCarrier={navReusableCarrier}
                initialPackaging={navPackaging}
                onSelectionChange={setSelectedMenu}
                onEditPreset={() => setShowConfig(true)}
                vendorOpen={vendorOpen}
                onVendorOpenChange={setVendorOpen}
                onVendorResolved={setVendorName}
                onCheckout={() =>
                  handleCheckout(hasMenuItems ? selectedMenu : EMPTY_RECOMMENDED)
                }
              />
            ) : (
              <FoodSelectionSection
                menuItems={menuItems}
                categories={categories}
                guests={guests}
                dietConfig={dietConfig}
                recommendedMenu={EMPTY_RECOMMENDED}
                onSelectionChange={setSelectedMenu}
              />
            )}

          </>
        )}
          </div>
        </div>

        {/* Checkout bar — kept outside .cmPage so it stays full-bleed (the page
            padding never indents it) on mobile. */}
        {!showConfig && !isCaterBox && (
          <footer
            className={`cmFooter ${isCheckoutDisabled ? "disabled" : ""}`}
            onClick={() => {
              if (!isCheckoutDisabled) {
                handleCheckout(hasMenuItems ? selectedMenu : EMPTY_RECOMMENDED);
              }
            }}
            role="button"
            aria-disabled={isCheckoutDisabled}
          >
            <span>Checkout</span>
            <IconArrowRight className="cmFooter__arrow" />
          </footer>
        )}
      </Wrapper>
    </>
  );
};

export default CreateMenu;
