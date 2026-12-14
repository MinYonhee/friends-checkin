import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getMockDb, isMockMode, supabaseAdmin } from '@/lib/supabaseAdmin';
import { getSessionMember } from '@/lib/auth';

export async function POST(req: Request) {
  const member = await getSessionMember();
  if (!member) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  const form = await req.formData();
  const checkinDate = String(form.get('checkin_date') ?? '');
  const period = String(form.get('period') ?? 'diurna') as 'diurna' | 'noturna' | 'dinamica';
  const printsCount = Math.max(1, Math.min(50, Number(form.get('prints_count') ?? 1)));
  const accountsUsed = Math.max(1, Math.min(20, Number(form.get('accounts_used') ?? 1)));
  const sentOfficialForm = form.get('sent_official_form') === 'true';
  const file = form.get('file') as File | null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(checkinDate)) {
    return NextResponse.json({ error: 'Data inválida.' }, { status: 400 });
  }
  if (!['diurna', 'noturna', 'dinamica'].includes(period)) {
    return NextResponse.json({ error: 'Tipo de envio inválido.' }, { status: 400 });
  }

  if (isMockMode) {
    let previewUrl: string | null = null;
    if (file && file.size > 0) {
      const buf = Buffer.from(await file.arrayBuffer());
      previewUrl = `data:${file.type || 'image/webp'};base64,${buf.toString('base64')}`;
    }

    const id = crypto.randomUUID();
    getMockDb().checkins.unshift({
      id,
      member_id: member.id,
      checkin_date: checkinDate,
      period,
      prints_count: printsCount,
      accounts_used: accountsUsed,
      sent_official_form: sentOfficialForm,
      image_path: previewUrl ? `mock/${id}.webp` : null,
      mock_preview_url: previewUrl,
      validation_status: previewUrl ? 'pending' : 'approved',
      rejection_reason: null,
      reviewed_by: null,
      reviewed_at: null,
      created_at: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true, id });
  }

  let imagePath: string | null = null;

  if (file && file.size > 0) {
    if (file.size > 1_500_000) {
      return NextResponse.json(
        { error: 'Imagem muito grande mesmo após compressão.' },
        { status: 400 }
      );
    }
    const ext = file.type === 'image/jpeg' ? 'jpg' : 'webp';
    imagePath = `${member.id}/${checkinDate}-${period}-${Date.now()}.${ext}`;
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadError } = await supabaseAdmin.storage
      .from('prints')
      .upload(imagePath, Buffer.from(arrayBuffer), {
        contentType: file.type || 'image/webp',
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json({ error: 'Erro ao salvar imagem do print.' }, { status: 500 });
    }
  }

  const { data, error } = await supabaseAdmin
    .from('checkins')
    .insert({
      member_id: member.id,
      checkin_date: checkinDate,
      period,
      prints_count: printsCount,
      accounts_used: accountsUsed,
      sent_official_form: sentOfficialForm,
      image_path: imagePath,
      validation_status: imagePath ? 'pending' : 'approved',
    })
    .select('id')
    .single();

  if (error) {
    if (imagePath) await supabaseAdmin.storage.from('prints').remove([imagePath]);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id: data.id });
}