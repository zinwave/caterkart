// src/pages/checkout/index.jsx
import React, { useRef, useCallback, useState, useEffect, useMemo } from "react";
import icNote from "../../assets/checkout/note.svg";
import { IconCalendar, IconInfo, IconPencil, IconUser } from "../../../components/icons/Icons";
import { useLocation } from "react-router-dom";
import Seo from "../../../components/Seo";
import { calculateProductPrice, toINR } from "../../utils/util";
import { calculateLiveCounterPrice } from "../../data/services/celebrationsData";
import { PLATFORM_FEE, DELIVERY_FEE, carrierSavingPerBox, getMinEventDate, ORDER_LEAD_DAYS } from "../../services/pricing";
import Wrapper from "../../components/wrapper";
import CaterBoxHeader from "../../components/caterboxHeader";
import OccasionAmbience from "../../components/occasionAmbience";
import ContactUs from "../../components/contactUs";
import Textarea from "../../components/textArea";
import ServiceBreakdown from "./components/ServiceBreakdown";
import NonLiveServicesList from "./components/NonLiveServicesList";
import DateTimePicker, { windowFor } from "./components/DateTimePicker";
import { occasionFor } from "../../data/occasions";
import OrderRail from "./components/OrderRail";
import { ButtonSpinner } from "../../components/skeleton";
import "./styles.scss";

const STORAGE_KEY = "celebration-services";

/* helpers */
const makeId = (prefix = "ms", idx = 0) => `${prefix}-${idx}`;

const buildMenuSectionsFromSelectedItems = (selectedItemsFromState = {}) => {
  if (!selectedItemsFromState || !Array.isArray(selectedItemsFromState.Items)) return [];
  return selectedItemsFromState.Items.map((item, idx) => {
    const id = item.id || makeId("ms", idx);
    const name = item.name || item.title || item.label || "Unnamed item";
    const quantity = Number(item.quantity ?? item.qty ?? item.count ?? 0) || 0;
    const price = Number(item.price ?? item.unitPrice ?? item.pricePerItem ?? 0) || 0;
    // No automatic bulk/item discount — discounts are negotiated by the admin at
    // quote time (default 0%). Items are stored at full price.
    //
    // The diet fields are persisted with the line, not just used on this page.
    // Dropping them here was why every saved order came back looking
    // vegetarian: the confirmation, the tracker and the admin bill all read
    // `menu_sections`, so a non-veg box lost its red mark the moment it was
    // filed. `comboItems` / `comboCommon` travel for the same reason — the
    // box's contents should still be legible on the order a month later.
    return {
      id,
      name,
      quantity,
      price,
      discount: 0,
      discountedPrice: price,
      veg: item.veg,
      dietTrack: item.dietTrack,
      isAddOn: !!item.isAddOn,
      isCombo: !!item.isCombo,
      comboItems: item.comboItems,
      comboCommon: item.comboCommon,
    };
  });
};

const parseMenuSectionsFromStrings = (menuSections = []) => {
  if (!Array.isArray(menuSections)) return [];
  return menuSections.map((entry, idx) => {
    if (typeof entry !== "string") {
      return { id: makeId("ms", idx), name: String(entry), quantity: 0, price: 0, discount: 0, discountedPrice: 0 };
    }
    const lastColon = entry.lastIndexOf(":");
    if (lastColon === -1) {
      return { id: makeId("ms", idx), name: entry.trim(), quantity: 0, price: 0, discount: 0, discountedPrice: 0 };
    }
    const name = entry.slice(0, lastColon).trim();
    const qtyPart = entry.slice(lastColon + 1).replace(/[^\d]/g, "").trim();
    const quantity = Number(qtyPart || 0);
    return { id: makeId("ms", idx), name: name || "Unnamed", quantity, price: 0, discount: 0, discountedPrice: 0 };
  });
};

const getPersistedCelebrationProducts = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    return null;
  }
};

const normalizeServiceItem = (p) => {
  if (!p) return null;
  if (p.isLiveCounter === true) return { ...p };

  if (p.parentTitle) {
    const titleLabel = p.label || p.title || p.name || "";
    const displayTitle = p.parentTitle ? `${p.parentTitle} — ${titleLabel}` : titleLabel || p.parentTitle || "Service";
    const image = p.parentImage || (Array.isArray(p.img) && p.img[0]) || p.image || null;
    const price = typeof p.price === "number" ? p.price : (p.price && (p.price.min || p.price.max)) || null;

    return {
      id: p.id || p.key || `${p.parentTitle}-${titleLabel}`,
      title: displayTitle,
      parentTitle: p.parentTitle,
      titleLabel,
      image,
      price,
      inclusions: Array.isArray(p.inclusions) ? p.inclusions : [],
      description: p.description || "",
      thingsToRemember: Array.isArray(p.thingsToRemember) ? p.thingsToRemember : [],
      whatYouCanExpect: Array.isArray(p.whatYouCanExpect) ? p.whatYouCanExpect : [],
      customerImages: Array.isArray(p.customerImages) ? p.customerImages : [],
      customerReviews: Array.isArray(p.customerReviews) ? p.customerReviews : [],
      raw: { ...p },
    };
  }

  const fallbackImage = p.image || (Array.isArray(p.img) && p.img[0]) || null;
  const fallbackTitle = p.title || p.label || p.name || "Service Item";
  const fallbackPrice = typeof p.price === "number" ? p.price : (p.price && (p.price.min || p.price.max)) || 0;

  return {
    ...p,
    id: p.id || p.title || fallbackTitle,
    title: fallbackTitle,
    image: fallbackImage,
    price: fallbackPrice,
  };
};

const ensurePriceObject = (p) => {
  const copy = { ...p };
  const rawPrice = copy.price;
  if (rawPrice && typeof rawPrice === "object" && (rawPrice.min !== undefined || rawPrice.max !== undefined)) {
    return { ...copy, price: { min: Number(rawPrice.min || rawPrice.max || 0), max: Number(rawPrice.max || rawPrice.min || 0) } };
  }
  if (typeof rawPrice === "number") {
    const min = Number(rawPrice || 0);
    return { ...copy, price: { min, max: Math.round(min * 1.05) } };
  }
  if (copy.selectedSubOption && (typeof copy.selectedSubOption.price === "number" || typeof copy.selectedSubOption.price === "object")) {
    const sp = copy.selectedSubOption.price;
    if (typeof sp === "number") return { ...copy, price: { min: sp, max: Math.round(sp * 1.05) } };
    if (sp && typeof sp === "object") return { ...copy, price: { min: Number(sp.min || sp.max || 0), max: Number(sp.max || sp.min || 0) } };
  }
  return { ...copy, price: { min: 0, max: 0 } };
};

/** The white card the three left-column sections share (Figma 1:3399). */
const CARD =
  "flex flex-col rounded-[28px] bg-white p-6 shadow-[0_4px_20px_-2px_rgba(58,47,42,0.06),0_2px_6px_-1px_rgba(58,47,42,0.03)] md:p-8";

/** Icon tile + 20px heading, with an optional right-aligned pill. */
const CardHead = ({ icon, title, chip }) => (
  <div className="flex items-center justify-between gap-3">
    <div className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ck-coField text-ck-coIconInk">
        {icon}
      </span>
      <h2 className="text-[18px] font-bold leading-6 tracking-[-0.1px] text-ck-coInkStrong">{title}</h2>
    </div>
    {chip && (
      <span className="shrink-0 rounded-full bg-ck-coField px-2.5 py-1 text-[12px] font-bold uppercase leading-4 tracking-[0.6px] text-ck-coMuted">
        {chip}
      </span>
    )}
  </div>
);

const Checkout = () => {
  const location = useLocation();
  const {
    totalPrice: totalPriceFromState = 0,
    selectedItems: selectedItemsFromState = { Items: [] },
    guests: guestsFromState = null,
    services: servicesFromState = null,
    dietConfig: dietConfigFromState = null,
    eventType: eventTypeFromState = null,
    date: dateFromState = null,
    mealType: mealTypeFromState = null,
    pincode: pincodeFromState = "",
    reusableCarrier: reusableCarrierFromState = false,
  } = location.state || {};

  // keep only the state variable if the setter isn't used
  const [celebrationProducts] = useState(() => {
    if (Array.isArray(servicesFromState)) return servicesFromState;
    return getPersistedCelebrationProducts();
  });

  const [productPricing, setProductPricing] = useState({ total: 0, discount: 0, finalPrice: 0 });
  // Mirrors ContactUs's submit state so the sticky bar can show it too.
  const [placing, setPlacing] = useState(false);

  const [pricing, setPricing] = useState({
    pricepax: toINR(0),
    totalFoodPrice: toINR(totalPriceFromState),
    serviceCharge: toINR(0),
    serviceDiscount: toINR(0),
    totalPrice: toINR(totalPriceFromState),
    discountPax: toINR(0),
    totalDiscount: toINR(0),
    finalPrice: toINR(totalPriceFromState),
  });

  const guests = useMemo(() => {
    if (guestsFromState === null || guestsFromState === undefined) return 0;
    return typeof guestsFromState === "number" ? guestsFromState : Number(guestsFromState);
  }, [guestsFromState]);

  const getMenuSection = useCallback(() => {
    if (selectedItemsFromState && Array.isArray(selectedItemsFromState.Items)) {
      return buildMenuSectionsFromSelectedItems(selectedItemsFromState);
    }
    if (Array.isArray(selectedItemsFromState?.menu_sections)) {
      return parseMenuSectionsFromStrings(selectedItemsFromState.menu_sections);
    }
    return [];
  }, [selectedItemsFromState]);

  // food discount rate: only an explicit combo bulk rate (none by default —
  // discounts are negotiated by the team during quote generation).
  const foodDiscountRate = useMemo(() => {
    const items = Array.isArray(selectedItemsFromState?.Items) ? selectedItemsFromState.Items : [];
    const bulk = items.find((it) => Number(it?.bulkDiscountPct) > 0);
    return bulk ? Number(bulk.bulkDiscountPct) / 100 : 0;
  }, [selectedItemsFromState]);

  const getDiscountPrice = useCallback((price) => Math.round(Number(price || 0) * foodDiscountRate), [foodDiscountRate]);

  // Reusable-carrier saving for one-time CaterBox: ₹/box by box size × number of
  // boxes (one per guest). Subtracted from the food total like an extra discount.
  const carrierDiscountNumeric = useMemo(() => {
    if (!reusableCarrierFromState || mealTypeFromState !== "caterbox") return 0;
    return carrierSavingPerBox(dietConfigFromState?.boxType) * Number(guests || 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reusableCarrierFromState, mealTypeFromState, dietConfigFromState, guests]);

  const normalizedCelebrationProducts = useMemo(() => {
    if (!Array.isArray(celebrationProducts)) return [];
    return celebrationProducts.map((p) => normalizeServiceItem(p)).filter(Boolean);
  }, [celebrationProducts]);

  const isLiveCounter = useCallback((product) => {
    if (!product) return false;
    if (Object.prototype.hasOwnProperty.call(product, "isLiveCounter")) return product.isLiveCounter === true;
    return false;
  }, []);

  const computeServicePricing = useCallback(
    (products = []) => {
      if (!Array.isArray(products) || products.length === 0) return { numeric: { total: 0, discount: 0, finalPrice: 0 }, liveBreakdown: [] };

      const liveProducts = products.filter((p) => isLiveCounter(p));
      const otherProducts = products.filter((p) => !isLiveCounter(p));

      const liveBreakdown = liveProducts.map((p) => {
        const extraInfo = p.extraInfo || {};
        const hours = Number(extraInfo.hours ?? p.baseHours ?? p.baseFareHours ?? 0);
        const staff = Number(extraInfo.staff ?? p.baseStaff ?? 0);

        const originalFromHelper = calculateLiveCounterPrice(p, extraInfo, hours, staff);

        const base = Number(p.baseFee || p.baseFare || 0);
        const extraHours = Math.max(0, hours - (p.baseHours || 0));
        const hourCost = extraHours * (p.hourlyRate || p.extraPerHour || 0);
        const extraStaff = Math.max(0, staff - (p.baseStaff || 0));
        const staffCost = extraStaff * (p.extraStaffRate || 0) * Math.max(1, hours || (p.baseHours || 0));

        const choicesObj = extraInfo.choices || {};
        const choicesDetail = Object.entries(choicesObj).map(([k, v]) => {
          const qty = Number(v) || 0;
          const choiceObj = (p.recommendedChoices || []).find((c) => c.key === k);
          const unitPrice = (choiceObj && Number(choiceObj.unitPrice)) || 0;
          const discountAmt = Math.round(unitPrice * 0.05);
          const discountedUnit = unitPrice - discountAmt;
          const costOriginal = qty * unitPrice;
          const costDiscounted = qty * discountedUnit;
          const saving = costOriginal - costDiscounted;
          return { key: k, label: (choiceObj && choiceObj.label) || k, qty, unitPrice, discountedUnit, costOriginal, costDiscounted, saving };
        });

        const choicesCostOriginal = choicesDetail.reduce((s, it) => s + (Number(it.costOriginal) || 0), 0);
        const choicesCostDiscounted = choicesDetail.reduce((s, it) => s + (Number(it.costDiscounted) || 0), 0);
        const choicesSavings = choicesCostOriginal - choicesCostDiscounted;

        const recomputedTotalOriginal = base + hourCost + staffCost + choicesCostOriginal;
        const recomputedTotalDiscounted = base + hourCost + staffCost + choicesCostDiscounted;
        const totalDiscountForProduct = recomputedTotalOriginal - recomputedTotalDiscounted;

        const finalTotalOriginal = Number(recomputedTotalOriginal || originalFromHelper || 0);
        const finalTotalDiscounted = Number(recomputedTotalDiscounted || originalFromHelper || 0);

        return {
          title: p.title || p.name || p.id,
          id: p.id || p.title,
          baseFee: base,
          hours,
          extraHours,
          hourCost,
          staff,
          extraStaff,
          staffCost,
          choicesCostOriginal,
          choicesCostDiscounted,
          choicesSavings,
          choicesDetail,
          totalOriginal: finalTotalOriginal,
          total: finalTotalDiscounted,
          totalDiscountForProduct: Number(totalDiscountForProduct || 0),
          rawProduct: p,
        };
      });

      const safeOtherProducts = otherProducts.map((p) => ensurePriceObject(p));
      const otherPricing = safeOtherProducts.length ? calculateProductPrice(safeOtherProducts) : { total: 0, discount: 0, finalPrice: 0 };

      const liveSumDiscounted = liveBreakdown.reduce((s, b) => s + (Number(b.total) || 0), 0);
      const liveSumOriginal = liveBreakdown.reduce((s, b) => s + (Number(b.totalOriginal) || 0), 0);
      const liveServicesDiscountTotal = liveSumOriginal - liveSumDiscounted;

      const numericTotal = Number(liveSumDiscounted || 0) + Number(otherPricing.total || 0);
      const numericDiscount = Number(otherPricing.discount || 0) + Number(liveServicesDiscountTotal || 0);
      const numericFinal = Number(liveSumDiscounted || 0) + Number(otherPricing.finalPrice || 0);

      return {
        numeric: { total: Number(numericTotal), discount: Number(numericDiscount), finalPrice: Number(numericFinal) },
        liveBreakdown,
        otherPricing,
      };
    },
    [isLiveCounter]
  );

  const foodTotalNumeric = useMemo(() => {
    const explicit = Number(totalPriceFromState || 0);
    if (explicit > 0) return explicit;
    const items = (selectedItemsFromState && Array.isArray(selectedItemsFromState.Items)) ? selectedItemsFromState.Items : [];
    const sum = items.reduce((s, it) => {
      const qty = Number(it.quantity || 1);
      const unit = Number(it.pricePerItem ?? it.unitPrice ?? 0);
      // `it.price` is already a line total (unit × qty); only multiply when we have a real unit price.
      const lineTotal = unit > 0 ? unit * qty : Number(it.price ?? 0);
      return s + lineTotal;
    }, 0);
    return sum;
  }, [totalPriceFromState, selectedItemsFromState]);

  useEffect(() => {
    const foodTotal = Number(foodTotalNumeric || 0);
    const foodDiscountNumeric = getDiscountPrice(foodTotal) + carrierDiscountNumeric;
    const { numeric: serviceNumeric } = computeServicePricing(normalizedCelebrationProducts || []);
    const netFood = Math.max(0, foodTotal - foodDiscountNumeric) + Number(serviceNumeric.finalPrice || 0);
    const finalNumeric = netFood + PLATFORM_FEE + DELIVERY_FEE;

    setProductPricing({
      total: Number(serviceNumeric.total || 0),
      discount: Number(serviceNumeric.discount || 0),
      finalPrice: Number(serviceNumeric.finalPrice || 0),
    });

    const displayPricing = {
      pricepax: toINR(0),
      totalFoodPrice: toINR(foodTotal),
      serviceCharge: toINR(serviceNumeric.total),
      serviceDiscount: toINR(serviceNumeric.discount),
      platformFee: toINR(PLATFORM_FEE),
      deliveryFee: toINR(DELIVERY_FEE),
      totalPrice: toINR(foodTotal + serviceNumeric.total),
      discountPax: toINR(foodDiscountNumeric),
      totalDiscount: toINR(foodDiscountNumeric + (serviceNumeric.discount || 0)),
      finalPrice: toINR(finalNumeric),
    };

    setPricing(displayPricing);
  }, [normalizedCelebrationProducts, foodTotalNumeric, getDiscountPrice, carrierDiscountNumeric, computeServicePricing]);

  // Selected date initialised from location.state.date if present, otherwise null (will show picker)
  const mealSlotForPicker =
    dietConfigFromState?.mealSlot || location.state?.mealSlot || null;

  /*
   * Open on the earliest bookable day at the hour this meal is served, rather
   * than on nothing. The lead time means the first valid date is never
   * today, so an empty field asked the customer to work that rule out before
   * they could pick anything.
   */
  const [selectedDate, setSelectedDate] = useState(() => {
    if (dateFromState) return dateFromState;
    const d = getMinEventDate();
    const w = windowFor(mealSlotForPicker);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate(),
    ).padStart(2, "0")}T${w ? w.preset : "09:00"}`;
  });

  const buildOrderData = useCallback((overrides = {}) => {
    const foodDiscountTotal = Number(getDiscountPrice(foodTotalNumeric || 0) || 0) + carrierDiscountNumeric;
    const netNumeric = Math.max(0, (foodTotalNumeric || 0) - foodDiscountTotal) + Number(productPricing.finalPrice || 0);
    const priceNumeric = {
      totalFoodPrice: Number(foodTotalNumeric || 0),
      foodDiscount: foodDiscountTotal,
      carrierDiscount: carrierDiscountNumeric,
      serviceCharge: Number(productPricing.total || 0),
      serviceDiscount: Number(productPricing.discount || 0),
      platformFee: PLATFORM_FEE,
      deliveryFee: DELIVERY_FEE,
      totalPrice: Number((foodTotalNumeric || 0) + (productPricing.total || 0)),
      totalDiscount: Number(foodDiscountTotal + (productPricing.discount || 0)),
      finalPrice: Number(netNumeric + PLATFORM_FEE + DELIVERY_FEE),
    };

    const menu_sections = getMenuSection();

    const services = (normalizedCelebrationProducts || []).map((s, i) => {
      const base = { id: s.id ?? s.raw?.id ?? makeId("svc", i), title: s.title ?? s.label ?? s.name ?? s.raw?.label ?? "Untitled" };
      if (s.extraInfo) base.extraInfo = s.extraInfo;
      return base;
    });

    // prefer explicit route date (location.state.date) otherwise use selectedDate
    const finalDate = dateFromState ? dateFromState : selectedDate;

    // fulfillment routing: serviceable area (from the pincode) + the vendor(s)
    // behind the chosen items, so ops can assign the order.
    const serviceArea = dietConfigFromState?.serviceArea || "";
    const items = Array.isArray(selectedItemsFromState?.Items) ? selectedItemsFromState.Items : [];
    const vendors = [...new Set(items.map((it) => it && it.vendor).filter(Boolean))];

    // CaterBox has no "event type" — store the chosen packaging type instead so
    // it surfaces correctly on Orders / Track. Buffet keeps the real event type.
    const firstItem = (selectedItemsFromState?.Items || [])[0] || {};
    const isCoBranded = !!firstItem.coBranded;
    const isBiodegradable = !!firstItem.biodegradable;
    const isReusableCarrier = !!reusableCarrierFromState || !!firstItem.reusableCarrier;
    let resolvedEventType = eventTypeFromState ?? null;
    if (mealTypeFromState === "caterbox") {
      resolvedEventType = isCoBranded
        ? "Customized packaging"
        : isBiodegradable
          ? "Biodegradable packaging"
          : isReusableCarrier
            ? "Reusable carriers"
            : "Standard packaging";
    }

    const order = {
      people: Number(guests || 0),
      // buffet: event type from route state; caterbox: packaging type (above)
      eventType: resolvedEventType,
      mealType: mealTypeFromState ?? null,
      // packaging flags persisted so Track/Orders can label reliably
      coBranded: isCoBranded,
      biodegradable: isBiodegradable,
      pincode: String(pincodeFromState || "").trim(),
      serviceArea,
      reusableCarrier: isReusableCarrier,
      vendor: vendors[0] || "",
      vendors,
      price: {
        totalFoodPrice: pricing.totalFoodPrice,
        foodDiscount: pricing.discountPax,
        serviceCharge: pricing.serviceCharge,
        serviceDiscount: pricing.serviceDiscount,
        totalPrice: pricing.totalPrice,
        totalDiscount: pricing.totalDiscount,
        finalPrice: pricing.finalPrice,
        _numeric: priceNumeric,
      },
      special_request: "",
      menu_sections,
      date: finalDate,
      services,
      dietConfig: dietConfigFromState || {},
      customerData: overrides.customerData || {},
    };

    return order;
  }, [pricing, productPricing, foodTotalNumeric, getMenuSection, normalizedCelebrationProducts, guests, selectedDate, dateFromState, eventTypeFromState, mealTypeFromState, dietConfigFromState, getDiscountPrice, carrierDiscountNumeric, pincodeFromState, reusableCarrierFromState, selectedItemsFromState]);

  const [orderData, setOrderData] = useState(() => buildOrderData({}));

  useEffect(() => {
    const next = buildOrderData({ customerData: orderData.customerData || {} });
    if (JSON.stringify(next) !== JSON.stringify(orderData)) {
      setOrderData(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guests, pricing, productPricing, normalizedCelebrationProducts, selectedItemsFromState, dateFromState, selectedDate]);

  const onContentChange = useCallback((content) => {
    setOrderData((prev) => ({ ...prev, special_request: content }));
  }, []);

  const serviceBreakdown = useMemo(() => {
    if (!normalizedCelebrationProducts) return [];
    const { liveBreakdown = [] } = computeServicePricing(normalizedCelebrationProducts);
    return liveBreakdown;
  }, [normalizedCelebrationProducts, computeServicePricing]);

  const nonLiveProducts = useMemo(() => {
    if (!Array.isArray(normalizedCelebrationProducts)) return [];
    return normalizedCelebrationProducts.filter((p) => !isLiveCounter(p));
  }, [normalizedCelebrationProducts, isLiveCounter]);

  const hasNonLiveServices = nonLiveProducts.length > 0;

  /* For CaterBox, show the packaging choice instead of an event type. */
  const packagingLabel = useMemo(() => {
    if (mealTypeFromState !== "caterbox") return null;
    const firstItem = (selectedItemsFromState?.Items || [])[0] || {};
    if (firstItem.coBranded) return "Customized packaging";
    if (firstItem.biodegradable) return "Biodegradable packaging";
    if (reusableCarrierFromState || firstItem.reusableCarrier) return "Reusable carriers";
    return "Standard packaging";
  }, [mealTypeFromState, selectedItemsFromState, reusableCarrierFromState]);

  const orderKindLabel = mealTypeFromState === "buffet"
    ? "buffet order"
    : mealTypeFromState === "caterbox"
      ? "CaterBox order"
      : "order";

  /** The occasion, named as the picker names it ("Birthday", not the raw slug). */
  const occasionLabel = useMemo(() => {
    const raw = eventTypeFromState || dietConfigFromState?.eventType;
    return raw ? occasionFor(raw)?.label || String(raw) : null;
  }, [eventTypeFromState, dietConfigFromState]);

  /** Breakfast / Lunch / Dinner / snacks — the meal, as distinct from the
   *  service line that "Service type" names. */
  const mealSlotLabel = useMemo(() => {
    const slot = dietConfigFromState?.mealSlot || location.state?.mealSlot;
    if (!slot) return null;
    return { "Lunch/Dinner": "Lunch / Dinner", Snacks: "High tea & snacks" }[slot] || slot;
  }, [dietConfigFromState, location.state]);

  /** The product line, shown as "Service type" (Figma 1:3188). */
  const mealTypeLabel =
    mealTypeFromState === "caterbox"
      ? "CaterBox (boxed catering)"
      : mealTypeFromState === "buffet"
        ? "Buffet (with service staff)"
        : null;

  /** The ordered lines, shaped for the rail's FOOD MENU block. */
  const railItems = useMemo(() => {
    const items = Array.isArray(selectedItemsFromState?.Items) ? selectedItemsFromState.Items : [];
    return items.map((it, i) => ({
      id: it.id || `ri-${i}`,
      name: it.name || "Item",
      quantity: Number(it.quantity || 0),
      price: toINR(Number(it.price || 0)),
      isAddOn: !!it.isAddOn,
      // Carried through so the rail can mark veg / non-veg correctly and nest
      // each track's add-ons under the box they belong to. Without these the
      // rail had to assume every food line was vegetarian.
      veg: it.veg,
      dietTrack: it.dietTrack,
      isCombo: !!it.isCombo,
      comboItems: it.comboItems,
      comboCommon: it.comboCommon,
    }));
  }, [selectedItemsFromState]);

  /** Every figure on the rail, pre-formatted. Same arithmetic the order
   *  payload uses — recomputed here rather than parsed back out of `pricing`,
   *  whose values are display strings. */
  const railBill = useMemo(() => {
    const food = Number(foodTotalNumeric || 0);
    const discount = Number(getDiscountPrice(food) || 0) + Number(carrierDiscountNumeric || 0);
    const services = Number(productPricing.finalPrice || 0);
    const net = Math.max(0, food - discount) + services;
    const total = net + PLATFORM_FEE + DELIVERY_FEE;
    const perHead = (n) => (guests > 0 ? toINR(Math.round(n / guests)) : null);
    return {
      food: toINR(food),
      perGuest: perHead(food),
      services: services > 0 ? toINR(services) : null,
      discount: discount > 0 ? toINR(discount) : null,
      platformFee: toINR(PLATFORM_FEE),
      delivery: toINR(DELIVERY_FEE),
      deliveryFree: Number(DELIVERY_FEE) === 0,
      subtotal: toINR(net),
      total: toINR(total),
      perGuestTotal: perHead(total),
    };
  }, [foodTotalNumeric, getDiscountPrice, carrierDiscountNumeric, productPricing, guests]);

  return (
    <>
      <Seo
        title="Confirm Your Order"
        description="Review your event summary, menu, live counters and pricing, then confirm your CaterKart catering order."
        path="/caterbox/checkout"
        noindex
      />
      <Wrapper headertext="Confirm your order" footer={false} bleed>
        <CaterBoxHeader
          backTo="/caterbox/menu"
          // Hand the menu builder back the setup it was opened with, so
          // returning lands on the CaterBox flow rather than a blank one.
          backState={{
            mealType: mealTypeFromState,
            guests: guestsFromState,
            eventType: eventTypeFromState,
            pincode: pincodeFromState,
            dietConfig: dietConfigFromState,
            boxType: dietConfigFromState?.boxType,
            mealSlot: dietConfigFromState?.mealSlot,
            products: servicesFromState,
            reusableCarrier: reusableCarrierFromState,
          }}
          backLabel="Menu builder"
          trail="Checkout"
          note="No payment now · kitchen confirms price"
          maxWidth={1152}
        />

        {/* Figma 1:3163/1:3164 — #fff8f5 ground, 112px top, 1120 of content. */}
        {/* pb-28 on small screens clears the fixed action bar below. */}
        <div className="checkoutPage font-sans min-h-[720px] bg-ck-cream pt-4 sm:pt-6 md:pt-8 lg:pb-12">
          {/* The raw occasion, not `order.eventType` — the order payload
              overwrites that field with the packaging choice for CaterBox. */}
          <OccasionAmbience occasion={eventTypeFromState || dietConfigFromState?.eventType} />

          <div className="mx-auto w-full max-w-[1152px] px-4 sm:px-5 md:px-6">
            <details className="group mb-6 overflow-hidden rounded-[28px] bg-ck-coInk lg:hidden">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-bold uppercase leading-4 tracking-[0.6px] text-ck-coOnDarkMu">
                    Estimated total
                  </span>
                  <span className="flex items-baseline gap-2">
                    <span className="text-[24px] font-bold leading-8 tracking-[-0.3px] text-ck-coAccent">
                      {railBill.total}
                    </span>
                    {railBill.perGuestTotal && (
                      <span className="truncate text-[13px] font-medium text-ck-coOnDarkMu">
                        ≈ {railBill.perGuestTotal} / guest
                      </span>
                    )}
                  </span>
                </span>
                <svg
                  aria-hidden="true" width="14" height="9" viewBox="0 0 12 8" fill="none"
                  stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
                  className="shrink-0 text-ck-gcInkLo transition-transform group-open:rotate-180"
                >
                  <path d="m1 1.5 5 5 5-5" />
                </svg>
              </summary>
              <div className="px-3 pb-3">
                <OrderRail
                  packaging={packagingLabel}
                  mealTypeLabel={mealTypeLabel}
                  occasion={occasionLabel}
                  mealSlotLabel={mealSlotLabel}
                  guests={guests || null}
                  items={railItems}
                  bill={railBill}
                />
              </div>
            </details>

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_453px]">
              {/* ── Left: heading + the three cards ── */}
              <div className="ck-enter flex min-w-0 flex-col gap-6">
                <div className="flex flex-col gap-1 pb-1">
                  <h1 className="text-[28px] font-extrabold leading-[34px] tracking-[-0.5px] text-ck-coInkStrong lg:text-[32px] lg:leading-10 lg:tracking-[-0.8px]">
                    You&apos;re almost done 🎉
                  </h1>
                  <p className="max-w-[576px] text-[14px] font-medium leading-5 text-ck-coMuted lg:text-base lg:leading-6">
                    Review your {orderKindLabel} below, choose a date, and add your details to
                    place it.
                  </p>
                </div>

                {/* 1. Event date & time — only when the route didn't supply one */}
                {!dateFromState && (
                  <section className={`${CARD} gap-4`} aria-label="Select event date and time">
                    <CardHead icon={<IconCalendar size={18} />} title="Event date & time" />
                    <DateTimePicker
                      value={selectedDate}
                      onChange={setSelectedDate}
                      minDate={getMinEventDate()}
                      mealSlot={mealSlotForPicker}
                    />
                    <p className="flex items-start gap-2 rounded-[20px] bg-ck-coWell px-4 py-3 text-[13px] font-medium leading-[18px] text-ck-coMuted">
                      <img src={icNote} alt="" aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                      <span>
                        Orders need at least{' '}
                        <strong className="font-bold text-ck-coAccent">{ORDER_LEAD_DAYS} days</strong> lead
                        time — the earliest selectable date is {ORDER_LEAD_DAYS} days from today.
                      </span>
                    </p>
                  </section>
                )}

                {/* 2. Special requests */}
                <section className={`${CARD} gap-4`}>
                  <CardHead
                    icon={<IconPencil size={18} />}
                    title="Special requests"
                    chip="Optional"
                  />
                  <Textarea onChange={(e) => onContentChange(e.target.value)} />
                </section>

                {/* Live-counter breakdown has no home in the frame's rail; it
                    only ever renders for buffet orders with live counters. */}
                <ServiceBreakdown serviceBreakdown={serviceBreakdown} toINR={toINR} />
                {hasNonLiveServices && <NonLiveServicesList products={nonLiveProducts} />}

                {/* 3. Your details */}
                <section className={`${CARD} gap-6`}>
                  <CardHead icon={<IconUser size={18} />} title="Your details" />
                  <ContactUs
                    orderData={orderData}
                    occasion={eventTypeFromState || dietConfigFromState?.eventType || null}
                    // The pincode this order was built on — pre-filled, and the
                    // thing a change in the form is measured against.
                    configuredPincode={pincodeFromState}
                    onBusyChange={setPlacing}
                  />
                </section>
              </div>

              {/* ── Right: sticky order summary ── */}
              <aside className="hidden lg:sticky lg:top-24 lg:block">
                <OrderRail
                  packaging={packagingLabel}
                  mealTypeLabel={mealTypeLabel}
                  occasion={occasionLabel}
                  mealSlotLabel={mealSlotLabel}
                  guests={guests || null}
                  items={railItems}
                  bill={railBill}
                />
              </aside>
            </div>
          </div>
        </div>

        {/*
          ── Mobile sticky action bar (Figma 374:1072) ──
          The confirm button lives at the foot of the details form, which on a
          phone is several screens down past the calendar and the time slots.
          This keeps the running total and the action in reach the whole way,
          and submits the SAME form rather than duplicating its logic — the
          handler already guards against double submits.
        */}
        {/* Sticky, not fixed — see the note on the configure page's bar. */}
        <div className="sticky bottom-0 z-40 bg-ck-coInk px-4 pb-[calc(13px+env(safe-area-inset-bottom,0px))] pt-3 shadow-[0_-4px_16px_rgba(0,0,0,0.12)] lg:hidden">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-bold uppercase leading-4 tracking-[0.6px] text-ck-coOnDarkMu">
                Estimated total
              </div>
              <div className="truncate text-[24px] font-bold leading-8 tracking-[-0.3px] text-ck-coAccent">
                {railBill.total}
              </div>
            </div>
            <button
              type="button"
              disabled={placing}
              aria-busy={placing}
              onClick={() => document.getElementById('ck-checkout-form')?.requestSubmit()}
              className="inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-full bg-ck-coAccent px-5 text-[15px] font-bold text-ck-coInkStrong transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {placing && <ButtonSpinner size={15} />}
              {placing ? 'Placing order…' : 'Confirm order →'}
            </button>
          </div>
        </div>
      </Wrapper>
    </>
  );
};

export default Checkout;
