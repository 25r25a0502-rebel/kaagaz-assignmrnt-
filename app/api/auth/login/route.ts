import { NextRequest } from 'next/server';
import { authenticate, setSessionCookie } from '@/lib/auth';
import {
  bodyTooLarge,
  checkRateLimit,
  clientIp,
  tooManyRequests,
} from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  if (bodyTooLarge(req, 8_000)) {
    return Response.json({ error: 'Invalid request.' }, { status: 413 });
  }

  const limit = checkRateLimit({
    key: `auth-login:${clientIp(req)}`,
    limit: 10,
    windowMs: 10 * 60 * 1000,
  });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  let body: { identifier?: string; email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const identifier = (body.identifier || body.email || '').trim();
  const password = body.password || '';

  if (!identifier || !password) {
    return Response.json(
      { error: 'Enter your email or mobile number and password.' },
      { status: 422 }
    );
  }

  const user = await authenticate(identifier, password);
  if (!user) {
    return Response.json(
      { error: 'Those details do not match an account. Try again or sign up.' },
      { status: 401 }
    );
  }

  await setSessionCookie(user.id);
  return Response.json(
    { user },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
