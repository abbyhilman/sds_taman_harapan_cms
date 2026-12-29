import { NextRequest, NextResponse } from 'next/server';
import { WRITE_ROLES, requireAuth } from '@/lib/server-auth';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request, WRITE_ROLES);
  if (!auth.ok) return auth.response;
  const supabase = auth.supabaseAdmin;

  try {
    const { id } = await params;

    const { data: target } = await supabase
      .from('raport_templates')
      .select('id, status')
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle();

    if (!target) {
      return NextResponse.json({ error: 'Template tidak ditemukan' }, { status: 404 });
    }

    await supabase
      .from('raport_templates')
      .update({ status: 'configured' })
      .eq('status', 'active')
      .is('deleted_at', null);

    const { data: activated, error } = await supabase
      .from('raport_templates')
      .update({ status: 'active' })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: 'Gagal mengaktifkan template', details: error.message }, { status: 500 });
    }

    return NextResponse.json({ data: activated });
  } catch (error) {
    console.error('POST raport-templates/[id]/activate error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
