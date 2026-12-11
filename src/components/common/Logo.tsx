import { publicAsset } from '../../api/client';

export function Logo({ compact = false, size = 36 }: { compact?: boolean; size?: number }) {
  return (
    <div className="flex items-center gap-2.5" aria-label="Vidist">
      <Mark size={size} />
      {!compact && <span className="text-xl font-bold tracking-tight">Vidist</span>}
    </div>
  );
}

export function Mark({ size = 36, className = 'rounded-[26%] shadow-glow' }: { size?: number; className?: string }) {
  return (
    <img
      src={publicAsset('logo.png')}
      width={size}
      height={size}
      className={`shrink-0 object-cover ${className}`}
      alt="Vidist"
      draggable={false}
    />
  );
}
