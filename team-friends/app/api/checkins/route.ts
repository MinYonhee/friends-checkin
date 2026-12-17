import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getMockDb, isMockMode, supabaseAdmin } from '@/lib/supabaseAdmin';
import { getSessionMember } from '@/lib/auth';

const ALLOWED_IMAGE_TYPES: Record<string, { ext: string; mime: string }> = {
  'image/jpeg': { ext: 'jpg', mime: 'image/jpeg' },
  'image/jpg': { ext: 'jpg', mime: 'image/jpeg' },
  'image/png': { ext: 'png', mime: 'image/png' },
  'image/webp': { ext: 'webp', mime: 'image/webp' },
};

const MAX_FILE_BYTES = 3_500_000; // 3,5 MB (folga segura abaixo do limite de 4,5 MB da Vercel)

export async function POST(req: Request) {
  const member = await getSessionMember();
  if (!member) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json(
      { error: 'Falha ao ler o envio. Tente novamente no Chrome ou Safari.' },
      { status: 400 }
    );
  }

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

  const normalizedType = (file?.type || 'image/jpeg').toLowerCase();
  const imageMeta = ALLOWED_IMAGE_TYPES[normalizedType] ?? {
    ext: 'jpg',
    mime: 'image/jpeg',
  };

  if (isMockMode) {
    let previewUrl: string | null = null;
    if (file && file.size > 0) {
      const buf = Buffer.from(await file.arrayBuffer());
      previewUrl = `data:${imageMeta.mime};base64,${buf.toString('base64')}`;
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
      image_path: previewUrl ? `mock/${id}.${imageMeta.ext}` : null,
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
    if (file.type && !ALLOWED_IMAGE_TYPES[normalizedType]) {
      return NextResponse.json(
        { error: 'Formato inválido. Envie um print em JPG, PNG ou WebP.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        {
          error:
            'O print ficou muito grande mesmo após compressão. Tente tirar um print comum da tela ou abrir no Chrome/Safari.',
        },
        { status: 400 }
      );
    }

    imagePath = `${member.id}/${checkinDate}-${period}-${Date.now()}.${imageMeta.ext}`;
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadError } = await supabaseAdmin.storage
      .from('prints')
      .upload(imagePath, Buffer.from(arrayBuffer), {
        contentType: imageMeta.mime,
        upsert: false,
      });

    if (uploadError) {
      console.error('Supabase Storage upload error:', uploadError);
      return NextResponse.json(
        { error: 'Erro ao salvar imagem do print. Tente novamente.' },
        { status: 500 }
      );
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