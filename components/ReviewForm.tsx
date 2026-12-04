'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const STARS = [1, 2, 3, 4, 5];

export default function ReviewForm({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState('');
  const [phoneLast4, setPhoneLast4] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');

    if (rating < 1) {
      setError('Choose a star rating first.');
      return;
    }
    if (message.trim().length < 5) {
      setError('Write a short review of at least 5 characters.');
      return;
    }
    if (!/^\d{4}$/.test(phoneLast4)) {
      setError('Enter the last 4 digits of the mobile number on this order.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, rating, message, phoneLast4 }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not post the review. Please try again.');
        return;
      }
      router.refresh();
    } catch {
      setError('Could not post the review. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4">
      <fieldset>
        <legend className="field-label">Your rating</legend>
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
          {STARS.map((star) => (
            <label
              key={star}
              className="cursor-pointer rounded-sm focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-forest"
              title={`${star} star${star === 1 ? '' : 's'}`}
            >
              <input
                type="radio"
                name="rating"
                value={star}
                checked={rating === star}
                onChange={() => {
                  setRating(star);
                  setError('');
                }}
                className="sr-only"
                aria-label={`${star} star${star === 1 ? '' : 's'}`}
              />
              <span
                aria-hidden="true"
                className={`text-[32px] leading-none transition-colors ${
                  star <= rating ? 'text-[#b7791f]' : 'text-line hover:text-[#c99a43]'
                }`}
              >
                ★
              </span>
            </label>
          ))}
          <span className="ml-2 text-[12px] text-muted">
            {rating ? `${rating} / 5` : 'Tap to rate'}
          </span>
        </div>
      </fieldset>

      <div className="mt-4">
        <label htmlFor="review-message" className="field-label">
          Your review
        </label>
        <textarea
          id="review-message"
          className="field min-h-[96px] resize-y"
          value={message}
          onChange={(event) => {
            setMessage(event.target.value);
            setError('');
          }}
          maxLength={500}
          placeholder="How was the handwriting, the finish and the pickup?"
        />
        <p className="hint mt-1.5">{message.length} / 500 characters</p>
      </div>

      <div className="mt-4 max-w-[240px]">
        <label htmlFor="review-phone" className="field-label">
          Last 4 digits of your mobile
        </label>
        <input
          id="review-phone"
          className="field"
          inputMode="numeric"
          autoComplete="off"
          value={phoneLast4}
          onChange={(event) => {
            setPhoneLast4(event.target.value.replace(/\D/g, '').slice(0, 4));
            setError('');
          }}
          maxLength={4}
          placeholder="1234"
        />
        <p className="hint mt-1.5">Used only to confirm this is your order.</p>
      </div>

      {error && <p className="field-error mt-3">{error}</p>}

      <button
        type="submit"
        className="btn-primary mt-4 w-full !min-h-[44px] sm:w-auto"
        disabled={submitting}
      >
        {submitting ? 'Posting…' : 'Post review'}
      </button>
    </form>
  );
}
