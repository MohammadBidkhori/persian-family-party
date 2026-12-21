interface FamilyBadgeProps {
  name: string;
  color?: string;
  size?: 'sm' | 'md';
}

export function FamilyBadge({ name, color = '#3B82F6', size = 'sm' }: FamilyBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-bold border border-white/15 ${
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3.5 py-1 text-sm'
      }`}
      style={{ backgroundColor: `${color}28`, color: '#fff', borderColor: `${color}66` }}
    >
      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
      <span className="truncate max-w-[140px]">{name}</span>
    </span>
  );
}
