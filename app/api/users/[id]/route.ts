import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_ROLES, requireAuth } from '@/lib/server-auth';

// PATCH /api/users/[id] — update user profile and optionally password
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request, ADMIN_ROLES);
  if (!auth.ok) return auth.response;
  const { supabaseAdmin, role: callerRole } = auth;

  try {
    const { id } = await params;

    const { data: targetProfile } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', id)
      .maybeSingle();

    if (!targetProfile) {
      return NextResponse.json({ error: 'Pengguna tidak ditemukan.' }, { status: 404 });
    }

    if (targetProfile.role === 'super_admin' && callerRole !== 'super_admin') {
      return NextResponse.json(
        { error: 'Hanya super_admin yang dapat mengubah akun super_admin.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { full_name, role, is_active, password } = body;

    const profileUpdates: Record<string, unknown> = {};
    if (full_name !== undefined) profileUpdates.full_name = full_name;
    if (role !== undefined) {
      const validRoles = ['super_admin', 'admin', 'editor', 'viewer'];
      if (!validRoles.includes(role)) {
        return NextResponse.json({ error: 'Role tidak valid.' }, { status: 400 });
      }
      if (role === 'super_admin' && callerRole !== 'super_admin') {
        return NextResponse.json(
          { error: 'Hanya super_admin yang dapat menetapkan role super_admin.' },
          { status: 403 }
        );
      }
      profileUpdates.role = role;
    }
    if (is_active !== undefined) profileUpdates.is_active = is_active;

    if (password) {
      if (password.length < 6) {
        return NextResponse.json(
          { error: 'Password minimal 6 karakter.' },
          { status: 400 }
        );
      }
      const { error: pwError } = await supabaseAdmin.auth.admin.updateUserById(id, {
        password,
      });
      if (pwError) {
        return NextResponse.json({ error: pwError.message }, { status: 500 });
      }
    }

    if (Object.keys(profileUpdates).length > 0) {
      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .update(profileUpdates)
        .eq('id', id);

      if (profileError) {
        return NextResponse.json({ error: profileError.message }, { status: 500 });
      }
    }

    const { data: profile, error: fetchError } = await supabaseAdmin
      .from('profiles')
      .select('id, email, full_name, role, is_active, created_at, updated_at')
      .eq('id', id)
      .single();

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: profile });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/users/[id] — delete user (cascades to profiles via FK)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request, ['super_admin']);
  if (!auth.ok) return auth.response;
  const { supabaseAdmin, user: caller } = auth;

  try {
    const { id } = await params;

    if (id === caller.id) {
      return NextResponse.json(
        { error: 'Tidak dapat menghapus akun Anda sendiri.' },
        { status: 400 }
      );
    }

    const { error: adminError } = await supabaseAdmin.auth.admin.deleteUser(id);
    if (adminError) {
      return NextResponse.json({ error: adminError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
