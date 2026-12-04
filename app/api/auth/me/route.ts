import { getSessionUser } from '@/lib/auth';
import { isAdminEmail } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return Response.json(
      { user: null },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }
  return Response.json(
    { user: { ...user, isAdmin: isAdminEmail(user.email) } },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
