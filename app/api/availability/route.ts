import { getAvailability } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { activeOrders: _privateOrderIds, ...availability } =
      await getAvailability();
    return Response.json(availability, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return Response.json(
      { error: 'Could not check the writing desk right now.' },
      { status: 500 }
    );
  }
}
