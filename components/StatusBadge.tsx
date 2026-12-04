import type { OrderStatus } from '@/lib/types';

const META: Record<
  OrderStatus,
  { label: string; className: string; dot: string }
> = {
  pending_payment: {
    label: 'Awaiting payment',
    className: 'border-[#c9a27e] bg-[#f6e9db] text-[#7a4a25]',
    dot: 'bg-[#a96848]',
  },
  confirmed: {
    label: 'Confirmed',
    className: 'border-forest/25 bg-forest/[0.07] text-forest',
    dot: 'bg-forest',
  },
  writing: {
    label: 'Being written',
    className: 'border-[#8d9278] bg-[#eceee0] text-[#4a5138]',
    dot: 'bg-[#6c7350]',
  },
  ready: {
    label: 'Ready for collection',
    className: 'border-forest/40 bg-forest text-cream',
    dot: 'bg-cream',
  },
  collected: {
    label: 'Collected',
    className: 'border-line bg-paper-deep/70 text-muted',
    dot: 'bg-muted',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'border-[#d8b4ab] bg-[#f7e8e4] text-[#8f3226]',
    dot: 'bg-[#8f3226]',
  },
};

export default function StatusBadge({
  status,
  size = 'md',
}: {
  status: OrderStatus;
  size?: 'sm' | 'md';
}) {
  const meta = META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${
        size === 'sm'
          ? 'px-2 py-0.5 text-[10.5px] tracking-[0.04em]'
          : 'px-2.5 py-1 text-[11.5px]'
      } ${meta.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
