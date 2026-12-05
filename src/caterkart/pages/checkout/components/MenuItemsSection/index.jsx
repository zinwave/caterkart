// src/pages/checkout/components/MenuItemsSection/index.jsx
import React from "react";
import { dietOf, isVegItem } from "../../../../utils/orderItems";
import veg_icon from "../../../../assets/veg_icon.webp";
import nonveg_icon from "../../../../assets/nonveg_icon.webp";
import "./styles.scss";

const MenuItemsSection = ({
  selectedItemsCategory = [],
  selectedItemsFromState = {},
  toINR,
  discountRate = 0, // no automatic per-line discount (negotiated at quote time)
}) => {
  // Flatten all selected items across categories into one list.
  const items = selectedItemsCategory.flatMap((cat) =>
    Array.isArray(selectedItemsFromState[cat]) ? selectedItemsFromState[cat] : []
  );

  if (!items.length) return null;

  return (
    <section className="ckMenu">
      <header className="ckMenu__head">
        <span className="ckMenu__icon" aria-hidden="true">🍽️</span>
        <h3 className="ckMenu__title">Food Menu</h3>
        <span className="ckMenu__count">{items.length} {items.length === 1 ? "item" : "items"}</span>
      </header>

      <div className="ckMenu__list">
        {items.map((item, idx) => {
          const qty = Number(item.quantity ?? 0);
          const unitPrice = Number(item.pricePerItem ?? 0);
          // pricePerItem is the unit price; item.price is already a line total — use whichever is valid.
          const itemTotal = unitPrice > 0 ? unitPrice * qty : Number(item.price ?? 0);
          const discount = Math.round(itemTotal * discountRate);
          const discountedTotal = Math.max(0, itemTotal - discount);
          // An add-on belonging to a diet track is still food from that box —
          // a water bottle on the non-veg track carries the red mark. Only
          // order-level extras (packaging, cutlery) get the neutral plus.
          const isVeg = isVegItem(item);
          const isAddOn = dietOf(item) === null;

          return (
            <div className={`ckMenuRow${isAddOn ? " ckMenuRow--addon" : ""}`} key={item.id || `${item.name}-${idx}`}>
              <div className="ckMenuRow__info">
                {isAddOn ? (
                  <span className="ckMenuRow__addonTag" aria-hidden="true">
                    <svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                      <path d="M6 2v8M2 6h8" />
                    </svg>
                  </span>
                ) : (
                  <img
                    className="ckMenuRow__type"
                    src={isVeg ? veg_icon : nonveg_icon}
                    alt={isVeg ? "veg" : "non-veg"}
                  />
                )}
                <span className="ckMenuRow__name">{item.name}{isAddOn && <span className="ckMenuRow__addonBadge">Add-on</span>}</span>
                <span className="ckMenuRow__qty">× {qty}</span>
              </div>

              <div className="ckMenuRow__price">
                {discount > 0 && (
                  <span className="ckMenuRow__orig">{toINR(itemTotal, 0)}</span>
                )}
                <span className="ckMenuRow__final">{toINR(discountedTotal, 0)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default MenuItemsSection;
