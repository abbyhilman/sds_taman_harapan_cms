import { NextRequest, NextResponse } from 'next/server';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

export type UserRole = 'super_admin' | 'admin' | 'editor' | 'viewer';

export const ALL_ROLES: UserRole[] = ['super_admin', 'admin', 'editor', 'viewer'];
export const WRITE_ROLES: UserRole[] = ['super_admin', 'admin', 'editor'];
export const ADMIN_ROLES: UserRole[] = ['super_admin', 'admin'];

export interface AuthSuccess {
  ok: true;
  user: User;
  role: UserRole;
  supabaseAdmin: SupabaseClient;
}

export interface AuthFailure {
  ok: false;
  response: NextResponse;
}

export function getAdminSupabase(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Server Supabase configuration is missing SUPABASE_SERVICE_ROLE_KEY.');
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function requireAuth(
  request: NextRequest,
  allowedRoles: UserRole[] = ALL_ROLES
): Promise<AuthSuccess | AuthFailure> {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Unauthorized: silakan login terlebih dahulu.' },
        { status: 401 }
      ),
    };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Unauthorized: token tidak ditemukan.' },
        { status: 401 }
      ),
    };
  }

  let supabaseAdmin: SupabaseClient;
  try {
    supabaseAdmin = getAdminSupabase();
  } catch (err) {
    console.error('[server-auth]', err);
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Server configuration error.' },
        { status: 500 }
      ),
    };
  }

  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !userData?.user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Unauthorized: sesi tidak valid atau sudah kedaluwarsa.' },
        { status: 401 }
      ),
    };
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('role, is_active')
    .eq('id', userData.user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Forbidden: profil pengguna tidak ditemukan.' },
        { status: 403 }
      ),
    };
  }

  if (!profile.is_active) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Forbidden: akun Anda telah dinonaktifkan.' },
        { status: 403 }
      ),
    };
  }

  const role = profile.role as UserRole;
  if (!allowedRoles.includes(role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Forbidden: Anda tidak memiliki izin untuk aksi ini.' },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    user: userData.user,
    role,
    supabaseAdmin,
  };
}
