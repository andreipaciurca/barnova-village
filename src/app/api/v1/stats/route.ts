import { getAdministrationData } from '@/lib/administration';
import { ok, fail } from '../_response';

export async function GET() {
  try {
    const adminData = await getAdministrationData();
    return ok({
      council_size: adminData.councilMembers.length,
      verified_members:
        adminData.councilMembers.filter((m) => m.isVerified).length +
        (adminData.mayorVerified ? 1 : 0) +
        (adminData.viceMayorVerified ? 1 : 0),
    });
  } catch (error) {
    console.error('GET /api/v1/stats failed:', error);
    return fail(500, 'Failed to fetch stats');
  }
}
