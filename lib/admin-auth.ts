import crypto from 'crypto';

const email = (
  process.env.ADMIN_EMAIL || 'kaagaz008@gmail.com'
)
  .trim()
  .toLowerCase();
const password = process.env.ADMIN_PASSWORD || '123456';
const configuredAdminSecret = process.env.ADMIN_SECRET?.trim();

if (process.env.NODE_ENV === 'production') {
  if (!configuredAdminSecret || configuredAdminSecret.length < 32) {
    throw new Error(
      'ADMIN_SECRET must be set to a long random value (32+ characters) in production.'
    );
  }
  if (!process.env.ADMIN_PASSWORD || password.length < 10) {
    throw new Error(
      'ADMIN_PASSWORD must be set to a strong value (10+ characters) in production.'
    );
  }
}

const secret =
  configuredAdminSecret ||
  crypto.createHash('sha256').update(`kaagaz:${email}:${password}`).digest('hex');

const TTL_MS = 12 * 60 * 60 * 1000;

function sign(payload: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

/** True only for the configured staff email. */
export function isAdminEmail(inputEmail: string): boolean {
  return (inputEmail || '').trim().toLowerCase() === email;
}

/** Only the configured staff email and password can open the desk. */
export function checkCredentials(inputEmail: string, inputPassword: string): boolean {
  return isAdminEmail(inputEmail) && safeEqual(inputPassword || '', password);
}

export function issueAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ exp: Date.now() + TTL_MS })
  ).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifyAdminToken(token: string | null): boolean {
  if (!token) return false;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return typeof data.exp === 'number' && data.exp > Date.now();
  } catch {
    return false;
  }
}

export function isAdminRequest(req: Request): boolean {
  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  return verifyAdminToken(token);
}

export function adminUnauthorized(): Response {
  return Response.json(
    { error: 'Admin session expired. Please sign in again.' },
    { status: 401 }
  );
}
