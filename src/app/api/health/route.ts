import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isAdmin } from '@/lib/admin';

export async function GET() {
  const isVercel = !!(process.env.VERCEL || process.env.VERCEL_ENV);
  
  let supabaseStatus = 'disconnected';
  let postsCount = 0;
  let admin = false;
  try {
    const supabase = await createClient();
    admin = await isAdmin(supabase);
    // A simple query to check connectivity and get post count
    const { count, error } = await supabase.from('posts').select('id', { count: 'exact', head: true }).eq('status', 'published');
    
    // If the error is 'PGRST116' (no results) or no error, it's connected
    if (!error || error.code === 'PGRST116') {
      supabaseStatus = 'connected';
      postsCount = count || 0;
    } else {
      console.error('Supabase health check error:', error);
      supabaseStatus = `error: ${error.message}`;
    }
  } catch (err) {
    console.error('Supabase health check exception:', err);
    supabaseStatus = 'exception';
  }

  const publicBody = {
    status: 'UP',
    postsCount,
    timestamp: new Date().toISOString(),
    version: '1.2.1',
    services: {
      vercel: { connected: isVercel, environment: process.env.VERCEL_ENV || 'local' },
      supabase: { status: supabaseStatus === 'connected' ? 'connected' : supabaseStatus.startsWith('error') ? 'error' : supabaseStatus },
    },
  };

  // Process internals, error texts and dashboard links are for admins only.
  const body = admin
    ? {
        ...publicBody,
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage(),
        services: {
          vercel: {
            ...publicBody.services.vercel,
            logsUrl: isVercel ? `https://vercel.com/${process.env.VERCEL_ORG_ID || 'dashboard'}/${process.env.VERCEL_PROJECT_ID || 'projects'}/logs` : null,
          },
          supabase: { status: supabaseStatus, logsUrl: 'https://supabase.com/dashboard/project/_/logs' },
        },
        monitoring: { vercelDashboard: 'https://vercel.com/dashboard', supabaseDashboard: 'https://supabase.com/dashboard' },
      }
    : publicBody;

  return NextResponse.json(body, { status: 200, headers: { 'Cache-Control': 'private, no-store' } });
}
