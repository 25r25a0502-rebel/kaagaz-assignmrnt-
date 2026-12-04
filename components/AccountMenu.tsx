'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface AccountUser {
  name: string;
  email: string;
  isAdmin?: boolean;
}

export default function AccountMenu({ mobile = false }: { mobile?: boolean }) {
  const router = useRouter();
  const [user, setUser] = useState<AccountUser | null>(null);
  const [adminSession, setAdminSession] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;

    async function refresh() {
      const loadUser = fetch('/api/auth/me', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => (data?.user as AccountUser | null) ?? null)
        .catch(() => null);

      const adminToken = sessionStorage.getItem('kaagaz_admin_token');
      const loadAdmin = adminToken
        ? fetch('/api/admin/login', {
            cache: 'no-store',
            headers: { Authorization: `Bearer ${adminToken}` },
          })
            .then((res) => res.ok)
            .catch(() => false)
        : Promise.resolve(false);

      const [nextUser, nextAdmin] = await Promise.all([loadUser, loadAdmin]);
      if (!alive) return;
      setUser(nextUser);
      setAdminSession(nextAdmin);
      setReady(true);
    }

    refresh();

    const onAuthChange = () => {
      refresh();
    };
    window.addEventListener('kaagaz:auth', onAuthChange);
    window.addEventListener('focus', onAuthChange);

    return () => {
      alive = false;
      window.removeEventListener('kaagaz:auth', onAuthChange);
      window.removeEventListener('focus', onAuthChange);
    };
  }, []);

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.refresh();
  }

  if (!ready) return null;

  const showDesk = Boolean(user?.isAdmin || adminSession);

  if (!user && showDesk) {
    return mobile ? (
      <Link
        href="/admin"
        className="block border-b border-line/70 py-3 text-[15px] font-medium text-forest"
      >
        Open studio desk →
      </Link>
    ) : (
      <Link
        href="/admin"
        className="text-[13.5px] font-medium text-forest transition-colors hover:text-ink"
      >
        Studio desk
      </Link>
    );
  }

  if (user) {
    const firstName = user.name.split(' ')[0];
    if (mobile) {
      return (
        <div>
          <div className="flex items-center justify-between border-b border-line/70 py-3 text-[15px] text-ink/80">
            <span>Signed in as {firstName}</span>
            <button
              type="button"
              onClick={signOut}
              className="text-[12.5px] text-muted underline decoration-line underline-offset-4 hover:text-forest"
            >
              Sign out
            </button>
          </div>
          {showDesk && (
            <Link
              href="/admin"
              className="block border-b border-line/70 py-3 text-[15px] font-medium text-forest"
            >
              Open studio desk →
            </Link>
          )}
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2.5">
        <span className="text-[12.5px] text-muted">Hi, {firstName}</span>
        {showDesk && (
          <Link
            href="/admin"
            className="text-[12.5px] font-medium text-forest underline decoration-forest/30 underline-offset-4 hover:decoration-forest"
          >
            Studio desk
          </Link>
        )}
        <button
          type="button"
          onClick={signOut}
          className="text-[12px] text-muted underline decoration-line underline-offset-4 hover:text-forest"
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <Link
      href="/login"
      className={
        mobile
          ? 'block border-b border-line/70 py-3 text-[15px] text-ink/80'
          : 'text-[13.5px] font-medium text-ink/75 transition-colors hover:text-forest'
      }
    >
      Sign in
    </Link>
  );
}
