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
// Figma 505:15609 — the phone frame's own glyphs for the three promise chips
// and the five form fields. Each ships at one fixed tone, which is the only
// tone the frame uses it at.
import icChipOwn from '../assets/plan/chip-own.svg';
import icChipSync from '../assets/plan/chip-sync.svg';
import icChipSplit from '../assets/plan/chip-split.svg';
import icFType from '../assets/plan/f-type.svg';
import icFDate from '../assets/plan/f-date.svg';
import icFTime from '../assets/plan/f-time.svg';
import icFAddress from '../assets/plan/f-address.svg';
import icReload from '../assets/plan/reload.svg';
import icGuestAdd from '../assets/plan/guest-add.svg';
import icGuestEmpty from '../assets/plan/guest-empty.svg';
import icGuestFirst from '../assets/plan/guest-first.svg';
import icBarInfo from '../assets/plan/bar-info.svg';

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
    <div className="min-h-screen bg-[#faf8f5] pb-20 lg:bg-ck-cream">
      <div className="mx-auto max-w-[1152px] px-5 pb-8 pt-6 md:px-6 lg:pb-14 lg:pt-10">
        {/* ── Page intro ── */}
        <header className="reveal">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#e8e2dc] bg-white px-[13px] py-[5px] lg:gap-1 lg:border-0 lg:px-3 lg:py-1 lg:shadow-[0_2px_4px_rgba(58,47,42,0.04)]">
            <span className="h-2 w-2 rounded-full bg-[#f5721e] animate-pulse-soft" />
            <span className="text-[11px] font-bold uppercase leading-[14px] tracking-[0.5px] text-[#6f655e] lg:tracking-[0.55px] lg:text-ck-body">
              Step 1 of 3 · Set up
            </span>
          </div>

          {/* 273px is the frame's own measure, which is what puts
              "get–together" on its own line under "Plan the". */}
          <h1 className="max-w-[273px] pt-3 text-[36px] font-extrabold leading-[42px] tracking-[-0.8px] text-[#241c18] lg:max-w-none lg:pt-1 lg:text-[56px] lg:leading-[62px] lg:tracking-[-1.68px] lg:text-ck-planInk">
            Plan the{' '}
            {/* The frame breaks after "Plan the"; `block` is what reproduces
                that without a hard <br> leaking into the desktop measure. */}
            <span className="block text-[#f5721e] lg:inline lg:text-ck-planOrange">get-together</span>
          </h1>

          <p className="max-w-[672px] pt-3 text-[15px] leading-[22px] text-[#6f655e] lg:pt-1 lg:text-[17px] lg:leading-[26px] lg:text-ck-body">
            House party, birthday, a trip — pick when and where, invite the crew.
          </p>

          {/* The frame places these absolutely in two rows; wrapping gives
              the same two rows at 430 and degrades properly below it. */}
          <div className="flex flex-wrap items-center gap-2 pt-3 lg:gap-2.5 lg:pt-2">
            <Chip bg="bg-[#fff2e6] lg:bg-ck-chipFoodBg" fg="text-[#c24b0a] lg:text-ck-chipFood" img={icChipOwn} icon={<IconUtensils size={12} />}>
              Everyone orders their own
            </Chip>
            <Chip bg="bg-[#ecfdf3] lg:bg-ck-chipMoveBg" fg="text-[#15803d] lg:text-ck-chipMove" img={icChipSync} icon={<IconTruck size={14} />}>
              Arrives together
            </Chip>
            <Chip bg="bg-[#eff6ff] lg:bg-ck-chipSplitBg" fg="text-[#1d4ed8] lg:text-ck-chipSplit" img={icChipSplit} icon={<IconReceipt size={13} />}>
              Easy bill split
            </Chip>
          </div>
        </header>

        {/* ── Two equal-height cards ── */}
        <div className="mt-6 grid gap-6 lg:mt-8 lg:gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* ── Left: when & where ── */}
          <section
            className="reveal rounded-[24px] bg-white p-5 drop-shadow-[0px_8px_15px_#241c180f] lg:rounded-[28px] lg:p-8 lg:shadow-[0_4px_24px_-2px_rgba(58,47,42,0.06),0_2px_8px_-1px_rgba(58,47,42,0.03)] lg:drop-shadow-none lg:col-span-5"
            style={{ animationDelay: '60ms' }}
          >
            <div className="flex flex-col gap-4 lg:gap-6">
              {/* Name this event — free text, falls back to the event type */}
              <Labelled label="Event name">
                <input
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  placeholder={occasion ? `${occasion.name} with friends` : 'Name your event'}
                  maxLength={60}
                  className="min-h-[48px] w-full rounded-full bg-[#f3efea] px-4 py-3.5 text-base leading-5 text-[#241c18] outline-none transition placeholder:text-[#6f655e]/70 focus:ring-2 focus:ring-ck-planOrange/30 lg:h-14 lg:min-h-0 lg:rounded-[18px] lg:bg-ck-planWell/60 lg:py-0 lg:text-sm lg:text-ck-signInk lg:placeholder:text-ck-signBody/70"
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
                  <p className="pt-1.5 text-[12px] leading-[17px] text-[#6f655e] lg:pt-2 lg:text-[13px] lg:leading-[20px] lg:text-ck-signBody">
                    We'll pre-load {occasion.name.toLowerCase()} essentials on the Instamart step.
                  </p>
                ) : null}
              </div>

              <div className="flex gap-3 lg:gap-4">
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
                <div className="flex items-center justify-between pt-1 text-[12px] font-semibold leading-4 tracking-[0.2px] lg:pt-3 lg:text-[13px] lg:font-normal lg:leading-[18px] lg:tracking-normal">
                  <a
                    href="https://www.swiggy.com/my-account"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[36px] items-center text-[#f5721e] transition hover:underline lg:min-h-0 lg:text-ck-planOrange"
                  >
                    + Add address in Swiggy
                  </a>
                  <button
                    type="button"
                    onClick={() => void refresh()}
                    disabled={loadingAddresses}
                    className="inline-flex min-h-[36px] items-center gap-1 text-[#6f655e] transition hover:text-ck-planInk disabled:opacity-50 lg:min-h-0 lg:gap-1.5 lg:text-ck-signBody"
                  >
                    {loadingAddresses ? (
                      <Spinner size={12} tone="muted" />
                    ) : (
                      <>
                        <img src={icReload} alt="" aria-hidden="true" width={15} height={15} className="size-[15px] lg:hidden" />
                        <IconRefresh size={11} className="hidden lg:block" />
                      </>
                    )}
                    {loadingAddresses ? 'Reloading…' : 'Reload'}
                  </button>
                </div>

                {address && (
                  <p className="pt-1.5 text-[12px] leading-[17px] text-[#6f655e] lg:pt-2 lg:text-[13px] lg:leading-[20px] lg:text-ck-signBody">
                    Every restaurant, price and delivery time comes from this address.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* ── Right: who's coming ── */}
          <section
            className="reveal relative flex flex-col justify-between overflow-hidden rounded-[24px] bg-[#2e231d] p-5 drop-shadow-[0px_12px_16px_#241c182e] lg:rounded-[28px] lg:bg-ck-planInk lg:p-8 lg:shadow-[0_20px_48px_-8px_rgba(58,47,42,0.22)] lg:drop-shadow-none lg:col-span-7"
            style={{ animationDelay: '110ms' }}
          >
            {/* Warm blur orb, top-right — depth only */}
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-ck-planOrange/10 blur-[64px]"
            />

            <div className="relative flex flex-col gap-4 lg:gap-6">
              <div className="flex items-start justify-between gap-3 lg:items-center">
                <div className="min-w-0">
                  <h2 className="text-[18px] font-bold leading-6 tracking-[-0.2px] text-white lg:text-[26px] lg:leading-[32px] lg:tracking-[-0.65px]">
                    Who's coming?
                  </h2>
                  <p className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[12px] leading-[17px] text-[#ffffffb3] lg:text-sm lg:leading-[20px] lg:text-ck-planOnDark">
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
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-[#f5721e] px-4 py-[13px] text-[14px] font-semibold leading-[18px] text-white transition hover:brightness-105 lg:min-h-0 lg:bg-ck-planOrange lg:px-5 lg:py-2.5 lg:text-sm lg:font-normal lg:shadow-[0_8px_10px_rgba(249,127,26,0.35)]"
                >
                  <img src={icGuestAdd} alt="" aria-hidden="true" width={17} height={17} className="size-[17px] lg:hidden" />
                  <IconUsers size={15} className="hidden lg:block" /> + Add guest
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
        <div className="sticky bottom-4 z-20 mt-6 flex flex-col gap-2.5 rounded-[24px] border border-[#e8e2dccc] bg-white p-[15px] drop-shadow-[0px_-4px_12px_#241c181a] lg:static lg:mt-8 lg:h-20 lg:flex-row lg:items-center lg:justify-between lg:gap-3 lg:border-0 lg:px-8 lg:py-0 lg:shadow-[0_4px_12px_rgba(58,47,42,0.06)] lg:drop-shadow-none">
          <div className="inline-flex min-w-0 items-center gap-2 px-1 text-[12px] leading-[17px] text-[#6f655e] lg:px-0 lg:text-sm lg:leading-[20px] lg:text-ck-signBody">
            <img src={icBarInfo} alt="" aria-hidden="true" width={18} height={18} className="size-[18px] shrink-0 lg:hidden" />
            <IconHelp size={16} className="hidden shrink-0 text-ck-signBody lg:block" />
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
            className={`inline-flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-full px-6 py-4 text-[15px] font-semibold leading-5 text-white transition lg:min-h-0 lg:py-3 lg:text-base lg:font-normal ${
              canContinue
                ? 'bg-[#f5721e] hover:brightness-105 lg:bg-ck-planOrange lg:shadow-[0_8px_10px_rgba(249,127,26,0.35)]'
                : 'cursor-not-allowed bg-[#fac89e] lg:bg-ck-planOrange/40 lg:text-white/70'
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
    <span className="block pb-1.5 text-[11px] font-bold uppercase leading-[14px] tracking-[0.5px] text-[#6f655e] lg:pb-2 lg:tracking-[0.55px] lg:text-ck-signBody">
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
  img,
  children,
}: {
  bg: string;
  fg: string;
  icon: React.ReactNode;
  img?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold leading-4 tracking-[0.2px] lg:px-3.5 lg:text-[13px] lg:font-bold lg:leading-[20px] lg:tracking-normal ${bg} ${fg}`}
    >
      {img && <img src={img} alt="" aria-hidden="true" width={15} height={15} className="size-[15px] shrink-0 lg:hidden" />}
      <span className="hidden lg:contents">{icon}</span>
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
      className="group w-full rounded-[16px] bg-[#241b16] p-6 text-center transition hover:brightness-110 lg:rounded-[24px] lg:bg-ck-planSunken/60 lg:p-8 lg:hover:bg-ck-planSunken/80"
    >
      <div className="mx-auto grid size-12 place-items-center rounded-full bg-[#f5721e33] text-ck-planAccent group-hover:animate-float lg:size-14 lg:bg-ck-planOrange/15">
        <img src={icGuestEmpty} alt="" aria-hidden="true" width={22} height={22} className="size-[22px] lg:hidden" />
        <IconUsers size={26} className="hidden lg:block" />
      </div>
      <div className="pt-2.5 text-[16px] font-bold leading-[22px] tracking-[-0.1px] text-white lg:pt-4 lg:text-[18px] lg:leading-[24px] lg:tracking-normal">No guests yet</div>
      <div className="mx-auto max-w-[384px] pt-2.5 text-[12px] leading-[17px] text-[#ffffffbf] lg:pt-2 lg:text-sm lg:leading-[22.75px] lg:text-ck-planOnDark">
        Invite by email or phone. They get a link, pick their own food, and it lands in your cart.
      </div>
      <span className="inline-flex min-h-[48px] items-center gap-1.5 px-3 pt-2.5 text-[14px] font-semibold leading-[18px] text-[#f5721e] lg:min-h-0 lg:px-0 lg:pt-3 lg:text-sm lg:font-normal lg:text-ck-planAccent">
        <img src={icGuestFirst} alt="" aria-hidden="true" width={17} height={17} className="size-[17px] lg:hidden" />
        <IconPlus size={13} className="hidden lg:block" /> + Add your first guest
      </span>
    </button>
  );
}
