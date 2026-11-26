import { useMemo, useState, ComponentType } from 'react';
import { DietaryPref } from '../data/mock';
import { useCelebration } from '../state/CelebrationContext';
import type { Contact } from '../lib/api';
import { MemberAvatar } from './MemberAvatar';
import { DietMark } from './DietMark';
import {
  IconUsers, IconMail, IconPhone, IconClose, IconSearch, IconCheck, IconPlus,
  IconLink, IconSparkles,
} from './icons/Icons';
import Spinner from './Spinner';

type IconType = ComponentType<{ size?: number; className?: string }>;
type Tab = 'recent' | 'email' | 'phone';

const initialsFor = (name: string) => {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? '?') + (p[1]?.[0] ?? '')).toUpperCase();
};

// =====================================================
// Invite a guest — Figma 1:2648 (the dialog over the planning page).
//
// "Recent" is the host's REAL address book — everyone they have actually
// invited to a past celebration (GET /api/celebrations/contacts). There is no
// seeded friends list: a brand-new host sees an honest empty state and invites
// their first guest by email or phone.
//
// Adding a guest creates them on the backend and mints a REAL invite link,
// which we show for copying — that link is what the guest opens on their phone.
//
// The frame draws only the Recent tab in its resting state. Everything it does
// not draw is kept from the previous dialog and dressed in the same warm
// palette: the Email/Phone forms, the error banner, the loading and empty
// states, and the minted-link screen that follows a successful invite.
// =====================================================

export default function AddGuestModal({ onClose }: { onClose: () => void }) {
  const { guests, contacts, contactsLoading, addGuestByContact } = useCelebration();

  const [tab, setTab] = useState<Tab>('recent');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** the link we just minted, shown so the host can send it */
  const [minted, setMinted] = useState<{
    name: string;
    url: string;
    contact: { type: 'email' | 'phone'; value: string };
  } | null>(null);

  const addedContacts = useMemo(
    () =>
      new Set(
        guests
          .map((g) => (g.contact?.value ?? g.name).toLowerCase())
          .filter(Boolean),
      ),
    [guests],
  );

  async function add(d: { name: string; contact: { type: 'email' | 'phone'; value: string } }) {
    setBusy(true);
    setError(null);
    try {
      const { inviteUrl } = await addGuestByContact(d);
      setMinted({ name: d.name, url: inviteUrl, contact: d.contact });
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
        className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border border-[rgba(240,229,223,0.6)] bg-white p-6 shadow-[0_20px_25px_rgba(45,31,24,0.22)] animate-fade-in-up sm:max-w-[640px] sm:rounded-[32px] sm:p-10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-ck-dlgLine pb-6">
          <div className="flex min-w-0 items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ck-dlgTile text-ck-planOrange shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
              <IconUsers size={26} />
            </div>
            <div className="min-w-0">
              <h3 className="text-[22px] font-bold leading-[32px] tracking-[-0.39px] text-ck-planInk sm:text-[26px]">
                Invite a guest
              </h3>
              <p className="pt-1 text-[15px] leading-[22px] text-ck-dlgMute">
                Pick someone you've invited before, or invite by email or phone.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ck-dlgMute transition hover:bg-ck-dlgTrack hover:text-ck-planInk"
          >
            <IconClose size={18} />
          </button>
        </div>

        {/* The link we just created — this is the whole point of the flow. */}
        {minted ? (
          <MintedLink
            name={minted.name}
            url={minted.url}
            contact={minted.contact}
            onAddAnother={() => setMinted(null)}
            onDone={onClose}
          />
        ) : (
          <div className="flex flex-col gap-6 pt-6">
            <div className="flex w-full gap-1 rounded-full bg-ck-dlgTrack p-1.5">
              <TabBtn
                label="Recent"
                icon={IconUsers}
                active={tab === 'recent'}
                onClick={() => setTab('recent')}
              />
              <TabBtn
                label="Email"
                icon={IconMail}
                active={tab === 'email'}
                onClick={() => setTab('email')}
              />
              <TabBtn
                label="Phone"
                icon={IconPhone}
                active={tab === 'phone'}
                onClick={() => setTab('phone')}
              />
            </div>

            {error && (
              <div className="rounded-[18px] bg-red-50 px-4 py-2.5 text-[13px] font-semibold text-swiggy-red">
                {error}
              </div>
            )}

            {tab === 'recent' && (
              <RecentTab
                contacts={contacts}
                loading={contactsLoading}
                busy={busy}
                addedContacts={addedContacts}
                onPick={(c) =>
                  add({
                    name: c.name,
                    contact: c.email
                      ? { type: 'email', value: c.email }
                      : { type: 'phone', value: c.phone ?? '' },
                  })
                }
                onInviteNew={() => setTab('email')}
              />
            )}

            {(tab === 'email' || tab === 'phone') && (
              <ContactTab type={tab} busy={busy} onAdd={add} />
            )}

            <FastLinkNote />
          </div>
        )}
      </div>
    </div>
  );
}

/** The frame's reassurance card, under whichever tab is open. */
function FastLinkNote() {
  return (
    <div className="flex items-start gap-3.5 rounded-[20px] border border-ck-dlgTile bg-ck-dlgInfo p-4">
      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-ck-planOrange shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
        <IconSparkles size={16} />
      </div>
      <div className="min-w-0">
        <div className="text-sm font-bold leading-[20px] text-ck-planInk">Fast link sharing</div>
        <p className="pt-0.5 text-[13px] leading-[18px] text-ck-dlgMute">
          Invited guests will get an instant magic pass to build their portions with you!
        </p>
      </div>
    </div>
  );
}

function TabBtn({
  label,
  icon: Icon,
  active,
  onClick,
}: {
  label: string;
  icon: IconType;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm leading-[20px] transition-all ${
        active
          ? 'bg-white font-bold text-ck-planInk shadow-[0_2px_4px_rgba(58,47,42,0.08)]'
          : 'text-ck-dlgMute hover:text-ck-planInk'
      }`}
    >
      <Icon size={14} />
      {label}
    </button>
  );
}

// ============ The real invite link ============
function MintedLink({
  name,
  url,
  contact,
  onAddAnother,
  onDone,
}: {
  name: string;
  url: string;
  contact: { type: 'email' | 'phone'; value: string };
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
  // If we have their number, deep-link straight to that chat; else open a share.
  const digits = contact.value.replace(/[^0-9]/g, '');
  const whatsappHref =
    contact.type === 'phone' && digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
  const emailHref =
    `mailto:${contact.type === 'email' ? contact.value : ''}` +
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
function ContactTab({
  type,
  busy,
  onAdd,
}: {
  type: 'email' | 'phone';
  busy: boolean;
  onAdd: (d: { name: string; contact: { type: 'email' | 'phone'; value: string } }) => void;
}) {
  const [name, setName] = useState('');
  const [value, setValue] = useState('');
  const [note, setNote] = useState<string | null>(null);

  const valid = name.trim().length > 1 && value.trim().length > 4;

  // Contact Picker API — mobile browsers only (Android Chrome). Lets the host
  // pull a name + number straight from their phone book.
  const pickFromPhoneBook = async () => {
    setNote(null);
    const nav = navigator as unknown as {
      contacts?: { select?: (p: string[], o: { multiple: boolean }) => Promise<any[]> };
    };
    if (!nav.contacts?.select) {
      setNote('Phone-book access needs a mobile browser — type the number instead.');
      return;
    }
    try {
      const picked = await nav.contacts.select(['name', 'tel'], { multiple: false });
      const c = picked?.[0];
      if (c?.name?.[0]) setName(String(c.name[0]));
      if (c?.tel?.[0]) setValue(String(c.tel[0]));
    } catch {
      /* the host cancelled the picker */
    }
  };

  return (
    <div className="space-y-3">
      {type === 'phone' && (
        <button
          onClick={pickFromPhoneBook}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-ck-dlgTrack py-3 text-sm font-bold text-ck-planInk transition hover:brightness-95"
        >
          <IconUsers size={15} /> Import from phone book
        </button>
      )}

      <Field label="Guest name">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Aisha Khan"
          className="w-full bg-transparent py-1 text-[15px] text-ck-planInk outline-none placeholder:text-ck-dlgHint"
        />
      </Field>
      <Field label={type === 'email' ? 'Email address' : 'Phone number'}>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          type={type === 'email' ? 'email' : 'tel'}
          inputMode={type === 'email' ? 'email' : 'tel'}
          placeholder={type === 'email' ? 'name@example.com' : '+91 9XXXX XXXXX'}
          className="w-full bg-transparent py-1 text-[15px] text-ck-planInk outline-none placeholder:text-ck-dlgHint"
        />
      </Field>

      {note && <div className="px-1 text-[11px] text-ck-dlgMute">{note}</div>}

      <div className="rounded-[18px] border border-ck-dlgTile bg-ck-dlgInfo p-3 text-[12px] leading-relaxed text-ck-dlgMute">
        We'll create a personal invite link. Send it over{' '}
        {type === 'email' ? 'email' : 'WhatsApp'} — they open it, pick dishes and set their own food
        preference, and their choices land in your cart. No app, no account.
      </div>

      <button
        disabled={!valid || busy}
        onClick={() => onAdd({ name: name.trim(), contact: { type, value: value.trim() } })}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-ck-planOrange py-3 text-sm font-bold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:bg-ck-planOrange/40 disabled:text-white/70"
      >
        {busy ? (
          <>
            <Spinner tone="onBrand" />
            Creating invite…
          </>
        ) : (
          <>
            Create invite link {type === 'email' ? <IconMail size={16} /> : <IconPhone size={16} />}
          </>
        )}
      </button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[18px] bg-ck-dlgField px-4 py-3">
      <div className="text-[11px] font-bold uppercase tracking-[0.55px] text-ck-dlgMute">
        {label}
      </div>
      <div className="mt-1">{children}</div>
    </div>
  );
}

export function DietChip({ d }: { d?: DietaryPref }) {
  if (!d) return null;
  const map: Record<DietaryPref, { label: string; cls: string }> = {
    veg: { label: 'Veg', cls: 'bg-green-50 text-green-700' },
    'non-veg': { label: 'Non-veg', cls: 'bg-red-50 text-red-700' },
    jain: { label: 'Jain', cls: 'bg-amber-50 text-amber-700' },
    vegan: { label: 'Vegan', cls: 'bg-lime-50 text-lime-700' },
  };
  const m = map[d];
  return (
    <span
      className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded font-semibold ${m.cls}`}
    >
      <DietMark d={d} size={11} />
      {m.label}
    </span>
  );
}
