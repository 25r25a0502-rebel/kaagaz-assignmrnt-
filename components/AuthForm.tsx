'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const router = useRouter();
  const isSignup = mode === 'signup';
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState('');
  const [loading, setLoading] = useState(false);

  function update(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (banner) setBanner('');
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBanner('');
    setErrors({});
    setLoading(true);

    try {
      const res = await fetch(isSignup ? '/api/auth/signup' : '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isSignup
            ? form
            : { identifier: form.email || form.phone, password: form.password }
        ),
      });
      const data = (await res.json()) as {
        error?: string;
        errors?: Record<string, string>;
      };
      if (!res.ok) {
        if (data.errors) setErrors(data.errors);
        throw new Error(data.error || 'Could not sign you in.');
      }
      window.dispatchEvent(new Event('kaagaz:auth'));
      router.push('/book');
      router.refresh();
    } catch (err) {
      setBanner(
        err instanceof Error ? err.message : 'Something went wrong. Try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="border border-line bg-cream p-6 sm:p-8"
    >
      <p className="font-display text-[24px] text-ink">
        {isSignup ? 'Create your account' : 'Welcome back'}
      </p>
      <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
        {isSignup
          ? 'Save your name, number and email so the order form is filled in for you next time.'
          : 'Sign in with the email or mobile number you used when you signed up.'}
      </p>

      {banner && (
        <div
          role="alert"
          className="mt-4 border border-[#d8b4ab] bg-[#f7e8e4] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#7d2f24]"
        >
          {banner}
        </div>
      )}

      <div className="mt-5 space-y-4">
        {isSignup && (
          <div>
            <label htmlFor="auth-name" className="field-label">
              Full name
            </label>
            <input
              id="auth-name"
              className="field"
              autoComplete="name"
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              aria-invalid={Boolean(errors.name)}
              placeholder="e.g. Ayesha Rao"
            />
            {errors.name && <p className="field-error">{errors.name}</p>}
          </div>
        )}

        {isSignup ? (
          <>
            <div>
              <label htmlFor="auth-phone" className="field-label">
                Mobile number
              </label>
              <input
                id="auth-phone"
                className="field"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={13}
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                aria-invalid={Boolean(errors.phone)}
                placeholder="10-digit mobile"
              />
              {errors.phone && <p className="field-error">{errors.phone}</p>}
            </div>
            <div>
              <label htmlFor="auth-email" className="field-label">
                Email
              </label>
              <input
                id="auth-email"
                className="field"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                aria-invalid={Boolean(errors.email)}
                placeholder="you@example.com"
              />
              {errors.email && <p className="field-error">{errors.email}</p>}
            </div>
          </>
        ) : (
          <div>
            <label htmlFor="auth-identifier" className="field-label">
              Email or mobile number
            </label>
            <input
              id="auth-identifier"
              className="field"
              autoComplete="username"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              aria-invalid={Boolean(errors.identifier)}
              placeholder="you@example.com or 10-digit mobile"
            />
            {errors.identifier && (
              <p className="field-error">{errors.identifier}</p>
            )}
          </div>
        )}

        <div>
          <label htmlFor="auth-password" className="field-label">
            Password
          </label>
          <input
            id="auth-password"
            className="field"
            type="password"
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            value={form.password}
            onChange={(e) => update('password', e.target.value)}
            aria-invalid={Boolean(errors.password)}
            placeholder={isSignup ? 'At least 6 characters' : 'Your password'}
          />
          {errors.password && <p className="field-error">{errors.password}</p>}
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="btn-primary mt-5 w-full !min-h-[48px]"
      >
        {loading
          ? isSignup
            ? 'Creating account…'
            : 'Signing in…'
          : isSignup
            ? 'Create account'
            : 'Sign in'}
      </button>

      <p className="mt-4 text-center text-[12.5px] text-muted">
        {isSignup ? 'Already have an account? ' : 'New to Kaagaz? '}
        <Link
          href={isSignup ? '/login' : '/signup'}
          className="font-medium text-forest underline decoration-forest/30 underline-offset-2"
        >
          {isSignup ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </form>
  );
}
