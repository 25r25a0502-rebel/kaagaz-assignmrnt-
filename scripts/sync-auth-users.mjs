import fs from 'node:fs';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

function loadEnv(file) {
  const env = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[match[1]] = value;
  }
  return env;
}

const env = { ...loadEnv('.env.local'), ...process.env };
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error(
    'Supabase is not configured in .env.local (a service role key is required).'
  );
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: rows, error } = await supabase
  .from('kaagaz_users')
  .select('data');
if (error) {
  console.error('Could not read kaagaz_users:', error.message);
  process.exit(1);
}

const users = (rows ?? [])
  .map((row) => row.data)
  .filter((user) => user?.email && user?.id);

const { data: list, error: listError } = await supabase.auth.admin.listUsers({
  page: 1,
  perPage: 1000,
});
if (listError) {
  console.error('Could not read Supabase Auth users:', listError.message);
  process.exit(1);
}

const existing = new Set(
  (list?.users ?? [])
    .map((user) => user.email?.toLowerCase())
    .filter(Boolean)
);

let created = 0;
let skipped = 0;
let failed = 0;

for (const user of users) {
  if (existing.has(user.email.toLowerCase())) {
    skipped += 1;
    continue;
  }

  const { error: createError } = await supabase.auth.admin.createUser({
    email: user.email,
    // Temporary password. It is replaced with the customer's real password on
    // their next sign-in. The site's own login continues to work either way.
    password: crypto.randomBytes(24).toString('base64url'),
    email_confirm: true,
    user_metadata: {
      name: user.name,
      phone: user.phone,
      kaagaz_user_id: user.id,
    },
  });

  if (createError) {
    failed += 1;
    console.error(`  failed  ${user.email}: ${createError.message}`);
  } else {
    created += 1;
    console.log(`  added   ${user.email}`);
  }
}

console.log(
  `\nAuth users: ${created} added, ${skipped} already present, ${failed} failed.`
);
