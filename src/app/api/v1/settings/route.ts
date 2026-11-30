import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getServerService } from '@/lib/supabase/services.server';
import { isAdmin } from '@/lib/admin';

export async function POST(request: Request) {
  try {
    const service = await getServerService();
    const user = await service.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    if (!(await isAdmin(service.client))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { key, value } = await request.json();
    if (key !== 'sarcastic_mode' || typeof value !== 'boolean') {
      return NextResponse.json({ error: 'Invalid setting' }, { status: 400 });
    }

    const currentFeatures = await service.getSettings('features');
    const result = await service.updateSettings('features', { ...currentFeatures, [key]: value });
    if (result.error) {
      return NextResponse.json({ error: 'Update rejected' }, { status: 403 });
    }
    revalidatePath('/');

    return NextResponse.json({ success: true, value });
  } catch (error) {
    console.error('API Settings Error:', error);
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
  }
}
