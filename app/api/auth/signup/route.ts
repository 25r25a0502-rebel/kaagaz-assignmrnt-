import { NextRequest } from 'next/server';
import { createUser, setSessionCookie } from '@/lib/auth';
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
    key: `auth-signup:${clientIp(req)}`,
    limit: 5,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  let body: {
    name?: string;
    phone?: string;
    email?: string;
    password?: string;
  };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const result = await createUser({
    name: body.name || '',
    phone: body.phone || '',
    email: body.email || '',
    password: body.password || '',
  });

  if (!result.ok) {
    return Response.json(
      { error: 'Please check the highlighted fields.', errors: result.errors },
      { status: 422 }
    );
  }

  await setSessionCookie(result.user.id);
  return Response.json(
    { user: result.user },
    { status: 201, headers: { 'Cache-Control': 'no-store' } }
  );
}
