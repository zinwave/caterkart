import { Member } from '../data/mock';

export function MemberAvatar({
  m, size = 28, ring, ringClass = 'ring-white',
}: { m: Member; size?: number; ring?: boolean; ringClass?: string }) {
  return (
    <div
      title={m.name}
      // `ringClass` exists because the ring has to read as the surface behind
      // it, and the group rail is dark — a white ring there looks like a halo.
      className={`${m.color} grid place-items-center rounded-full text-white font-semibold ${ring ? `ring-2 ${ringClass}` : ''}`}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {m.initials}
    </div>
  );
}

export function MemberStack({
  ms, size = 26, ringClass,
}: { ms: Member[]; size?: number; ringClass?: string }) {
  return (
    <div className="flex -space-x-2">
      {ms.map((m) => (
        <MemberAvatar key={m.id} m={m} size={size} ring ringClass={ringClass} />
      ))}
    </div>
  );
}
