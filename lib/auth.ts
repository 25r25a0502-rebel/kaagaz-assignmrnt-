import crypto from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import { cookies } from 'next/headers';
import { getSupabase, USERS_TABLE } from './supabase';

export interface User {
  id: string;
  name: string;
  phone: string;
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
  /** Supabase Auth user id, kept in sync for visibility under Authentication. */
  authId?: string;
  /** True once the Supabase Auth password matches the customer's password. */
  authPasswordSynced?: boolean;
}

export interface PublicUser {
  id: string;
  name: string;
  phone: string;
  email: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SESSION_COOKIE = 'kaagaz_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const configuredSecret = process.env.AUTH_SECRET?.trim();
if (
  process.env.NODE_ENV === 'production' &&
  (!configuredSecret || configuredSecret.length < 32)
) {
  throw new Error(
    'AUTH_SECRET must be set to a long random value (32+ characters) in production.'
  );
}

const secret =
  configuredSecret ||
  crypto
    .createHash('sha256')
    .update('kaagaz-users-development-fallback')
    .digest('hex');

interface Database {
  users: User[];
}

let writeQueue: Promise<unknown> = Promise.resolve();
let memoryDb: Database | null = null;

function exclusive<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(task, task);
  writeQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

async function readDb(): Promise<Database> {
  if (memoryDb) return memoryDb;

  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase.from(USERS_TABLE).select('data');
    if (!error) {
      const users = (data ?? [])
        .map((row) => row.data as User)
        .filter((user): user is User => Boolean(user?.id));
      const remote: Database = { users };
      memoryDb = remote;
      return remote;
    }
    console.error('[supabase] Could not load users:', error.message);
  }

  try {
    const raw = await fs.readFile(USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Database;
    if (!Array.isArray(parsed.users)) return { users: [] };
    memoryDb = parsed;
    return parsed;
  } catch {
    return { users: [] };
  }
}

async function writeDb(db: Database): Promise<void> {
  memoryDb = db;

  const supabase = getSupabase();
  if (supabase) {
    const rows = db.users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      data: user,
    }));
    const { error } = rows.length
      ? await supabase.from(USERS_TABLE).upsert(rows, { onConflict: 'id' })
      : { error: null };
    if (error) {
      console.error('[supabase] Could not save users:', error.message);
    }
  }

  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(USERS_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // Read-only hosts keep the data in memory for the process lifetime.
  }
}

export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '').slice(-10);
}

export function publicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    email: user.email,
  };
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function makeSalt(): string {
  return crypto.randomBytes(16).toString('hex');
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

async function findAuthUserId(email: string): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const target = email.toLowerCase();
  try {
    for (let page = 1; page <= 10; page += 1) {
      const { data, error } = await supabase.auth.admin.listUsers({
        page,
        perPage: 200,
      });
      if (error) {
        console.error('[supabase auth] Could not list users:', error.message);
        return null;
      }
      const found = data.users.find(
        (user) => user.email?.toLowerCase() === target
      );
      if (found) return found.id;
      if (data.users.length < 200) break;
    }
  } catch (err) {
    console.error('[supabase auth] Could not list users:', err);
  }
  return null;
}

/**
 * Mirrors a customer into Supabase Auth so their email is visible under
 * Authentication → Users. The site keeps its own signed-cookie session, so a
 * Supabase Auth failure never blocks a login.
 */
async function syncAuthUser(user: User, password: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;

  try {
    let authId = user.authId ?? null;
    let created = false;

    if (!authId) {
      const { data, error } = await supabase.auth.admin.createUser({
        email: user.email,
        password,
        email_confirm: true,
        user_metadata: {
          name: user.name,
          phone: user.phone,
          kaagaz_user_id: user.id,
        },
      });

      if (!error && data.user) {
        authId = data.user.id;
        created = true;
      } else if (error && !/already|registered|exists/i.test(error.message)) {
        console.error('[supabase auth] Could not create user:', error.message);
        return;
      } else {
        authId = await findAuthUserId(user.email);
      }
    }

    if (!authId) return;

    if (created) {
      user.authPasswordSynced = true;
    } else if (!user.authPasswordSynced) {
      const { error } = await supabase.auth.admin.updateUserById(authId, {
        password,
      });
      if (error) {
        console.error('[supabase auth] Could not update password:', error.message);
      } else {
        user.authPasswordSynced = true;
      }
    }

    user.authId = authId;
  } catch (err) {
    console.error('[supabase auth] Could not sync user:', err);
  }
}

export async function createUser(input: {
  name: string;
  phone: string;
  email: string;
  password: string;
}):
  Promise<{ ok: true; user: PublicUser } | { ok: false; errors: Record<string, string> }> {
  return exclusive(async () => {
    const db = await readDb();
    const name = input.name.trim();
    const phone = normalizePhone(input.phone);
    const email = input.email.trim().toLowerCase();
    const errors: Record<string, string> = {};

    if (name.length < 2) errors.name = 'Enter your full name.';
    else if (name.length > 100) errors.name = 'Keep your name under 100 characters.';
    if (!/^[6-9]\d{9}$/.test(phone))
      errors.phone = 'Enter a valid 10-digit mobile number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      errors.email = 'Enter a valid email address.';
    else if (email.length > 254)
      errors.email = 'Keep your email under 254 characters.';
    if (input.password.length < 8)
      errors.password = 'Use at least 8 characters for the password.';
    else if (input.password.length > 128)
      errors.password = 'Keep the password under 128 characters.';

    if (db.users.some((u) => u.email === email))
      errors.email = 'An account with this email already exists.';
    if (db.users.some((u) => u.phone === phone))
      errors.phone = 'An account with this mobile number already exists.';

    if (Object.keys(errors).length) return { ok: false, errors };

    const salt = makeSalt();
    const user: User = {
      id: `USR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      name: name.slice(0, 100),
      phone,
      email: email.slice(0, 254),
      salt,
      passwordHash: hashPassword(input.password, salt),
      createdAt: new Date().toISOString(),
    };

    db.users.push(user);
    await syncAuthUser(user, input.password);
    await writeDb(db);
    return { ok: true, user: publicUser(user) };
  });
}

export async function authenticate(
  identifier: string,
  password: string
): Promise<PublicUser | null> {
  const db = await readDb();
  const value = identifier.trim().toLowerCase();
  const digits = normalizePhone(identifier);
  const user = db.users.find(
    (u) =>
      u.email === value ||
      (digits.length === 10 && u.phone === digits)
  );
  if (!user) return null;
  const hash = hashPassword(password, user.salt);
  if (!safeEqual(hash, user.passwordHash)) return null;

  const previousAuthId = user.authId;
  const previousSynced = user.authPasswordSynced;
  await syncAuthUser(user, password);
  if (previousAuthId !== user.authId || previousSynced !== user.authPasswordSynced) {
    await writeDb(db);
  }

  return publicUser(user);
}

export async function getUserById(id: string): Promise<PublicUser | null> {
  const db = await readDb();
  const user = db.users.find((u) => u.id === id);
  return user ? publicUser(user) : null;
}

function sign(payload: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url');
}

export function createSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp: Date.now() + SESSION_TTL_MS })
  ).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  if (!safeEqual(sign(payload), signature)) return null;
  try {
    const data = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { uid?: string; exp?: number };
    if (!data.uid || !data.exp || data.exp < Date.now()) return null;
    return data.uid;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string): Promise<void> {
  const store = await cookies();
  store.set({
    name: SESSION_COOKIE,
    value: createSessionToken(userId),
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set({
    name: SESSION_COOKIE,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<PublicUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  const userId = verifySessionToken(token);
  if (!userId) return null;
  return getUserById(userId);
}
