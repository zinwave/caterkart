import React from "react";
import { Link } from "react-router-dom";
import { IconHelp, IconReceipt, LogoMark } from "../../../components/icons/Icons";
import IconButton from "../../../components/IconButton";

/**
 * The CaterBox product chrome — a sticky nav bar over a breadcrumb strip,
 * from Figma node 1:1441.
 *
 * App.tsx stands the global header down for every /caterbox route in favour
 * of this one, so any /caterbox page that does NOT mount it ends up with no
 * header at all — which is exactly what happened to the menu builder. Hence
 * one component rather than a copy per page.
 *
 * The step pills that used to sit beside the logo are gone: the breadcrumb
 * below already says where the reader is, and the flow is linear, so letting
 * someone jump to a later step only produced a page with nothing in it.
 *
 * backTo/backLabel: the breadcrumb's return link
 * noteAction: optional {label, onClick} — renders a button inside the note
 *            pill, used by the menu builder to open the vendor profile
 * trail:     where the reader is now, after that link
 * maxWidth:  matched to the page's own content box so the logo, the
 *            breadcrumb and the first column all share one left edge
 */

const CaterBoxHeader = ({
  backTo = "/",
  backLabel = "All options",
  /* Router state for the back link. The breadcrumb is a Link, not history
     back, so without this it pushes a fresh entry with no state and the
     destination has to rebuild itself from storage. */
  backState = null,
  trail = "CaterBox",
  note = "Cooked by our partner kitchens",
  noteAction = null,
  maxWidth = 1152,
}) => {
  const box = { maxWidth: `${maxWidth}px` };

  return (
    <>
      <header className="sticky top-0 z-50 bg-[rgba(255,248,245,0.9)] shadow-[0px_1px_8px_0px_rgba(58,50,45,0.05)] backdrop-blur-[24px]">
        <div className="mx-auto flex h-16 w-full items-center gap-4 px-5 md:px-6" style={box}>
          {/* The same brand lockup the global header uses (Header.tsx), not a
              CaterBox-specific one. This bar stands in for that header on
              /caterbox routes, so a different mark here read as a different
              site mid-flow. */}
          <Link
            to="/"
            className="group flex min-h-[44px] shrink-0 items-center gap-2 transition active:scale-95"
          >
            <LogoMark size={28} />
            {/* Shown on mobile too, at the common header's 14px (Figma
                498:11778) — it was hidden under sm, so the CaterBox flow
                opened on a bare glyph while every other screen had the
                wordmark. */}
            <span className="text-[14px] font-bold leading-none tracking-[-0.24px] text-ck-signInk sm:text-[24px] sm:tracking-[-0.6px]">
              Cater<span className="text-ck-planOrange">Kart</span>
            </span>
          </Link>

          {/*
            Same controls as the global header, in the same order and from the
            same components.

            What is deliberately NOT here is a profile chip. This bar used to
            show a static "SU · Swiggy User" pill, but CaterBox never touches
            the Swiggy account — the customer identifies by phone and OTP at
            checkout — so it asserted a signed-in identity that does not exist
            on these screens. "Track order" takes its place: it is the thing a
            CaterBox customer actually comes back for.
          */}
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <IconButton to="/contact" icon={<IconHelp size={20} />} label="Help" />
            <Link
              to="/caterbox/track"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-[14px] font-semibold text-neutral-700 transition hover:bg-orange-50 hover:text-swiggy-orange active:scale-95"
            >
              <IconReceipt size={16} />
              <span className="hidden sm:inline">Track order</span>
            </Link>
          </div>
        </div>
      </header>

      {/* ── Breadcrumb bar ── */}
      <div className="sticky top-16 z-40 border-b border-[rgba(222,193,176,0.3)] bg-ck-cream/90 backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-full items-center gap-2 px-5 md:px-6" style={box}>
          <Link
            to={backTo}
            state={backState || undefined}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-bold text-ck-body transition hover:text-ck-orange"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 18l-6-6 6-6" /></svg>
            {backLabel}
          </Link>
          <span className="text-[rgba(87,66,54,0.35)]">/</span>
          <span className="text-[13px] font-extrabold text-ck-inkDeep">{trail}</span>
          {note && (
            <span className="ml-auto hidden items-center gap-1.5 rounded-full bg-ck-chipIdle px-3 py-1 text-[11px] font-extrabold text-ck-rustDeep sm:inline-flex">
              {note}
              {/* "Cooked by our partner kitchens" is the claim; the eye is the
                  receipt — who that kitchen is, and the licence to prove it. */}
              {noteAction && (
                <button
                  type="button"
                  onClick={noteAction.onClick}
                  aria-label={noteAction.label}
                  title={noteAction.label}
                  className="-mr-1 grid size-5 place-items-center rounded-full text-ck-rustDeep transition hover:bg-ck-clay"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </button>
              )}
            </span>
          )}
        </div>
      </div>
    </>
  );
};

export default React.memo(CaterBoxHeader);
