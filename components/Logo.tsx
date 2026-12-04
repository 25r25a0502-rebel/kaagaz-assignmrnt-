import Link from 'next/link';

export default function Logo({
  tone = 'ink',
  compact = false,
}: {
  tone?: 'ink' | 'cream';
  compact?: boolean;
}) {
  const text = tone === 'cream' ? 'text-cream' : 'text-ink';
  const soft = tone === 'cream' ? 'text-cream/55' : 'text-muted';
  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-2.5"
      aria-label="Kaagaz — home"
    >
      <svg
        width="30"
        height="30"
        viewBox="0 0 64 64"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="2" fill="#C05A2B" />
        <path
          d="M18 46V18h5v12.4L34.8 18h6.4L28.8 30.5 42 46h-6.6l-9-11.7L23 37.9V46h-5z"
          fill="#F7F2E8"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-[23px] leading-none tracking-[-0.03em] ${text}`}
        >
          kaagaz
        </span>
        {!compact && (
          <span
            className={`mt-1 text-[8.5px] font-semibold uppercase tracking-[0.24em] ${soft}`}
          >
            handwriting studio
          </span>
        )}
      </span>
    </Link>
  );
}
