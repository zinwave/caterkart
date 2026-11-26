// =====================================================
// The app's one loading indicator.
//
// It replaced fourteen copies of the same six-class incantation
// (`w-4 h-4 rounded-full border-2 border-… border-t-… animate-spin-slow`),
// every one of which span at `spin-slow` — an 18-SECOND rotation meant for
// decorative background motion. At that speed a spinner does not read as
// loading, it reads as frozen, which is the opposite of what a loader is for.
//
// `tone` picks the track/head pair rather than exposing colours, so a spinner
// on an orange button cannot be given an orange head and vanish.
// =====================================================

type Tone = 'brand' | 'onDark' | 'onBrand' | 'muted';

const TONES: Record<Tone, string> = {
  /** Default: on a light surface. */
  brand: 'border-line-default border-t-swiggy-orange',
  /** On the dark rails and panels. */
  onDark: 'border-white/20 border-t-white',
  /** Inside a filled brand button, where the label is white. */
  onBrand: 'border-white/40 border-t-white',
  /** Warm surfaces in the CaterBox/celebrations design language. */
  muted: 'border-ck-dlgTrack border-t-ck-planOrange',
};

export default function Spinner({
  size = 16,
  tone = 'brand',
  className = '',
  label,
}: {
  size?: number;
  tone?: Tone;
  className?: string;
  /** Announce progress to assistive tech. Omit inside a labelled button. */
  label?: string;
}) {
  return (
    <span
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`inline-block shrink-0 animate-spin rounded-full border-2 motion-reduce:animate-none ${TONES[tone]} ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

/**
 * A centred spinner with a line of text, for a panel that is still filling.
 * Fades in so a fast response does not flash a loader on and off.
 */
export function LoadingRow({
  children,
  tone = 'brand',
  className = '',
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={`flex animate-fade-in items-center justify-center gap-2 py-10 text-sm text-ink-tertiary ${className}`}
    >
      <Spinner tone={tone} />
      {children}
    </div>
  );
}
