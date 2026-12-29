import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_ROLES, ALL_ROLES, requireAuth } from '@/lib/server-auth';

// GET /api/school-profile — get the single school profile
export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, ALL_ROLES);
  if (!auth.ok) return auth.response;
  const { supabaseAdmin } = auth;

  try {
    const { data, error } = await supabaseAdmin
      .from('school_profiles')
      .select('*')
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: data || null });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/school-profile — upsert the school profile
export async function PUT(request: NextRequest) {
  const auth = await requireAuth(request, ADMIN_ROLES);
  if (!auth.ok) return auth.response;
  const { supabaseAdmin } = auth;

  try {
    const body = await request.json();
    const allowedFields = [
      'school_name',
      'npsn',
      'address',
      'phone',
      'email',
      'accreditation',
      'vision',
      'mission',
      'logo_url',
      'report_header',
      'report_footer',
      'headmaster_name',
      'headmaster_nip',
    ] as const;

    const payload: Record<string, unknown> = {};
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        payload[field] = body[field];
      }
    }

    const { data: existing } = await supabaseAdmin
      .from('school_profiles')
      .select('id')
      .limit(1)
      .single();

    if (existing) {
      const { data, error } = await supabaseAdmin
        .from('school_profiles')
        .update(payload)
        .eq('id', existing.id)
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true, data });
    } else {
      const { data, error } = await supabaseAdmin
        .from('school_profiles')
        .insert(payload)
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true, data });
    }
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
