import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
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

/**
 * The three destinations every screen should be able to reach: the two
 * products the home page offers, and the order tracker a returning customer
 * comes back for. `match` is explicit rather than a startsWith on `to`,
 * because /caterbox/track must light up Track order, not Meal boxes.
 */
const PRIMARY_NAV = [
  { to: '/create', label: 'Group ordering', match: (p: string) => p === '/create' || p === '/group' || p === '/add-ons' },
  { to: '/caterbox', label: 'Meal boxes', match: (p: string) => p === '/caterbox' || (p.startsWith('/caterbox/') && !p.startsWith('/caterbox/track')) },
  { to: '/caterbox/track', label: 'Track order', match: (p: string) => p.startsWith('/caterbox/track') || p.startsWith('/orders') },
];

export default function Header() {
  const loc = useLocation();
  const nav = useNavigate();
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
            className="flex min-h-[44px] items-center gap-2 group shrink-0 active:scale-95 transition"
          >
            <LogoMark size={28} />
            {/* Figma 498:11778 shows the wordmark on mobile too, at 14px —
                it used to be hidden under sm, leaving a bare glyph. */}
            <span className="text-[14px] font-bold leading-none tracking-[-0.24px] text-ck-signInk sm:text-[24px] sm:tracking-[-0.6px]">
              Cater<span className="text-ck-planOrange">Kart</span>
            </span>
          </Link>

          {/* Personal / Work switch removed for the demo (personal-only). */}

          {/*
            Primary nav. The header carried no way into either product or into
            order tracking — every entry point lived in the hero, so anyone
            past the fold or deep in a flow had only the logo to go back to.
            These are the three destinations the footer and the home page
            already treat as primary, so they belong in the one element that
            is on every screen.

            Hidden on /create and /admin, which render their own tab strip
            below, and collapsed to the overflow row under md.
          */}
          {!onCreate && !showAdminTabs && (
            <nav aria-label="Primary" className="ml-6 hidden items-center gap-1 md:flex">
              {PRIMARY_NAV.map((item) => {
                const active = item.match(loc.pathname);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={`rounded-xl px-3 py-2 text-[15px] font-semibold tracking-[-0.08px] transition-colors ${
                      active
                        ? 'text-ck-planOrange'
                        : 'text-ck-body hover:bg-orange-50 hover:text-swiggy-orange'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Right cluster */}
          <div className="ml-auto flex items-center gap-1">
            {/* Was a bare <button> with no handler — a control that looked
                live and did nothing. /contact is where the CaterBox bar's
                help icon already pointed. */}
            <IconButton to="/contact" icon={<IconHelp size={20} />} label="Help" />

            {!inCaterBox && (
            <ProfileMenu
              initials={user ? initialsFor(user.name) : 'G'}
              color="bg-ck-planOrange"
              name={user?.name ?? 'Guest'}
              // `phone` is Swiggy's own masked hint ("****0778") and is absent
              // until we've read it off an address, so it must not be
              // interpolated blind — that rendered a literal "+91 null".
              subtitle={user ? (user.phone ? `+91 ${user.phone}` : 'Swiggy connected') : 'Not signed in'}
              /*
                Three of the five items here were dead: "Saved addresses",
                "Payment methods" and "Settings" carried neither `to` nor
                `onClick`, so they rendered as buttons that closed the menu and
                did nothing. None of them should come back as real screens:

                - Addresses belong to Swiggy, not us. The header already has a
                  working picker (the map pin on /create) whose own footnote
                  says to add new ones in the Swiggy app.
                - We store no payment method. Swiggy orders are paid on the
                  host's Swiggy account and CaterBox takes nothing at
                  checkout — the team calls and sends details afterwards. The
                  item promised a capability that does not exist.
                - There is no /settings route and nothing account-level to set.

                What was missing is CaterBox tracking: it is the other order
                surface, keyed by phone + OTP rather than the Swiggy session,
                so it works for signed-out visitors too.
              */
              items={[
                ...(user
                  ? [{ key: 'orders', label: 'My Swiggy orders', sublabel: 'Group orders placed through Swiggy', to: '/orders' } as ProfileMenuItem]
                  : [{ key: 'signin', label: 'Sign in with Swiggy', sublabel: 'To order together from restaurants', to: '/login' } as ProfileMenuItem]),
                /*
                  The two products. On a phone this menu is the only chrome
                  that carries them — the primary nav row is dropped below md
                  to match Figma 498:11767, so stranding them here would leave
                  no way into either product from a deep page.
                */
                { key: 'group', label: 'Group ordering', sublabel: 'Many restaurants, one order', to: '/create' } as ProfileMenuItem,
                { key: 'caterbox', label: 'CaterBox meal boxes', sublabel: 'One box per guest, 30–500', to: '/caterbox' } as ProfileMenuItem,
                { key: 'track', label: 'Track a CaterBox order', sublabel: 'Meal boxes — no sign-in needed', to: '/caterbox/track' } as ProfileMenuItem,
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
                { key: 'help', label: 'Help & support', to: '/contact' } as ProfileMenuItem,
                // Only offer to sign out of a session that exists.
                ...(user
                  ? [{ key: 'signout', label: 'Sign out', danger: true, onClick: () => { signOut(); nav('/'); } } as ProfileMenuItem]
                  : []),
              ]}
            />
            )}
          </div>
        </div>

        {/*
          Row 1b — the primary nav, md and under.

          Figma 498:11767 is a SINGLE 56px row: brand on the left, help and
          avatar on the right, nothing else. This row is what made our mobile
          header 116px against the frame's 62px, so it is gone below md.

          Its three destinations are not stranded: Track order was already in
          the profile menu, and Group ordering / Meal boxes are added to it
          below so every entry point survives the row being dropped.
        */}
        {!onCreate && !showAdminTabs && (
          <div className="hidden">
            <nav
              aria-label="Primary"
              className="no-scrollbar mx-auto flex h-11 max-w-[1152px] items-center gap-5 overflow-x-auto px-5 md:px-6"
            >
              {PRIMARY_NAV.map((item) => {
                const active = item.match(loc.pathname);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={`relative flex h-full shrink-0 items-center whitespace-nowrap text-[14px] font-semibold tracking-[-0.08px] transition-colors ${
                      active ? 'text-ck-planOrange' : 'text-ck-body'
                    }`}
                  >
                    {item.label}
                    {active && <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-ck-planOrange" />}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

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
