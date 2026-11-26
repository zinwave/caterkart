import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useCelebration } from '../state/CelebrationContext';
import { useSwiggy } from '../state/SwiggyContext';
import { MemberAvatar } from '../components/MemberAvatar';
import { OccasionIcon } from '../components/OccasionIcon';
import AddGuestModal from '../components/AddGuestModal';
import { Select, DatePicker, TimePicker } from '../components/common';
import { GuestStatus, Member } from '../data/mock';
import {
  IconPlus, IconCheck, IconArrowRight, IconUsers,
  IconLink, IconMapPin, IconClose, IconGift, IconRefresh,
  IconUtensils, IconTruck, IconReceipt, IconHelp,
} from '../components/icons/Icons';
import Spinner from '../components/Spinner';

// =====================================================
// Step 1 — set up the celebration and invite people.
//
//   desktop  node 1:2015  "planning", 1280 wide, content max 1200
//
// Colours, radii and type sizes below are the literal values from that
// frame; the named `ck-plan*` colours are those same hexes, declared once in
// tailwind.config.js. The frame is desktop-only, so the two-card row stacks
// below `lg:` and the type steps down — mobile is not a transcription.
//
// Three places where this is NOT a transcription of the frame:
//
//  1. HEADER AND FOOTER. The frame draws both. They are the app's existing
//     shared components, rendered for this route by ChromeShell in App.tsx —
//     drawing them again here would stack a second copy of each.
//
//  2. THE GUEST LIST. The frame only ever shows the empty state, but the
//     panel is the page's working surface: once a guest exists it has to
//     show their status and their invite link. Those rows are built from the
//     frame's own dark-panel vocabulary (the #332924 well, ck-planAccent for
//     actions) rather than invented.
//
//  3. ADDRESS EMPTY STATE. The frame shows a populated "Home" address. A
//     Swiggy account with no saved address is a real state we already
//     handled, and it is kept.
//
//  4. THE ACTION BAR STICKS ON MOBILE. The frame puts it in flow, which is
//     right for a desktop page this short. Stacked on a phone it would sit
//     below a long scroll, so under `lg` it keeps the sticky behaviour the
//     page already had.
//
// One truth per guest: each row carries their live status AND their real
// invite link, rather than listing everyone twice.
// =====================================================

export default function Create() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const {
    occasion, setOccasion, occasions,
    eventName, setEventName,
    date, setDate, time, setTime,
    host,
    guests, removeGuest,
    inviteLinks, shareLink, createShareLink, syncing,
    groupSize,
  } = useCelebration();
  const { addresses, addressId, setAddressId, address, refresh, loadingAddresses } = useSwiggy();

  const [openModal, setOpenModal] = useState(false);
  const [linkBusy, setLinkBusy] = useState(false);

  // Occasion isn't asked for any more, but downstream pages read it — default it.
  useEffect(() => {
    const oId = params.get('occasion');
    const o = oId ? occasions.find((x) => x.id === oId) : null;
    if (o) setOccasion(o);
    else if (!occasion) setOccasion(occasions[0]);
  }, [params]);

  const readyCount = guests.filter((g) => g.status === 'ready').length;
  const canContinue = guests.length > 0 && !!addressId;

  return (
    <div className="min-h-screen bg-ck-cream pb-20">
      <div className="mx-auto max-w-[1152px] px-5 pb-10 pt-6 md:px-6 md:pb-14 md:pt-10">
        {/* ── Page intro ── */}
        <header className="reveal">
          <div className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 shadow-[0_2px_4px_rgba(58,47,42,0.04)]">
            <span className="h-2 w-2 rounded-full bg-ck-planOrange animate-pulse-soft" />
            <span className="text-[11px] font-bold uppercase tracking-[0.55px] text-ck-body">
              Step 1 of 3 · Set up
            </span>
          </div>

          <h1 className="pt-1 text-[34px] font-extrabold leading-[1.1] tracking-[-1.02px] text-ck-planInk md:text-[56px] md:leading-[62px] md:tracking-[-1.68px]">
            Plan the <span className="text-ck-planOrange">get-together</span>
          </h1>

          <p className="max-w-[672px] pt-1 text-[15px] leading-[24px] text-ck-body md:text-[17px] md:leading-[26px]">
            House party, birthday, a trip — pick when and where, invite the crew.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <Chip bg="bg-ck-chipFoodBg" fg="text-ck-chipFood" icon={<IconUtensils size={12} />}>
              Everyone orders their own
            </Chip>
            <Chip bg="bg-ck-chipMoveBg" fg="text-ck-chipMove" icon={<IconTruck size={14} />}>
              Arrives together
            </Chip>
            <Chip bg="bg-ck-chipSplitBg" fg="text-ck-chipSplit" icon={<IconReceipt size={13} />}>
              Easy bill split
            </Chip>
          </div>
        </header>

        {/* ── Two equal-height cards ── */}
        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* ── Left: when & where ── */}
          <section
            className="reveal rounded-[28px] bg-white p-6 shadow-[0_4px_24px_-2px_rgba(58,47,42,0.06),0_2px_8px_-1px_rgba(58,47,42,0.03)] md:p-8 lg:col-span-5"
            style={{ animationDelay: '60ms' }}
          >
            <div className="flex flex-col gap-6">
              {/* Name this event — free text, falls back to the event type */}
              <Labelled label="Event name">
                <input
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  placeholder={occasion ? `${occasion.name} with friends` : 'Name your event'}
                  maxLength={60}
                  className="h-14 w-full rounded-[18px] bg-ck-planWell/60 px-4 text-sm text-ck-signInk outline-none transition placeholder:text-ck-signBody/70 focus:ring-2 focus:ring-ck-planOrange/30"
                />
              </Labelled>

              {/* What are we celebrating — drives the Instamart essentials shelf */}
              <div>
                <Labelled label="Event type">
                  <Select
                    value={occasion?.id ?? ''}
                    onChange={(id) => {
                      const o = occasions.find((x) => x.id === id);
                      if (o) setOccasion(o);
                    }}
                    title="Event type"
                    variant="soft"
                    icon={
                      occasion ? (
                        <OccasionIcon icon={occasion.icon} size={18} />
                      ) : (
                        <IconGift size={18} />
                      )
                    }
                    placeholder="Pick an event type"
                    options={occasions.map((o) => ({
                      value: o.id,
                      label: o.name,
                      sublabel: o.blurb,
                      icon: <OccasionIcon icon={o.icon} size={16} />,
                    }))}
                  />
                </Labelled>
                {occasion?.essentials?.length ? (
                  <p className="pt-2 text-[13px] leading-[20px] text-ck-signBody">
                    We'll pre-load {occasion.name.toLowerCase()} essentials on the Instamart step.
                  </p>
                ) : null}
              </div>

              <div className="flex gap-4">
                <Labelled label="Date" className="min-w-0 flex-1">
                  <DatePicker value={date} onChange={setDate} variant="soft" />
                </Labelled>
                <Labelled label="Time" className="min-w-0 flex-1">
                  <TimePicker value={time} onChange={setTime} variant="soft" />
                </Labelled>
              </div>

              <div>
                <FieldLabel>Delivery address</FieldLabel>

                {addresses.length === 0 ? (
                  <div className="rounded-[18px] bg-ck-planWell/60 px-4 py-3 text-[13px] leading-[20px] text-ck-signBody">
                    No saved addresses on your Swiggy account yet — add one in Swiggy, then
                    reload below.
                  </div>
                ) : (
                  <Select
                    value={addressId}
                    onChange={setAddressId}
                    title="Delivery address"
                    variant="soft"
                    icon={<IconMapPin size={18} />}
                    placeholder="Choose an address"
                    searchable={addresses.length > 8}
                    options={addresses.map((a) => ({
                      value: a.id,
                      label: a.label,
                      sublabel: a.display,
                    }))}
                  />
                )}

                {/* Swiggy has no add-address API — addresses can only be created in the
                    Swiggy app. So: open Swiggy to add one, then reload the list. */}
                <div className="flex items-center justify-between pt-3 text-[13px] leading-[18px]">
                  <a
                    href="https://www.swiggy.com/my-account"
                    target="_blank"
                    rel="noreferrer"
                    className="text-ck-planOrange transition hover:underline"
                  >
                    + Add address in Swiggy
                  </a>
                  <button
                    type="button"
                    onClick={() => void refresh()}
                    disabled={loadingAddresses}
                    className="inline-flex items-center gap-1.5 text-ck-signBody transition hover:text-ck-planInk disabled:opacity-50"
                  >
                    {loadingAddresses ? (
                      <Spinner size={12} tone="muted" />
                    ) : (
                      <IconRefresh size={11} />
                    )}
                    {loadingAddresses ? 'Reloading…' : 'Reload'}
                  </button>
                </div>

                {address && (
                  <p className="pt-2 text-[13px] leading-[20px] text-ck-signBody">
                    Every restaurant, price and delivery time comes from this address.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* ── Right: who's coming ── */}
          <section
            className="reveal relative flex flex-col justify-between overflow-hidden rounded-[28px] bg-ck-planInk p-6 shadow-[0_20px_48px_-8px_rgba(58,47,42,0.22)] md:p-8 lg:col-span-7"
            style={{ animationDelay: '110ms' }}
          >
            {/* Warm blur orb, top-right — depth only */}
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-ck-planOrange/10 blur-[64px]"
            />

            <div className="relative flex flex-col gap-6">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-[22px] font-bold leading-[32px] tracking-[-0.65px] text-white md:text-[26px]">
                    Who's coming?
                  </h2>
                  <p className="flex flex-wrap items-center gap-1.5 pt-0.5 text-sm leading-[20px] text-ck-planOnDark">
                    <span>
                      {groupSize} {groupSize === 1 ? 'person' : 'people'}
                    </span>
                    {guests.length > 0 && (
                      <>
                        <span className="text-white/25">·</span>
                        <span className="inline-flex items-center gap-1.5">
                          {syncing && (
                            <Spinner tone="onDark" />
                          )}
                          {readyCount}/{guests.length} ready
                        </span>
                      </>
                    )}
                  </p>
                </div>
                <button
                  onClick={() => setOpenModal(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ck-planOrange px-5 py-2.5 text-sm text-white shadow-[0_8px_10px_rgba(249,127,26,0.35)] transition hover:brightness-105"
                >
                  <IconUsers size={15} /> + Add guest
                </button>
              </div>

              {guests.length === 0 ? (
                <EmptyGuests onClick={() => setOpenModal(true)} />
              ) : (
                <div className="space-y-2">
                  {/* Host */}
                  <div className="flex items-center gap-3 rounded-[18px] bg-ck-planSunken/60 p-3">
                    <MemberAvatar m={host} size={40} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 truncate text-sm font-bold text-white">
                        <span className="truncate">{host.name}</span>
                        <span className="shrink-0 rounded-full bg-ck-planOrange/20 px-2 py-0.5 text-[10px] font-bold text-ck-planAccent">
                          Host
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-ck-planMeta">
                        {host.contact?.value ?? 'You'}
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-ck-chipMove">
                      <IconCheck size={13} /> Ready
                    </span>
                  </div>

                  {/* Guests — status + their real invite link, in one row */}
                  {guests.map((g, i) => (
                    <GuestRow
                      key={g.id}
                      g={g}
                      index={i}
                      link={inviteLinks[g.id]}
                      onRemove={() => removeGuest(g.id)}
                    />
                  ))}

                  {/* One link anyone can open */}
                  {shareLink ? (
                    <div className="flex items-center gap-2 rounded-[18px] bg-ck-planSunken/60 px-3 py-2.5">
                      <IconLink size={15} className="shrink-0 text-ck-planMeta" />
                      <code className="flex-1 truncate text-[11px] text-ck-planOnDark">
                        {shareLink}
                      </code>
                      <CopyBtn value={shareLink} label="Copy" />
                    </div>
                  ) : (
                    <button
                      onClick={async () => {
                        setLinkBusy(true);
                        try {
                          await createShareLink();
                        } finally {
                          setLinkBusy(false);
                        }
                      }}
                      disabled={linkBusy}
                      className="inline-flex w-full items-center justify-center gap-1.5 py-2 text-[12px] font-semibold text-ck-planMeta transition hover:text-ck-planAccent disabled:opacity-50"
                    >
                      <IconLink size={14} />
                      {linkBusy ? 'Creating…' : 'Or create one link anyone can open'}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Status note, pinned to the bottom of the panel */}
            <div className="relative flex items-center justify-between pt-10 text-xs leading-[20px] text-ck-planMeta">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-ck-planOrange" />
                Host holds checkout authority
              </span>
              <span>Step 1 of 3</span>
            </div>
          </section>
        </div>

        {/* ── Bottom action bar ──
            In flow on desktop, as the frame draws it. Below `lg` the two
            cards stack into a long scroll, so it sticks to the bottom of the
            viewport instead — which is what the page did before this
            redesign, and what the desktop-only frame has no answer for. */}
        <div className="sticky bottom-4 z-20 mt-8 flex flex-col gap-4 rounded-[24px] bg-white px-6 py-5 shadow-[0_4px_12px_rgba(58,47,42,0.06)] sm:h-20 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-8 sm:py-0 lg:static">
          <div className="inline-flex min-w-0 items-center gap-2 text-sm leading-[20px] text-ck-signBody">
            <IconHelp size={16} className="shrink-0 text-ck-signBody" />
            {!addressId ? (
              <span>Pick a delivery address to continue.</span>
            ) : canContinue ? (
              <span>
                You + <b className="font-bold text-ck-planInk">{guests.length}</b>{' '}
                guest{guests.length === 1 ? '' : 's'}
              </span>
            ) : (
              <span>Invite at least one guest to continue.</span>
            )}
          </div>
          <button
            disabled={!canContinue}
            onClick={() => nav('/group')}
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-6 py-3 text-base transition ${
              canContinue
                ? 'bg-ck-planOrange text-white shadow-[0_8px_10px_rgba(249,127,26,0.35)] hover:brightness-105'
                : 'cursor-not-allowed bg-ck-planOrange/40 text-white/70'
            }`}
          >
            Continue to menu <IconArrowRight size={18} />
          </button>
        </div>
      </div>

      {openModal && <AddGuestModal onClose={() => setOpenModal(false)} />}
    </div>
  );
}

/* ───────────────────────── pieces ───────────────────────── */

/** The 11px uppercase field label used throughout the form card. */
function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="block pb-2 text-[11px] font-bold uppercase tracking-[0.55px] text-ck-signBody">
      {children}
    </span>
  );
}

function Labelled({
  label,
  children,
  className = '',
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <FieldLabel>{label}</FieldLabel>
      {children}
    </label>
  );
}

/** One of the three promise pills under the headline. */
function Chip({
  bg,
  fg,
  icon,
  children,
}: {
  bg: string;
  fg: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-bold leading-[20px] ${bg} ${fg}`}
    >
      {icon}
      {children}
    </span>
  );
}

function GuestRow({
  g,
  index,
  link,
  onRemove,
}: {
  g: Member;
  index: number;
  link?: string;
  onRemove: () => void;
}) {
  return (
    <div
      className="reveal flex items-center gap-3 rounded-[18px] bg-ck-planSunken/60 p-3"
      style={{ animationDelay: `${index * 40}ms` }}
    >
      <MemberAvatar m={g} size={40} />

      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-bold text-white">{g.name}</div>
        <div className="mt-0.5 truncate text-[11px] text-ck-planMeta">
          {g.contact?.value ?? 'No contact'}
        </div>
        <div className="mt-1.5">
          <StatusPill status={g.status} />
        </div>
      </div>

      {/* Actions — the invite link lives right here, on the person it belongs to */}
      <div className="flex shrink-0 items-center gap-1">
        {link && <CopyBtn value={link} label="Link" />}
        <button
          onClick={onRemove}
          title="Remove guest"
          aria-label={`Remove ${g.name}`}
          className="grid h-8 w-8 place-items-center rounded-lg text-ck-planMeta transition hover:bg-white/10 hover:text-white"
        >
          <IconClose size={14} />
        </button>
      </div>
    </div>
  );
}

/** What the guest has actually done with their link — polled from the backend. */
function StatusPill({ status }: { status?: GuestStatus }) {
  const meta: Record<string, { label: string; cls: string }> = {
    invited: { label: 'Invite sent', cls: 'bg-white/10 text-ck-planOnDark' },
    joined: { label: 'Opened', cls: 'bg-ck-chipSplit/20 text-ck-chipSplitBg' },
    picking: { label: 'Picking…', cls: 'bg-ck-planOrange/20 text-ck-planAccent' },
    ready: { label: 'Ready', cls: 'bg-ck-chipMove/20 text-ck-chipMoveBg' },
  };
  const m = meta[status ?? 'invited'];
  return <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${m.cls}`}>{m.label}</span>;
}

function CopyBtn({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard?.writeText(value);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      title="Copy invite link"
      className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition ${
        done
          ? 'bg-ck-chipMove/20 text-ck-chipMoveBg'
          : 'bg-white/10 text-ck-planOnDark hover:bg-ck-planOrange/20 hover:text-ck-planAccent'
      }`}
    >
      {done ? <IconCheck size={13} /> : <IconLink size={13} />}
      {done ? 'Copied' : label}
    </button>
  );
}

function EmptyGuests({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group w-full rounded-[24px] bg-ck-planSunken/60 p-8 text-center transition hover:bg-ck-planSunken/80"
    >
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-ck-planOrange/15 text-ck-planAccent group-hover:animate-float">
        <IconUsers size={26} />
      </div>
      <div className="pt-4 text-[18px] font-bold leading-[24px] text-white">No guests yet</div>
      <div className="mx-auto max-w-[384px] pt-2 text-sm leading-[22.75px] text-ck-planOnDark">
        Invite by email or phone. They get a link, pick their own food, and it lands in your cart.
      </div>
      <span className="inline-flex items-center gap-1.5 pt-3 text-sm text-ck-planAccent">
        <IconPlus size={13} /> + Add your first guest
      </span>
    </button>
  );
}
