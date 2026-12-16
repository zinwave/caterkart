import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { LogoMark, IconBrandX, IconBrandLinkedIn, IconBrandInstagram, IconArrowRight, IconGift, IconBriefcase, SwiggyMark } from './icons/Icons';
import { SHOW_WORK } from '../config/features';
import { COMPANY, SOCIAL } from '../lib/company';

/**
 * Dark footer, matching the landing design.
 *
 * Dark rather than white so the page ends on a deliberate edge instead of
 * fading out — the last band before it is the orange tracking panel, and a
 * white footer under that reads as the page having run out rather than
 * finished.
 *
 * The link columns are the routes that actually exist. The design mock showed
 * a longer list (Multi-Restaurant Cart, News & Press, Help Center and so on);
 * those are not pages, and shipping them as links that go nowhere is the exact
 * bug this column had before — four items rendered as <a> with no href.
 * Add them here when the pages exist.
 */

/**
 * The three link groups, defined once and rendered by both layouts — the
 * compact mobile footer (Figma 453:10559) and the desktop columns. Keeping
 * them here is what stops the two from drifting apart.
 */
const GROUPS: { title: string; links: { label: string; to?: string; href?: string }[] }[] = [
  {
    title: 'Product',
    links: [
      { label: 'Group ordering', to: '/create' },
      { label: 'CaterBox meal boxes', to: '/caterbox' },
      ...(SHOW_WORK ? [{ label: 'For Work', to: '/work' }] : []),
      { label: 'Track your order', to: '/caterbox/track' },
      { label: 'My Swiggy orders', to: '/orders' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', to: '/about' },
      // Hiring is run by the parent company, so this leaves the app.
      { label: 'Careers', href: COMPANY.careersUrl },
      { label: 'Our kitchen', to: '/our-kitchen' },
      { label: 'Contact us', to: '/contact' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy', to: '/privacy-policy' },
      { label: 'Terms', to: '/terms' },
      { label: 'Refunds', to: '/refund-policy' },
      { label: 'Delivery', to: '/shipping-policy' },
      { label: 'Cookies', to: '/cookie-policy' },
      { label: 'Grievances', to: '/grievance-redressal' },
    ],
  },
];

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-[#231F22] text-white/70">
      {/*
        ── Compact footer, phones only (Figma 453:10559) ──
        The desktop footer below is ~20 links, a paragraph, three CTAs and a
        social row — on a phone that is a screen and a half after the last
        control on the page. This keeps the brand, the three groups as
        accordions and one action, and shares GROUPS with the desktop columns
        so the two cannot drift.

        It reserves nothing for a page's action bar any more. Those bars are
        sticky rather than fixed, so they come to rest in their own space
        above this footer instead of floating over it — reserving height here
        as well put a dead band between the last card and the footer on every
        page that had one.
      */}
      <div className="flex flex-col gap-6 bg-[#362f2b] px-4 pt-6 sm:hidden pb-[calc(24px+env(safe-area-inset-bottom,0px))]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <LogoMark size={28} tone="onDark" />
            <span className="font-display text-[17px] font-black leading-[22px] tracking-[-0.17px] text-white">
              Cater<span className="text-swiggy-orange">Kart</span>
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[rgba(251,238,231,0.1)] px-2.5 py-1 text-[10px] font-bold uppercase leading-[14px] tracking-[0.4px] text-white/70">
            <SwiggyMark size={11} /> Powered by Swiggy
          </span>
        </div>

        <div className="flex flex-col">
          {GROUPS.map((g) => (
            <MobileFooterGroup key={g.title} title={g.title} links={g.links} />
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 pt-2">
          <Link
            to="/create"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-[rgba(251,238,231,0.1)] px-4 py-2 text-[12px] font-bold leading-4 tracking-[0.24px] text-white transition hover:bg-white/15"
          >
            Group ordering <IconArrowRight size={11} />
          </Link>
          <span className="text-right text-[10px] font-bold leading-[14px] tracking-[0.4px] text-white/50">
            © {year} CaterKart
          </span>
        </div>
      </div>

      <div className="mx-auto hidden max-w-6xl px-5 py-14 sm:block">
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand + offerings */}
          <div className="sm:col-span-2 sm:pr-8">
            <div className="flex items-center gap-2.5">
              <LogoMark size={26} tone="onDark" />
              <div className="leading-tight">
                <div className="font-display font-black text-[19px] tracking-tight text-white">
                  Cater<span className="text-swiggy-orange">Kart</span>
                </div>
              </div>
            </div>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.12em] text-white/70">
              <SwiggyMark size={11} /> Powered by Swiggy
            </span>
            {/* Described only the Swiggy half of the business; CaterBox is the
                other product the home page sells, and the CTA below it read
                "Personal", which named an audience rather than an action. */}
            <p className="text-sm text-white/55 leading-relaxed mt-4 max-w-sm">
              Group ordering across many restaurants on Swiggy — synced delivery, one bill.
              Or CaterBox meal boxes from our hand-picked partner kitchens, packed one per guest.
            </p>
            <div className="flex flex-wrap gap-2 mt-5">
              <Link to="/create" className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-full bg-swiggy-orange text-white hover:bg-swiggy-dark transition">
                <IconGift size={13} /> Group ordering <IconArrowRight size={13} />
              </Link>
              <Link to="/caterbox" className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-full bg-white/10 text-white hover:bg-white/15 transition">
                <IconArrowRight size={13} /> Meal boxes
              </Link>
              {SHOW_WORK && (
                <Link to="/work" className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-full bg-white/10 text-white hover:bg-white/15 transition">
                  <IconBriefcase size={13} /> For Work <IconArrowRight size={13} />
                </Link>
              )}
            </div>
          </div>

          {GROUPS.map((g) => (
            <FooterCol key={g.title} title={g.title}>
              {g.links.map((l) => (
                <FooterLink key={l.label} to={l.to} href={l.href}>
                  {l.label}
                </FooterLink>
              ))}
            </FooterCol>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-[12px] leading-relaxed text-white/40 text-center sm:text-left">
            <div>
              © {year} CaterKart · a product of{' '}
              <a
                href={COMPANY.parentUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-white/60 hover:text-swiggy-orange transition"
              >
                {COMPANY.legalName}
              </a>
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:justify-start">
              <span>Made in Bengaluru</span>
              <span aria-hidden="true" className="text-white/20">·</span>
              <span className="inline-flex items-center gap-1.5">
                Powered by <SwiggyMark size={13} className="align-middle" /> MCP
                <span className="text-white/30">through Swiggy Builders Club</span>
              </span>
            </div>
          </div>
          {/*
            Rendered only where a handle is configured. A social icon that does
            nothing when clicked reads as an abandoned product — see SOCIAL in
            src/lib/company.ts.
          */}
          <div className="flex items-center gap-1.5">
            <Social label="X (Twitter)" href={SOCIAL.x}><IconBrandX size={15} /></Social>
            <Social label="LinkedIn" href={SOCIAL.linkedin}><IconBrandLinkedIn size={15} /></Social>
            <Social label="Instagram" href={SOCIAL.instagram}><IconBrandInstagram size={15} /></Social>
          </div>
        </div>
      </div>
    </footer>
  );
}

/** A link column. Desktop only — phones get MobileFooterGroup instead. */
function FooterCol({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-3.5 text-[11px] font-black uppercase tracking-[0.14em] text-white">{title}</div>
      <div className="space-y-2.5">{children}</div>
    </div>
  );
}

/**
 * An in-app route (`to`) or an external destination (`href`).
 *
 * Previously a bare `<a>` with neither was rendered when both were omitted —
 * which is how About, Careers, Partner and Privacy ended up looking like links
 * that did nothing. There is no "no destination" case now: a link either goes
 * somewhere or is not rendered.
 */
function FooterLink({
  to,
  href,
  children,
}: {
  to?: string;
  href?: string;
  children: ReactNode;
}) {
  const cls = 'block text-[13.5px] text-white/55 hover:text-white transition';
  if (to) return <Link to={to} className={cls}>{children}</Link>;
  if (href) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={cls}>
        {children}
      </a>
    );
  }
  return null;
}

function Social({ label, href, children }: { label: string; href?: string; children: ReactNode }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      title={label}
      className="w-9 h-9 rounded-full bg-white/10 grid place-items-center text-white/60 hover:bg-swiggy-orange hover:text-white transition"
    >
      {children}
    </a>
  );
}

/** One accordion row in the mobile footer (Figma 453:10569). */
function MobileFooterGroup({
  title,
  links,
}: {
  title: string;
  links: { label: string; to?: string; href?: string }[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="py-[5px]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 py-2 text-left"
      >
        <span className="text-[15px] font-medium leading-[22px] text-white">{title}</span>
        <svg
          aria-hidden="true" width="10" height="7" viewBox="0 0 12 8" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          className={`shrink-0 text-white/60 transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <path d="m1 1.5 5 5 5-5" />
        </svg>
      </button>
      {open && (
        <div className="flex flex-col gap-2.5 pb-1 pt-2.5">
          {links.map((l) => (
            <FooterLink key={l.label} to={l.to} href={l.href}>
              {l.label}
            </FooterLink>
          ))}
        </div>
      )}
    </div>
  );
}
