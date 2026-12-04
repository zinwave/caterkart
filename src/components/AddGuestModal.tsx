import { useMemo, useState } from 'react';
import { useCelebration } from '../state/CelebrationContext';
import type { Contact } from '../lib/api';
import { MemberAvatar } from './MemberAvatar';
import { DietMark } from './DietMark';
import {
  IconClose, IconSearch, IconCheck, IconMail, IconLink, IconPhone, IconPlus, IconUsers,
} from './icons/Icons';
import Spinner from './Spinner';

import icHeader from '../assets/invite/header.svg';
import icClose from '../assets/invite/close.svg';
import icTabNew from '../assets/invite/tab-new.svg';
import icTabRecent from '../assets/invite/tab-recent.svg';
import icFieldName from '../assets/invite/field-name.svg';
import icFieldEmail from '../assets/invite/field-email.svg';
import icFieldPhone from '../assets/invite/field-phone.svg';
import icCaret from '../assets/invite/caret.svg';
import icLink from '../assets/invite/link.svg';
import icSpark from '../assets/invite/spark.svg';

type Tab = 'new' | 'recent';

const initialsFor = (name: string) => {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? '?') + (p[1]?.[0] ?? '')).toUpperCase();
};

// =====================================================
// Invite a guest — Figma 208:12665.
//
// Two tabs, not three. The old dialog split "invite by email" and "invite by
// phone" into separate forms, which forced a choice the product does not
// actually care about: nothing is ever sent to either. The frame folds them
// into one "New guest" form where the name is the only required field and
// email/phone are a note-to-self for recognising the person later.
//
// "Recent" is the host's REAL address book — everyone they have actually
// invited to a past celebration (GET /api/celebrations/contacts, derived from
// their own Member rows). There is no seeded friends list: a brand-new host
// sees an honest empty state.
//
// Adding a guest mints a real invite link, which the MintedLink screen below
// shows for copying. The frame does not draw that screen, the error banner or
// the loading states — those are kept and dressed in the same palette.
// =====================================================

export default function AddGuestModal({ onClose }: { onClose: () => void }) {
  const { guests, contacts, contactsLoading, addGuestByContact } = useCelebration();

  const [tab, setTab] = useState<Tab>('new');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** the link we just minted, shown so the host can send it */
  const [minted, setMinted] = useState<{
    name: string;
    url: string;
    contact?: { type: 'email' | 'phone'; value: string };
  } | null>(null);

  const addedContacts = useMemo(
    () =>
      new Set(
        guests.map((g) => (g.contact?.value ?? g.name).toLowerCase()).filter(Boolean),
      ),
    [guests],
  );

  async function add(d: { name: string; email?: string; phone?: string }) {
    setBusy(true);
    setError(null);
    try {
      const { inviteUrl } = await addGuestByContact(d);
      setMinted({
        name: d.name,
        url: inviteUrl,
        contact: d.email
          ? { type: 'email', value: d.email }
          : d.phone
            ? { type: 'phone', value: d.phone }
            : undefined,
      });
    } catch (e) {
      setError(
        e instanceof Error
          ? 'Could not create the invite. Is the API running?'
          : 'Could not create the invite.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 grid place-items-end bg-[rgba(45,31,24,0.55)] p-0 backdrop-blur-[6px] animate-fade-in sm:place-items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Invite a guest"
    >
      <div
        className="max-h-[92vh] w-full animate-fade-in-up overflow-y-auto rounded-t-[28px] bg-white p-6 shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] sm:max-w-[420px] sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-ck-igLine pb-[17px]">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-ck-igTile">
              <img src={icHeader} alt="" className="size-5" />
            </span>
            <div className="min-w-0">
              <h3 className="text-[20px] font-bold leading-[26px] tracking-[-0.2px] text-ck-igInk">
                Invite a guest
              </h3>
              <p className="text-[13px] leading-[18px] text-ck-igMuted">
                Add a guest by name. We&rsquo;ll create a personal invite link you can share
                anywhere.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 shrink-0 place-items-center rounded-full transition hover:bg-ck-igField"
          >
            <img src={icClose} alt="" className="size-4" />
          </button>
        </div>

        {minted ? (
          <MintedLink
            name={minted.name}
            url={minted.url}
            contact={minted.contact}
            onAddAnother={() => setMinted(null)}
            onDone={onClose}
          />
        ) : (
          <>
            {/* Tabs */}
            <div className="pt-4">
              <div className="flex w-full rounded-full bg-ck-igField p-1" role="tablist">
                <TabBtn
                  icon={icTabNew}
                  label="New guest"
                  active={tab === 'new'}
                  onClick={() => setTab('new')}
                />
                <TabBtn
                  icon={icTabRecent}
                  label="Recent"
                  active={tab === 'recent'}
                  onClick={() => setTab('recent')}
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-[13px] font-semibold text-swiggy-red"
              >
                {error}
              </div>
            )}

            <div className="flex flex-col gap-4 pt-4">
              {tab === 'new' ? (
                <NewGuestForm busy={busy} onSubmit={add} />
              ) : (
                <RecentTab
                  contacts={contacts}
                  loading={contactsLoading}
                  addedContacts={addedContacts}
                  busy={busy}
                  onPick={(c) => add({ name: c.name, email: c.email, phone: c.phone })}
                  onInviteNew={() => setTab('new')}
                />
              )}

              <FastLinkNote />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** The one form: a required name, and two optional ways to recognise them. */
function NewGuestForm({
  busy, onSubmit,
}: {
  busy: boolean;
  onSubmit: (d: { name: string; email?: string; phone?: string }) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const canSubmit = name.trim().length > 0 && !busy;

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!canSubmit) return;
        onSubmit({
          name: name.trim(),
          email: email.trim() || undefined,
          phone: phone.trim() ? `+91${phone.replace(/\D/g, '')}` : undefined,
        });
      }}
    >
      <label className="flex flex-col gap-1">
        <span className="text-[13px] font-semibold leading-[18px] text-ck-igInk">Guest name</span>
        <span className="relative flex items-center">
          <img src={icFieldName} alt="" className="pointer-events-none absolute left-4 size-4" />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Diya Takkar"
            autoFocus
            className="w-full rounded-full border border-transparent bg-ck-igField py-3.5 pl-[45px] pr-[17px] text-[14px] text-ck-igInk outline-none transition placeholder:text-ck-igMuted focus:border-ck-planOrange focus:bg-white focus:shadow-[0px_0px_0px_2px_rgba(224,113,25,0.3)]"
          />
        </span>
      </label>

      <OptionalField label="Email address" icon={icFieldEmail}>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          placeholder="name@example.com"
          className="w-full rounded-full border border-transparent bg-ck-igField py-3.5 pl-[45px] pr-[17px] text-[14px] text-ck-igInk outline-none transition placeholder:text-ck-igMuted focus:border-ck-planOrange focus:bg-white focus:shadow-[0px_0px_0px_2px_rgba(224,113,25,0.3)]"
        />
      </OptionalField>

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold leading-[18px] text-ck-igInk">Phone number</span>
          <OptionalPill />
        </div>
        <div className="flex items-center rounded-full border border-transparent bg-ck-igField p-px focus-within:border-ck-planOrange focus-within:bg-white focus-within:shadow-[0px_0px_0px_2px_rgba(224,113,25,0.3)]">
          <span className="flex items-center pl-4 pr-2">
            <img src={icFieldPhone} alt="" className="size-4" />
          </span>
          {/* One country for now — the field is a display of that, not a
              picker, so it is not a <select> pretending to have options. */}
          <span className="flex items-center gap-1 py-3 pr-2 text-[14px] font-medium text-ck-igInk">
            +91
            <img src={icCaret} alt="" className="size-[21px]" />
          </span>
          <span aria-hidden className="h-4 w-px bg-ck-igDivide" />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            inputMode="numeric"
            placeholder="63959 65952"
            aria-label="Phone number"
            className="min-w-0 flex-1 bg-transparent py-3 pl-3 pr-4 text-[14px] text-ck-igInk outline-none placeholder:text-ck-igMuted"
          />
        </div>
      </div>

      <p className="text-[12px] font-medium leading-4 text-ck-igMuted">
        Email and phone are optional — they only help you recognise this guest later. We
        won&rsquo;t send any messages.
      </p>

      <button
        type="submit"
        disabled={!canSubmit}
        className="mt-1 flex w-full items-center justify-center gap-2 rounded-full bg-ck-igTile px-5 py-3 text-[14px] font-semibold leading-5 text-ck-igCtaInk transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? (
          <>
            <Spinner /> Creating…
          </>
        ) : (
          <>
            <img src={icLink} alt="" className="size-4" /> Create invite link
          </>
        )}
      </button>
    </form>
  );
}

function OptionalPill() {
  return (
    <span className="rounded-full bg-ck-igField px-2 py-0.5 text-[12px] font-medium leading-4 text-ck-igMuted">
      Optional
    </span>
  );
}

function OptionalField({
  label, icon, children,
}: { label: string; icon: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-semibold leading-[18px] text-ck-igInk">{label}</span>
        <OptionalPill />
      </div>
      <span className="relative flex items-center">
        <img src={icon} alt="" className="pointer-events-none absolute left-4 size-4" />
        {children}
      </span>
    </div>
  );
}

function TabBtn({
  icon, label, active, onClick,
}: { icon: string; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`flex flex-1 items-center justify-center gap-2 rounded-full py-2 text-[13px] font-semibold leading-[18px] transition ${
        active
          ? 'bg-white text-ck-igInk drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]'
          : 'text-ck-igMuted'
      }`}
    >
      <img src={icon} alt="" className="size-4" />
      {label}
    </button>
  );
}

function FastLinkNote() {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-ck-igNoteLn bg-ck-igNoteBg p-[17px]">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)]">
        <img src={icSpark} alt="" className="size-4" />
      </span>
      <div className="min-w-0">
        <div className="text-[14px] font-semibold leading-5 text-ck-igInk">Fast link sharing</div>
        <p className="text-[13px] leading-[18px] text-ck-igMuted">
          Copy the link and share it on WhatsApp or anywhere you like. Guests get an instant
          magic pass to build their portions with you!
        </p>
      </div>
    </div>
  );
}

function MintedLink({
  name,
  url,
  contact,
  onAddAnother,
  onDone,
}: {
  name: string;
  url: string;
  /** Absent when the guest was added by name alone. */
  contact?: { type: 'email' | 'phone'; value: string };
  onAddAnother: () => void;
  onDone: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const message = `Hey ${name}! Join my celebration — pick your dishes here: ${url}`;
  // If we have their number, deep-link straight to that chat; else open a
  // blank share. A guest added by name alone has neither, which is why both
  // fall back to an unaddressed compose rather than assuming a recipient.
  const digits = contact?.value.replace(/[^0-9]/g, '') ?? '';
  const whatsappHref =
    contact?.type === 'phone' && digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
  const emailHref =
    `mailto:${contact?.type === 'email' ? contact.value : ''}` +
    `?subject=${encodeURIComponent('Join my celebration')}&body=${encodeURIComponent(message)}`;

  return (
    <div className="flex flex-col gap-6 pt-6">
      {/* Centred confirmation — the frame puts the whole block on the axis. */}
      <div className="flex flex-col items-center pb-1 pt-2">
        <div className="grid h-[72px] w-[72px] place-items-center rounded-full bg-ck-dlgWin text-ck-chipMove shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
          <IconCheck size={28} />
        </div>
        <h3 className="pt-4 text-center text-[24px] font-extrabold leading-[34px] tracking-[-0.56px] text-ck-planInk sm:text-[28px]">
          {name} is invited
        </h3>
        <p className="pt-2.5 text-center text-[15px] leading-[23px] text-ck-dlgMute">
          Send them this link. They'll open it on their own phone — no app, no account — pick
          their dishes and set their own food preference, and their choices appear in your cart.
        </p>
      </div>

      {/* The link, with Copy sitting inside the field */}
      <div className="flex h-[52px] items-center justify-between gap-2 overflow-hidden rounded-2xl border border-ck-dlgLine bg-ck-dlgField py-px pl-4 pr-[7px] shadow-[inset_0_2px_4px_1px_rgba(0,0,0,0.05)]">
        <span className="min-w-0 flex-1 truncate font-mono text-[13px] leading-[20px] text-ck-dlgMute">
          {url}
        </span>
        <button
          onClick={copy}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-ck-planOrange px-4 text-sm font-bold text-white shadow-[0_2px_4px_rgba(249,127,26,0.3)] transition hover:brightness-105"
        >
          {copied ? (
            <>
              <IconCheck size={14} /> Copied
            </>
          ) : (
            <>
              <IconLink size={14} /> Copy
            </>
          )}
        </button>
      </div>

      {/* Send the link straight over WhatsApp or email */}
      <div className="flex gap-3">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#25d366] text-[15px] font-bold text-white shadow-[0_2px_5px_rgba(37,211,102,0.3)] transition hover:brightness-95 active:scale-[0.98]"
        >
          <IconPhone size={16} /> WhatsApp
        </a>
        <a
          href={emailHref}
          className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-ck-dlgOutline bg-white text-[15px] font-bold text-ck-planInk shadow-[0_1px_1px_rgba(0,0,0,0.05)] transition hover:border-ck-planOrange active:scale-[0.98]"
        >
          <IconMail size={16} /> Email
        </a>
      </div>

      <div className="flex items-center justify-between border-t border-ck-dlgLine pt-4">
        <button
          onClick={onAddAnother}
          className="inline-flex items-center gap-1.5 text-base font-bold tracking-[-0.08px] text-ck-planInk transition hover:text-ck-planOrange"
        >
          <IconPlus size={12} /> Invite another
        </button>
        <button
          onClick={onDone}
          className="h-[52px] rounded-full bg-ck-planOrange px-8 text-base font-bold text-white shadow-[0_4px_8px_rgba(249,127,26,0.4)] transition hover:brightness-105"
        >
          Done
        </button>
      </div>
    </div>
  );
}

// ============ Recent (the host's REAL address book) ============
function RecentTab({
  contacts,
  loading,
  busy,
  addedContacts,
  onPick,
  onInviteNew,
}: {
  contacts: Contact[];
  loading: boolean;
  busy: boolean;
  addedContacts: Set<string>;
  onPick: (c: Contact) => void;
  onInviteNew: () => void;
}) {
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const lc = q.trim().toLowerCase();
    if (!lc) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(lc) ||
        (c.email ?? '').toLowerCase().includes(lc) ||
        (c.phone ?? '').includes(lc),
    );
  }, [q, contacts]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-sm text-ck-dlgMute">
        <Spinner tone="muted" />
        Loading your contacts…
      </div>
    );
  }

  // An honest empty state — we do not invent friends.
  if (contacts.length === 0) {
    return (
      <div className="py-8 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-ck-dlgTile text-ck-planOrange">
          <IconUsers size={26} />
        </div>
        <div className="mt-3 font-bold text-ck-planInk">No one here yet</div>
        <p className="mx-auto mt-1 max-w-xs text-[13px] leading-relaxed text-ck-dlgMute">
          People you invite will show up here next time, so you can re-invite them in one tap.
        </p>
        <button
          onClick={onInviteNew}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-ck-planOrange px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-105"
        >
          <IconMail size={15} /> Invite by email or phone
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="relative">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search people you've invited…"
          className="h-12 w-full rounded-[18px] bg-ck-dlgField pl-11 pr-4 text-[15px] text-ck-planInk outline-none transition placeholder:text-ck-dlgHint focus:ring-2 focus:ring-ck-planOrange/30"
        />
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ck-dlgHint">
          <IconSearch size={15} />
        </span>
      </div>

      <div className="-mx-1 max-h-[320px] space-y-1 overflow-y-auto px-1">
        {list.map((c) => {
          const key = (c.email || c.phone || c.name).toLowerCase();
          const added = addedContacts.has(key);
          return (
            <div
              key={key}
              className={`flex items-center justify-between gap-3 rounded-[20px] p-[15px] transition ${
                added ? 'bg-ck-chipMoveBg/60' : 'hover:bg-ck-dlgField'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <MemberAvatar
                  m={{
                    id: key,
                    name: c.name,
                    initials: initialsFor(c.name),
                    color: 'bg-ck-dlgAvatar',
                  }}
                  size={44}
                />
                <div className="min-w-0">
                  <div className="truncate text-base font-bold leading-[20px] text-ck-planInk">
                    {c.name}
                  </div>
                  <div className="truncate text-[13px] leading-[20px] text-ck-dlgMute">
                    {c.email || c.phone || 'No contact saved'}
                    {c.times > 1 && <> · {c.times} celebrations</>}
                  </div>
                </div>
              </div>
              <button
                onClick={() => !added && !busy && onPick(c)}
                disabled={added || busy}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-5 py-1.5 text-sm font-bold transition active:scale-95 disabled:opacity-60 ${
                  added
                    ? 'cursor-default bg-ck-chipMove text-white'
                    : 'border border-ck-planOrange bg-white text-ck-planOrange shadow-[0_1px_1px_rgba(0,0,0,0.05)] hover:bg-ck-dlgInfo'
                }`}
              >
                {added ? (
                  <>
                    <IconCheck size={13} /> Added
                  </>
                ) : (
                  <>+ Invite</>
                )}
              </button>
            </div>
          );
        })}

        {list.length === 0 && (
          <div className="py-8 text-center text-sm text-ck-dlgMute">
            No one matches "{q}".
            <br />
            <span className="text-xs">Try the email or phone tab.</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ============ Email / Phone tab ============
