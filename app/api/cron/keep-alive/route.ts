import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const GALLERY_KEEP_ALIVE_URL =
  'https://gallery-api-umber.vercel.app/api/gallery/sds-taman-harapan?limit=1';

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const results: {
    cms_db: { ok: boolean; status: number | null };
    gallery_db: { ok: boolean; status: number | null };
  } = {
    cms_db: { ok: false, status: null },
    gallery_db: { ok: false, status: null },
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    if (supabaseUrl && supabaseAnonKey) {
      const cmsRes = await fetch(
        `${supabaseUrl}/rest/v1/contact_info?select=id&limit=1`,
        {
          headers: {
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${supabaseAnonKey}`,
          },
          cache: 'no-store',
          signal: controller.signal,
        }
      );
      results.cms_db = { ok: cmsRes.ok, status: cmsRes.status };
    }
  } catch {
    results.cms_db = { ok: false, status: null };
  }

  try {
    const galleryRes = await fetch(GALLERY_KEEP_ALIVE_URL, {
      cache: 'no-store',
      signal: controller.signal,
    });
    results.gallery_db = { ok: galleryRes.ok, status: galleryRes.status };
  } catch {
    results.gallery_db = { ok: false, status: null };
  } finally {
    clearTimeout(timeout);
  }

  const allOk = results.cms_db.ok && results.gallery_db.ok;
  return NextResponse.json(
    { ok: allOk, timestamp: new Date().toISOString(), results },
    { status: allOk ? 200 : 502 }
  );
}
