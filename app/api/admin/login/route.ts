import { NextRequest } from 'next/server';
import {
  checkCredentials,
  issueAdminToken,
  adminUnauthorized,
  isAdminRequest,
} from '@/lib/admin-auth';
import {
  bodyTooLarge,
  checkRateLimit,
  clientIp,
  tooManyRequests,
} from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (bodyTooLarge(req, 4_000)) {
    return Response.json({ error: 'Invalid request.' }, { status: 413 });
  }

  const limit = checkRateLimit({
    key: `admin-login:${clientIp(req)}`,
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid request.' }, { status: 400 });
  }
  if (!body.email || !body.password || !checkCredentials(body.email, body.password)) {
    return Response.json(
      { error: 'That email and password do not match the studio desk.' },
      { status: 401 }
    );
  }
  return Response.json(
    { token: issueAdminToken() },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) return adminUnauthorized();
  return Response.json(
    { ok: true },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
