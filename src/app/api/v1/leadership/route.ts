import { getAdministrationData } from '@/lib/administration';
import { ok, fail } from '../_response';

export async function GET() {
  try {
    return ok(await getAdministrationData());
  } catch (error) {
    console.error('GET /api/v1/leadership failed:', error);
    return fail(500, 'Failed to fetch leadership data');
  }
}
