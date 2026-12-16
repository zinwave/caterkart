import { useState } from 'react';
import type { Dish } from '../lib/mcp/types';
import { FoodImage } from './RestaurantCard';
import { IconStar, IconPlus } from './icons/Icons';

type Props = {
  dish: Dish;
  /** How many of this dish the currently-picking member already has. 0 = not in cart. */
  qty: number;
  onAdd: () => void;
  onInc: () => void;
  onDec: () => void;
  /** e.g. restaurant closed on Swiggy — row renders but can't be added to. */
  disabled?: boolean;
};

export default function DishRow({ dish, qty, onAdd, onInc, onDec, disabled = false }: Props) {
  const [bumped, setBumped] = useState(false);
  const available = dish.inStock && !disabled;
  const inCart = qty > 0;

  function bump() {
    setBumped(true);
    setTimeout(() => setBumped(false), 350);
  }

  function handleAdd() {
    if (!available) return;
    bump();
    onAdd();
  }

  function handleInc() {
    if (!available) return;
    bump();
    onInc();
  }

  return (
    <div className={`flex items-start gap-4 border-t border-ck-ocHair py-5 first:border-0 sm:gap-4 sm:border-0 sm:py-4 ${dish.inStock ? '' : 'opacity-50'}`}>
      <div className="flex-1 min-w-0 flex flex-col gap-0.5 sm:block sm:gap-0">
        <div className="flex flex-wrap content-center items-center gap-2">
          {/* Veg / non-veg mark */}
          <span
            className={`inline-grid place-items-center size-4 rounded-[8px] border p-px sm:w-3.5 sm:h-3.5 sm:rounded-none sm:border-[1.5px] sm:p-0 ${
              dish.veg ? 'border-[#15803d] sm:border-swiggy-green' : 'border-[#ba1a1a] sm:border-swiggy-red'
            }`}
          >
            <span
              className={`size-2 rounded-full sm:w-1.5 sm:h-1.5 ${dish.veg ? 'bg-[#15803d] sm:bg-swiggy-green' : 'bg-[#ba1a1a] sm:bg-swiggy-red'}`}
            />
          </span>
          {dish.bestseller && (
            <span className="inline-flex items-center gap-1 rounded-[16px] bg-ck-coField px-2 py-0.5 text-[12px] font-bold leading-4 tracking-[0.6px] text-[#b54708] sm:rounded sm:bg-amber-50 sm:px-1.5 sm:text-[10px] sm:tracking-normal sm:text-amber-700">
              <IconStar size={10} className="hidden sm:block" /> Bestseller
            </span>
          )}
          {dish.rating && (
            <span className="inline-flex items-center gap-0.5 rounded-[16px] bg-[#dcfce7] px-2 py-0.5 text-[12px] font-bold leading-4 tracking-[0.6px] text-[#14532d] sm:rounded-none sm:bg-transparent sm:px-0 sm:text-[10px] sm:tracking-normal sm:text-green-700">
              <IconStar size={10} /> {dish.rating}
            </span>
          )}
          {inCart && (
            <span className="chip chip-orange text-[10px] py-0.5">
              {qty} in cart
            </span>
          )}
        </div>

        <div className="pt-1 text-[16px] font-bold leading-[22px] text-ck-coInkStrong sm:mt-1.5 sm:pt-0 sm:text-base sm:leading-tight sm:text-ink-primary">{dish.name}</div>
        <div className="text-[16px] font-bold leading-[22px] tabular-nums text-ck-coInkStrong sm:mt-1 sm:text-sm sm:text-ink-primary">
          ₹{dish.price}
          {inCart && (
            <span className="ml-1.5 text-[11px] font-semibold text-ink-tertiary">
              ₹{dish.price * qty} total
            </span>
          )}
        </div>
        {dish.description && (
          <div className="line-clamp-2 pt-1 text-[13px] font-medium leading-[18px] text-ck-coMuted sm:mt-1.5 sm:pt-0 sm:text-xs sm:font-normal sm:leading-relaxed sm:text-ink-tertiary">
            {dish.description}
          </div>
        )}
      </div>

      {/* Image + floating ADD / stepper (Swiggy pattern) */}
      <div className="relative shrink-0 w-24 pb-4 sm:pb-0">
        <FoodImage
          src={dish.imageUrl}
          alt={dish.name}
          className={`w-24 h-24 rounded-[24px] border border-ck-ocHair transition-transform sm:rounded-2xl sm:shadow-card sm:border-line-subtle ${
            bumped ? 'scale-95' : ''
          }`}
        />

        {!dish.inStock ? (
          <button
            disabled
            className="absolute bottom-0 left-[7.6%] right-[7.61%] inline-flex min-h-[44px] cursor-not-allowed items-center justify-center rounded-[24px] border border-line-default bg-white px-[21px] py-[13px] text-[13px] font-bold uppercase text-ink-tertiary shadow-[0px_4px_6px_-1px_#0000001a] sm:-bottom-3 sm:left-1/2 sm:right-auto sm:min-h-0 sm:-translate-x-1/2 sm:rounded-lg sm:px-4 sm:py-1.5 sm:text-sm sm:font-black sm:tracking-wide sm:shadow-pop"
          >
            Sold out
          </button>
        ) : inCart ? (
          <div
            className={`absolute bottom-0 left-[7.6%] right-[7.61%] flex min-h-[44px] items-center justify-center overflow-hidden rounded-[24px] border border-[#c3a596] bg-white shadow-[0px_4px_6px_-1px_#0000001a,0px_2px_4px_-2px_#0000001a] sm:-bottom-3 sm:left-1/2 sm:right-auto sm:min-h-0 sm:-translate-x-1/2 sm:rounded-lg sm:border-swiggy-green sm:shadow-pop ${
              bumped ? 'animate-pop' : ''
            }`}
          >
            <button
              onClick={onDec}
              aria-label={`Remove one ${dish.name}`}
              className="px-2.5 py-1.5 text-swiggy-green font-black text-sm leading-none hover:bg-green-50 active:scale-95 transition"
            >
              −
            </button>
            <span className="px-1 min-w-[1.5rem] text-center text-sm font-black text-swiggy-green tabular-nums leading-none">
              {qty}
            </span>
            <button
              onClick={handleInc}
              disabled={disabled}
              aria-label={`Add one more ${dish.name}`}
              className="px-2.5 py-1.5 text-swiggy-green font-black text-sm leading-none hover:bg-green-50 active:scale-95 transition disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed"
            >
              +
            </button>
          </div>
        ) : (
          <button
            onClick={handleAdd}
            disabled={!available}
            className={`absolute bottom-0 left-[7.6%] right-[7.61%] inline-flex min-h-[44px] items-center justify-center gap-1 rounded-[24px] border bg-white px-[21px] py-[13px] text-[13px] font-bold shadow-[0px_4px_6px_-1px_#0000001a,0px_2px_4px_-2px_#0000001a] transition-all sm:-bottom-3 sm:left-1/2 sm:right-auto sm:min-h-0 sm:-translate-x-1/2 sm:rounded-lg sm:px-4 sm:py-1.5 sm:text-sm sm:font-black sm:uppercase sm:tracking-wide sm:shadow-pop ${
              available
                ? 'border-[#c3a596] text-[#b54708] hover:bg-ck-coWell active:scale-95 sm:border-swiggy-green sm:text-swiggy-green sm:hover:bg-green-50'
                : 'border-line-default text-ink-tertiary cursor-not-allowed'
            } ${bumped ? 'animate-pop' : ''}`}
          >
            <span className="sm:hidden">ADD +</span>
            <span className="hidden sm:contents">Add <IconPlus size={14} /></span>
          </button>
        )}
      </div>
    </div>
  );
}
