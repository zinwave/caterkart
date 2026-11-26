import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useCelebration } from '../state/CelebrationContext';
import { useSwiggy } from '../state/SwiggyContext';
import { useOrders } from '../hooks/useSwiggyData';
import { usePersonalAuth, initialsFor } from '../state/PersonalAuthContext';
import IconButton from './IconButton';
import { ProfileMenu, type ProfileMenuItem } from './common';
import {
  IconChevronDown, IconHelp, IconHome, IconMapPin, IconReceipt, IconStore, IconBriefcase, IconCheck, LogoMark,
} from './icons/Icons';
import { SHOW_WORK } from '../config/features';
import { useAdminAuth, isVendor } from '../caterkart/components/adminAuth/context.jsx';

// Delivery addresses come from the user's real Swiggy account (SwiggyContext),
// not a hardcoded list — Swiggy owns the address book and requires the addressId.

export default function Header() {
  const loc = useLocation();
  const nav = useNavigate();
  const { host } = useCelebration();
  const { address, addresses, setAddressId, addressId } = useSwiggy();
  // Real Swiggy orders currently in flight.
  const { data: activeOrders } = useOrders(true);
  const { user, signOut } = usePersonalAuth();

  const [locOpen, setLocOpen] = useState(false);

  /*
    The ops console used to render its own header directly under this one —
    two brand bars, two rows of chrome, on every admin screen. Its nav lives
    here now instead, as a tab strip on /admin like /create has.
  */
  // context.jsx is untyped JS, so the null-default makes TS infer `never`.
  // Name the shape at the boundary rather than reaching for `any`.
  const { profile: admin, logout: adminLogout } = useAdminAuth() as {
    profile: { isAdmin?: boolean; type?: string; name?: string; vendorName?: string } | null;
    logout: () => void;
  };
  const inAdmin = loc.pathname === '/admin' || loc.pathname.startsWith('/admin/');
  const showAdminTabs = inAdmin && !!admin?.isAdmin;

  const onHome = loc.pathname === '/';
  const onCreate = loc.pathname === '/create';
  // CaterBox is our own kitchen: it never uses the Swiggy account, and the
  // customer identifies by phone + OTP at checkout. A profile menu offering to
  // sign out of a Swiggy session would be meaningless on those screens.
  const inCaterBox = loc.pathname === '/caterbox' || loc.pathname.startsWith('/caterbox/');
  const activeOrdersCount = activeOrders.length;

  // Auto focus the search input when search opens

  return (
    <header className="sticky top-0 z-30">
      {/* Cream glass, no hairline — the frame separates with a soft shadow */}
      <div className="bg-ck-cream/90 backdrop-blur-[24px] shadow-[0_1px_8px_rgba(58,47,42,0.06)]">
        {/* Row 1 — brand · switch · icons (mirrors the Work header) */}
        <div className="max-w-[1152px] mx-auto px-5 md:px-6 h-[72px] flex items-center gap-3">
          {/*
            Brand — deliberately just the mark and the wordmark.
            The "Personal" tag was redundant (the ModeSwitch beside it already
            says Personal / Work) and "powered by Swiggy" already lives in the
            footer, so the header carried the same two claims twice.
          */}
          <Link
            to="/"
            className="flex items-center gap-2 group shrink-0 active:scale-95 transition"
          >
            <LogoMark
              size={40}
              tone="plan"
              className="drop-shadow-[0_4px_12px_rgba(249,127,26,0.3)] transition-transform group-hover:scale-105 group-hover:rotate-[-4deg]"
            />
            <span className="font-bold text-[24px] tracking-[-0.6px] text-ck-signInk hidden sm:block leading-none">
              Cater<span className="text-ck-planOrange">Kart</span>
            </span>
          </Link>

          {/* Personal / Work switch removed for the demo (personal-only). */}

          {/* Right cluster */}
          <div className="ml-auto flex items-center gap-1">
            <IconButton
              icon={<IconHelp size={20} />}
              label="Help"
              className="hidden md:inline-grid"
            />

            {!inCaterBox && (
            <ProfileMenu
              initials={user ? initialsFor(user.name) : host.initials}
              color="bg-ck-planOrange"
              name={user?.name ?? host.name}
              // `phone` is Swiggy's own masked hint ("****0778") and is absent
              // until we've read it off an address, so it must not be
              // interpolated blind — that rendered a literal "+91 null".
              subtitle={user ? (user.phone ? `+91 ${user.phone}` : 'Swiggy connected') : 'Guest'}
              items={[
                { key: 'orders', label: 'My orders', to: '/orders' } as ProfileMenuItem,
                { key: 'addr', label: 'Saved addresses' },
                { key: 'pay', label: 'Payment methods' },
                { key: 'settings', label: 'Settings' },
                // Hidden while CaterKart for Work is off; /work still resolves.
                ...(SHOW_WORK
                  ? [{
                      key: 'work',
                      label: 'CaterKart for Work',
                      sublabel: 'Team lunches · one invoice',
                      to: '/work',
                      leading: <span className="w-6 h-6 rounded-md bg-ink-primary text-white grid place-items-center shrink-0"><IconBriefcase size={13} /></span>,
                    } as ProfileMenuItem]
                  : []),
                { key: 'signout', label: 'Sign out', danger: true, onClick: () => { signOut(); nav('/'); } },
              ]}
            />
            )}
          </div>
        </div>

        {/* Row 2a — the ops console's nav, in place of its old second header.
            Settings is full-admin only, matching the FullAdminOnly route. */}
        {showAdminTabs && (
          <div className="border-t border-ck-ocHair/60">
            <div className="max-w-[1152px] mx-auto px-5 md:px-6 h-12 flex items-center gap-8 overflow-x-auto no-scrollbar">
              {[
                { to: '/admin', label: 'Dashboard', Icon: IconHome, end: true },
                { to: '/admin/orders', label: 'Orders', Icon: IconReceipt, end: false },
                ...(isVendor(admin)
                  ? []
                  : [{ to: '/admin/settings', label: 'Settings', Icon: IconBriefcase, end: false }]),
              ].map((t) => {
                const active = t.end ? loc.pathname === t.to : loc.pathname.startsWith(t.to);
                return (
                  <NavLink
                    key={t.to}
                    to={t.to}
                    end={t.end}
                    className={`relative flex h-full items-center gap-1.5 whitespace-nowrap text-[15px] font-semibold tracking-[-0.08px] transition-colors ${active ? 'text-ck-planOrange' : 'text-ck-body hover:text-ck-planInk'}`}
                  >
                    <t.Icon size={15} />
                    {t.label}
                    {active && <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-ck-planOrange" />}
                  </NavLink>
                );
              })}

              <div className="ml-auto flex shrink-0 items-center gap-3">
                <span className="hidden text-[13px] text-ck-ocLabel sm:inline">
                  {admin?.vendorName || admin?.name || 'Signed in'}
                </span>
                <button
                  type="button"
                  onClick={() => { adminLogout(); nav('/admin'); }}
                  className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-ck-ocLabel transition hover:bg-white/70 hover:text-ck-planInk active:scale-95"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Row 2 — tab strip: only on /create (work has its own tabs in WorkShell) */}
        {onCreate && (
        <div>
          <div className="max-w-[1152px] mx-auto px-5 md:px-6 h-12 flex items-center gap-8 overflow-x-auto no-scrollbar">
            {[
              { to: '/', label: 'Home', Icon: IconHome, end: true, badge: undefined as number | undefined },
              { to: '/create', label: 'New', Icon: IconStore, end: false, badge: undefined },
              { to: '/orders', label: 'Orders', Icon: IconReceipt, end: false, badge: activeOrdersCount > 0 ? activeOrdersCount : undefined },
            ].map((t) => {
              const active = t.end ? loc.pathname === t.to : loc.pathname.startsWith(t.to);
              return (
                <NavLink
                  key={t.to}
                  to={t.to}
                  end={t.end}
                  className={`relative flex h-full items-center gap-1.5 text-[16px] tracking-[-0.08px] whitespace-nowrap font-semibold transition-colors ${active ? 'text-ck-planOrange' : 'text-ck-body hover:text-ck-planInk'}`}
                >
                  <t.Icon size={15} />
                  {t.label}
                  {t.badge != null && <span className="text-[10px] font-bold bg-ck-planOrange text-white rounded-full px-1.5 py-0.5 leading-none">{t.badge}</span>}
                  {active && <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-ck-planOrange" />}
                </NavLink>
              );
            })}

            {!onHome && (
              <div className="relative ml-auto shrink-0">
                <button
                  onClick={() => setLocOpen((s) => !s)}
                  className="flex items-center gap-1 px-2 py-1 rounded-full hover:bg-white/70 transition group max-w-[200px]"
                >
                  <IconMapPin size={15} className="text-ck-planOrange shrink-0" />
                  <span className="text-[14px] font-semibold tracking-[0.14px] text-ck-body truncate group-hover:text-ck-planOrange">{address?.label ?? 'Pick address'}</span>
                  <IconChevronDown size={12} className="text-ck-body shrink-0" />
                </button>
                {locOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setLocOpen(false)} />
                    <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-pop border border-ck-dlgLine z-40 animate-fade-in-down overflow-hidden">
                      <div className="px-4 py-3 bg-ck-dlgInfo border-b border-ck-dlgLine">
                        <div className="text-[10px] uppercase tracking-widest font-black text-ck-planOrange">Delivery address</div>
                        <div className="text-sm font-bold mt-0.5 text-ck-planInk">Where should we deliver?</div>
                      </div>
                      <div className="py-1.5">
                        {addresses.length === 0 && (
                          <div className="px-4 py-3 text-[12px] text-ck-dlgMute">
                            No saved Swiggy addresses found on your account.
                          </div>
                        )}
                        {addresses.map((a) => {
                          const active = a.id === addressId;
                          return (
                            <button
                              key={a.id}
                              onClick={() => { setAddressId(a.id); setLocOpen(false); }}
                              className={`w-full text-left px-4 py-2.5 hover:bg-ck-dlgInfo flex items-start gap-2.5 transition ${active ? 'bg-ck-dlgInfo' : ''}`}
                            >
                              <IconMapPin size={16} className={active ? 'text-ck-planOrange mt-0.5' : 'text-ck-dlgMute mt-0.5'} />
                              <div className="flex-1 min-w-0">
                                <div className={`text-sm leading-tight ${active ? 'text-ck-planOrange font-bold' : 'text-ck-planInk'}`}>{a.label}</div>
                                <div className="text-[11px] text-ck-dlgMute leading-tight mt-0.5 line-clamp-2">{a.display}</div>
                              </div>
                              {active && <IconCheck size={15} className="text-ck-planOrange mt-0.5 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                      <div className="border-t border-ck-dlgLine p-2">
                        <div className="px-3 py-2 text-[11px] text-ck-dlgMute leading-snug">
                          These are your saved Swiggy addresses. Add new ones in the Swiggy app.
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
        )}


      </div>
    </header>
  );
}
