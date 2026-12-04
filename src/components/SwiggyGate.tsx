import { ReactNode } from 'react';
import { useSwiggy } from '../state/SwiggyContext';
import AddressPicker from './AddressPicker';
import AddAddressForm from './AddAddressForm';
import { Link } from 'react-router-dom';
import { IconBolt, IconMapPin, IconArrowRight, IconUtensils } from './icons/Icons';
import Spinner from './Spinner';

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
      <div className="max-w-md mx-auto px-5 py-16">
        <div className="card p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-orange-50 text-swiggy-orange grid place-items-center mx-auto">
            <IconBolt size={26} />
          </div>
          <h2 className="mt-4 text-xl font-black tracking-tight text-ink-primary">
            Continue with Swiggy
          </h2>
          <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
            CaterKart orders through Swiggy on your behalf. Sign in with your phone and OTP — and if
            you don't have a Swiggy account yet, the same step creates one. We never see your
            password, and the session stays on our server, never in this browser.
          </p>
          {error && (
            <p className="mt-3 text-xs font-semibold text-swiggy-red bg-red-50 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          <button onClick={() => void connect()} className="btn-primary w-full mt-5">
            Continue with Swiggy
          </button>
          <p className="mt-3 text-[11px] text-ink-tertiary">
            We'll keep you signed in — you'll only do this again if you disconnect.
          </p>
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
      <div className="mx-auto max-w-lg px-5 py-16">
        <div className="animate-fade-in-up rounded-3xl bg-white p-7 text-center shadow-[0_16px_48px_rgba(56,47,43,0.12)]">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 text-amber-600">
            <IconBolt size={26} />
          </div>
          <h2 className="mt-4 text-[22px] font-extrabold tracking-[-0.5px] text-ck-planInk">
            Swiggy is having a moment
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-[15px] leading-6 text-ck-ocLabel">
            They aren’t responding right now, so we can’t load restaurants. Nothing is wrong on
            your side — you’re still signed in, and we’ll pick straight back up when they’re back.
          </p>

          {/* The pivot: our own kitchen, which does not depend on Swiggy at all. */}
          <div className="mt-7 rounded-2xl bg-ck-ocPeach/60 p-5 text-left">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-ck-planOrange shadow-[0_1px_2px_rgba(56,47,43,0.06)]">
                <IconUtensils size={20} />
              </span>
              <div className="min-w-0">
                <div className="text-[15px] font-bold text-ck-planInk">
                  Meanwhile — order meal boxes
                </div>
                <p className="mt-1 text-[14px] leading-5 text-ck-ocLabel">
                  CaterBox is our own FSSAI-licensed kitchen. Build a box exactly how you want it —
                  your combos, your packaging, your headcount — with no Swiggy needed.
                </p>
              </div>
            </div>
            <Link
              to="/caterbox"
              className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ck-planOrange text-[15px] font-bold text-ck-planInk shadow-[0_8px_24px_-4px_rgba(249,127,26,0.35)] transition hover:brightness-105"
            >
              Explore the CaterBox menu
              <IconArrowRight size={15} />
            </Link>
          </div>

          <button
            onClick={() => void refresh()}
            className="mt-4 text-[14px] font-semibold text-ck-ocLabel underline-offset-4 transition hover:text-ck-planInk hover:underline"
          >
            Or try Swiggy again
          </button>

          {/* The specific reason, for anyone who wants it — not the headline. */}
          {error && (
            <p className="mt-4 text-[12px] leading-4 text-ck-vdNote">{error}</p>
          )}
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
