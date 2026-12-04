export default function Stars({
  rating,
  className = '',
}: {
  rating: number;
  className?: string;
}) {
  const rounded = Math.max(0, Math.min(5, Math.round(rating)));
  return (
    <span
      className={`inline-flex items-center gap-0.5 leading-none ${className}`}
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          aria-hidden="true"
          className={star <= rounded ? 'text-[#b7791f]' : 'text-line'}
        >
          ★
        </span>
      ))}
    </span>
  );
}
