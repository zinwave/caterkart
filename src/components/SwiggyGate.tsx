import { ReactNode } from 'react';
import { useSwiggy } from '../state/SwiggyContext';
import AddressPicker from './AddressPicker';
import AddAddressForm from './AddAddressForm';
import { Link } from 'react-router-dom';
import { IconMapPin, IconUtensils } from './icons/Icons';
import Spinner from './Spinner';
// Figma 505:15835 — the sign-in frame's own glyphs. The one exception is the
// mark on the Continue button: the frame reuses the address pin there (the
// identical asset the delivery-address field uses), which on a "Continue with
// Swiggy" button reads as a location picker. The real Swiggy logo goes in
// instead, oversized inside the circular well because its PNG has opaque
// white corners that a clip would otherwise slice through.
import icSwiggyMark from '../assets/home2/card-swiggy-icon.png';
import icArrow from '../assets/signin/arrow.svg';
import icLink from '../assets/signin/f-link.svg';
import icSync from '../assets/signin/f-sync.svg';
import icSplit from '../assets/signin/f-split.svg';
import icShield from '../assets/signin/shield.svg';

/**
 * The frame's page ground: #faf8f5 with a warm bloom behind the headline.
 * Shared by sign-in and the Swiggy-outage screen, which is the same screen
 * with a different thing to say.
 */
const GATE_BG =
  'min-h-[calc(100vh-56px)] bg-[#faf8f5] bg-[radial-gradient(ellipse_81%_73%_at_50%_20%,#fff3eb_0%,#faf8f5_65%)]';

/** Pill → headline → lede. The frame opens both screens with this stack. */
function GateHead({ tag, title, children }: { tag: string; title: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <span className="inline-flex items-center gap-2 rounded-full bg-[#fff3eb] px-3 py-1">
        <span className="size-2 rounded-full bg-[#f5721e]" />
        <span className="text-[11px] font-bold uppercase leading-[14px] tracking-[0.5px] text-[#8c3b0b]">
          {tag}
        </span>
      </span>
      <h1 className="text-center text-[36px] font-extrabold leading-[42px] tracking-[-0.8px] text-[#241c18]">
        {title}
      </h1>
      <p className="text-center text-[15px] leading-[22px] text-[#6f655e]">{children}</p>
    </div>
  );
}

/** One of the three rows inside the white card. */
function GateFeature({ icon, title, body }: { icon: string; title: string; body: string }) {
  return (
    <div className="flex items-start gap-3.5">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#fff3eb]">
        <img src={icon} alt="" aria-hidden="true" width={20} height={20} className="size-5" />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 className="text-[14px] font-semibold leading-[18px] text-[#241c18]">{title}</h2>
        <p className="text-[12px] leading-[17px] text-[#6f655e]">{body}</p>
      </div>
    </div>
  );
}

/**
 * Blocks the food flow until we have (a) a Swiggy grant and (b) a delivery
 * address. Both are hard requirements of the Swiggy MCP, not UX preferences:
 * every tool call needs a bearer token, and nearly every one needs an addressId.
 *
 * The zero-address case is real, not defensive: Swiggy's login now creates an
 * account for a first-time visitor, and a brand-new account has no saved
 * addresses at all. Before `create_address` existed on the MCP that was a dead
 * end — the only fix was to go install the Swiggy app.
 */
export default function SwiggyGate({ children }: { children: ReactNode }) {
  const { connected, addressId, connect, error, addresses, loadingAddresses, refresh } = useSwiggy();

  // Still checking.
  if (connected === null) {
    return (
      <div className="max-w-md mx-auto px-5 py-20 grid place-items-center">
        <div className="flex items-center gap-2 text-ink-tertiary text-sm font-semibold">
          <Spinner />
          Checking your Swiggy connection…
        </div>
      </div>
    );
  }

  if (!connected) {
    return (
      <div className={GATE_BG}>
        <div className="mx-auto flex max-w-[480px] flex-col items-center gap-6 px-6 py-16">
          {/*
            The frame prints the same "orders on your own Swiggy account"
            sentence twice — once as the lede and again inside the card. It
            is kept once; the card's slot carries the OTP / new-account fact
            instead, which is the thing a first-time visitor actually needs.
          */}
          <GateHead tag="Shared dining made simple" title={<>Sign in to<br />order together</>}>
            CaterKart orders on{' '}
            <b className="font-bold text-[#241c18]">your own Swiggy account</b>, so it&rsquo;s your
            addresses, your payments and your order history — we just coordinate the group.
          </GateHead>

          <div className="flex w-full flex-col gap-5 rounded-[24px] bg-white p-5 drop-shadow-[0px_8px_15px_#241c180f]">
            <div className="flex flex-col gap-3">
              <button
                onClick={() => void connect()}
                className="flex min-h-[56px] w-full items-center justify-center gap-3 rounded-full border border-[#f5721e] bg-white px-[21px] py-3 transition hover:bg-[#fff8f3] active:scale-[0.995]"
              >
                <span className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-[#fff3eb]">
                  <img
                    src={icSwiggyMark}
                    alt=""
                    aria-hidden="true"
                    className="absolute left-[-10.4%] top-[-6.98%] h-[114.73%] w-[118.4%] max-w-none"
                  />
                </span>
                <span className="text-[15px] font-semibold leading-5 text-[#241c18]">
                  Continue with Swiggy
                </span>
                <img src={icArrow} alt="" aria-hidden="true" width={18} height={18} className="size-[18px] shrink-0" />
              </button>

              {error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-center text-[12px] font-semibold leading-[17px] text-swiggy-red">
                  {error}
                </p>
              )}

              <p className="text-center text-[12px] leading-[17px] text-[#6f655e]">
                Sign in with your phone and OTP — if you don&rsquo;t have a Swiggy account yet, the
                same step creates one. We&rsquo;ll keep you signed in until you disconnect.
              </p>
            </div>

            <div className="h-px w-full border-t border-[#e8e2dc]" />

            <div className="flex flex-col gap-4">
              <GateFeature
                icon={icLink}
                title="Friends order from a link"
                body="They pick their own dishes. No app, no account, nothing to install."
              />
              <GateFeature
                icon={icSync}
                title="Everything arrives together"
                body="We stagger each restaurant so the whole table lands at one moment."
              />
              <GateFeature
                icon={icSplit}
                title="The bill splits itself"
                body="Evenly or by what each person ate, settled over UPI afterwards."
              />
            </div>
          </div>

          <div className="flex items-start gap-2 px-2">
            <img src={icShield} alt="" aria-hidden="true" width={16} height={16} className="mt-0.5 size-4 shrink-0" />
            <p className="text-[12px] leading-[17px] text-[#6f655e]">
              Swiggy signs you in — CaterKart never sees your password. Your access token is
              encrypted on our server and never reaches your browser.
            </p>
          </div>
        </div>
      </div>
    );
  }

  /*
    Connected, but Swiggy will not answer — an outage, or the rate limit the
    MCP client now surfaces as 429.

    This used to apologise and offer a retry, which left the visitor with
    nothing to do but press a button that was likely to fail again. It still
    says plainly that the fault is Swiggy's and that their account is fine,
    but the page now leads somewhere: CaterBox is our own kitchen, needs no
    Swiggy grant at all, and is genuinely the better thing to do right now.
  */
  if (connected && error && addresses.length === 0 && !loadingAddresses) {
    return (
      <div className={GATE_BG}>
        <div className="mx-auto flex max-w-[480px] animate-fade-in-up flex-col items-center gap-6 px-6 py-16">
          <GateHead tag="Swiggy is unreachable" title="Swiggy is having a moment">
            They aren&rsquo;t responding right now, so we can&rsquo;t load restaurants. Nothing is
            wrong on your side —{' '}
            <b className="font-bold text-[#241c18]">you&rsquo;re still signed in</b>, and we&rsquo;ll
            pick straight back up when they&rsquo;re back.
          </GateHead>

          {/* The pivot: our own kitchen, which does not depend on Swiggy at all. */}
          <div className="flex w-full flex-col gap-5 rounded-[24px] bg-white p-5 drop-shadow-[0px_8px_15px_#241c180f]">
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-3.5">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#fff3eb] text-[#f5721e]">
                  <IconUtensils size={20} />
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <h2 className="text-[14px] font-semibold leading-[18px] text-[#241c18]">
                    Meanwhile — order meal boxes
                  </h2>
                  <p className="text-[12px] leading-[17px] text-[#6f655e]">
                    CaterBox is our own FSSAI-licensed kitchen. Build a box exactly how you want it
                    — your combos, your packaging, your headcount — with no Swiggy needed.
                  </p>
                </div>
              </div>

              <Link
                to="/caterbox"
                className="flex min-h-[56px] w-full items-center justify-center gap-3 rounded-full border border-[#f5721e] bg-white px-[21px] py-3 transition hover:bg-[#fff8f3] active:scale-[0.995]"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#fff3eb] text-[#f5721e]">
                  <IconUtensils size={18} />
                </span>
                <span className="text-[15px] font-semibold leading-5 text-[#241c18]">
                  Explore the CaterBox menu
                </span>
                <img src={icArrow} alt="" aria-hidden="true" width={18} height={18} className="size-[18px] shrink-0" />
              </Link>
            </div>

            <div className="h-px w-full border-t border-[#e8e2dc]" />

            <div className="flex flex-col items-center gap-2">
              <button
                onClick={() => void refresh()}
                className="inline-flex min-h-[44px] items-center text-[14px] font-semibold text-[#6f655e] underline-offset-4 transition hover:text-[#241c18] hover:underline"
              >
                Or try Swiggy again
              </button>
              {/* The specific reason, for anyone who wants it — not the headline. */}
              {error && (
                <p className="text-center text-[12px] leading-[17px] text-ck-vdNote">{error}</p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-2 px-2">
            <img src={icShield} alt="" aria-hidden="true" width={16} height={16} className="mt-0.5 size-4 shrink-0" />
            <p className="text-[12px] leading-[17px] text-[#6f655e]">
              Your Swiggy connection is untouched — nothing has been signed out and no order has
              been placed. This page refreshes itself the moment Swiggy answers again.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Connected with NOTHING saved — the shape of a first-ever sign-in. Without
  // this branch the component falls through to `children` with a null
  // addressId, and every downstream Swiggy call fails on a missing address.
  if (!loadingAddresses && addresses.length === 0) {
    return (
      <div className="max-w-md mx-auto px-5 py-16">
        <div className="card p-6">
          <div className="w-14 h-14 rounded-2xl bg-orange-50 text-swiggy-orange grid place-items-center mx-auto">
            <IconMapPin size={26} />
          </div>
          <h2 className="mt-4 text-xl font-black tracking-tight text-ink-primary text-center">
            Where should we deliver?
          </h2>
          <p className="mt-2 mb-5 text-sm text-ink-secondary leading-relaxed text-center">
            Your Swiggy account doesn't have a saved address yet. Add one here and we'll save it to
            your account — no need to open the Swiggy app.
          </p>
          <AddAddressForm />
        </div>
      </div>
    );
  }

  // Connected with addresses, but none chosen yet — Swiggy can't search without one.
  if (!addressId && !loadingAddresses && addresses.length > 0) {
    return (
      <div className="max-w-md mx-auto px-5 py-16">
        <div className="flex items-center gap-2 mb-3">
          <IconMapPin size={16} className="text-swiggy-orange" />
          <h2 className="font-black tracking-tight text-ink-primary">Where are we delivering?</h2>
        </div>
        <p className="text-sm text-ink-secondary mb-4">
          Pick one of your saved Swiggy addresses — every restaurant, menu and price depends on it.
        </p>
        <AddressPicker />
      </div>
    );
  }

  return <>{children}</>;
}
