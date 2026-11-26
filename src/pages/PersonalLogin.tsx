import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { usePersonalAuth } from '../state/PersonalAuthContext';
import { SHOW_WORK } from '../config/features';

import swiggyMark from '../assets/login/swiggy-mark.svg';
import ctaArrow from '../assets/login/cta-arrow.svg';
import lockIcon from '../assets/login/lock.svg';
import iconFriends from '../assets/login/reason-friends.svg';
import iconTogether from '../assets/login/reason-together.svg';
import iconSplit from '../assets/login/reason-split.svg';

// =====================================================
// Personal sign-in — one button, straight to Swiggy.
//
// Styled from Figma node 1:1934 (1280 × 1024). Column 520 wide, card radius
// 48, and the primary action is a 64px pill whose orange outline is a 2px
// box-shadow ring rather than a border — so the ring sits outside the button
// and does not change its height.
//
// No phone + OTP of our own: Swiggy runs exactly that flow, and the app cannot
// fetch a menu or place an order without their grant. A second login would ask
// for a phone number we can neither verify nor use. So the page has one job —
// explain why Swiggy is the way in, and get out of the way.
//
// The global header renders above this (the frame shows it); the footer is
// suppressed for /login in App.tsx, matching the frame.
// =====================================================

/**
 * Each icon carries the size the frame draws it at. The exported SVGs are
 * not square — reason-friends is 22x11 — and Figma centres each at its
 * natural size inside the 44px tile, so a square box would squash it.
 */
const REASONS = [
  {
    icon: iconFriends, w: '22px', h: '11px',
    title: 'Friends order from a link',
    body: 'They pick their own dishes. No app, no account, nothing to install.',
  },
  {
    icon: iconTogether, w: '18.33px', h: '18.33px',
    title: 'Everything arrives together',
    body: 'We stagger each restaurant so the whole table lands at one moment.',
  },
  {
    icon: iconSplit, w: '16.5px', h: '18.33px',
    title: 'The bill splits itself',
    body: 'Evenly or by what each person ate, settled over UPI afterwards.',
  },
];

export default function PersonalLogin() {
  const nav = useNavigate();
  const loc = useLocation();
  const { user, loading, signIn, error } = usePersonalAuth();
  const from = (loc.state as { from?: string } | null)?.from || '/create';

  const [busy, setBusy] = useState(false);

  // Already signed in — either a live session on load, or the bounce back from
  // the OAuth callback, which lands here before the router settles.
  useEffect(() => {
    if (!loading && user) nav(from, { replace: true });
  }, [loading, user, from, nav]);

  const start = async () => {
    setBusy(true);
    try {
      // Sends the browser to Swiggy; this page unmounts. `busy` stays true so
      // the button cannot be double-clicked during the redirect.
      await signIn(`${window.location.origin}${from}`);
    } catch {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-ck-cream">
      <div className="grid flex-1 place-items-center px-5 py-12">
        <div className="flex w-full max-w-[520px] flex-col items-center">
          {/* ── Headline block ── */}
          <span className="flex items-center gap-1 rounded-full bg-ck-signBadge px-3 py-1 drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-ck-orange" />
            <span className="text-[11px] font-bold uppercase leading-[14px] tracking-[0.55px] text-[#231915]">
              Shared dining made simple
            </span>
          </span>

          <h1 className="mt-4 text-center text-[32px] font-extrabold leading-[38px] tracking-[-0.8px] text-ck-signInk sm:text-[44px] sm:leading-[50.6px] sm:tracking-[-1.1px]">
            Sign in to order together
          </h1>

          <p className="mt-3 text-center text-[15px] font-medium leading-[23px] text-ck-signBody sm:text-[16px]">
            CaterKart orders on{' '}
            <span className="font-bold text-ck-signInk">your own Swiggy account</span>, so
            it&rsquo;s your addresses, your payments and your order history — we just
            coordinate the group.
          </p>

          {/* ── Main interaction card ── */}
          <div className="mt-8 w-full rounded-[48px] bg-white p-6 shadow-[0px_4px_24px_-2px_rgba(58,47,42,0.06),0px_20px_48px_-12px_rgba(58,47,42,0.08)] sm:p-8">
            {/*
              The orange outline is a 2px box-shadow ring, not a border: a
              border would eat into the 64px height the frame specifies.
            */}
            <button
              onClick={start}
              disabled={busy || loading}
              className="flex h-16 w-full items-center justify-center gap-3 rounded-full bg-white px-6 text-[18px] font-bold tracking-[-0.18px] text-ck-signInk shadow-[0px_0px_0px_2px_#f97f1a,0px_4px_20px_0px_rgba(249,127,26,0.18)] transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy || loading ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-ck-signBadge border-t-ck-orange" />
                  Taking you to Swiggy…
                </>
              ) : (
                <>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ck-signTint">
                    <img src={swiggyMark} alt="" className="w-[13.33px] h-[16.67px]" />
                  </span>
                  Continue with Swiggy
                  <img src={ctaArrow} alt="" className="w-[14.67px] h-[14.67px]" />
                </>
              )}
            </button>

            {error && (
              <div
                role="alert"
                className="mt-3.5 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-[13px] font-medium text-swiggy-red"
              >
                {error}
              </div>
            )}

            <p className="px-2 pb-3 pt-4 text-center text-[13px] leading-[19px] text-ck-signBody">
              New to CaterKart? The same button signs you up — there&rsquo;s no separate
              account to create.
            </p>

            <div className="h-px w-full bg-[rgba(239,220,212,0.8)]" />

            <ul className="flex flex-col gap-5 pt-6">
              {REASONS.map((r) => (
                <li key={r.title} className="flex items-start gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-[16px] bg-ck-signBadge">
                    <img src={r.icon} alt="" style={{ width: r.w, height: r.h }} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[16px] font-bold leading-[22px] tracking-[-0.4px] text-ck-signInk">
                      {r.title}
                    </span>
                    <span className="mt-0.5 block text-[14px] leading-[19.25px] text-ck-signBody">
                      {r.body}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* ── Security note ── */}
          <p className="mt-5 flex items-start justify-center gap-2 px-2 text-center text-[12.5px] leading-[18px] text-ck-signBody">
            <img src={lockIcon} alt="" className="mt-0.5 shrink-0 w-[10.67px] h-[14px]" />
            <span>
              Swiggy signs you in — CaterKart never sees your password. Your access token
              is encrypted on our server and never reaches your browser.
            </span>
          </p>

          {SHOW_WORK && (
            <p className="mt-5 text-center text-[12.5px] text-ck-signBody">
              Ordering for a team?{' '}
              <Link to="/work/login" className="font-bold text-ck-orange hover:underline">
                CaterKart for Work
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
