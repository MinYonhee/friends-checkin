import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getMockDb, isMockMode, supabaseAdmin } from '@/lib/supabaseAdmin';
import {
  clearSessionCookie,
  getSessionMember,
  hashPin,
  isAdminHandle,
  normalizeHandle,
  setSessionCookie,
  verifyPin,
} from '@/lib/auth';

const VALID_DAILY_STATUS = new Set(['ok', 'busy', 'help', 'away']);

function getTodayBr(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
  }).format(new Date());
}

function normalizeTelegram(raw: unknown): string | null {
  const clean = String(raw ?? '')
    .trim()
    .replace(/^@+/, '')
    .replace(/\s+/g, '')
    .slice(0, 40);
  return clean ? `@${clean}` : null;
}

function normalizeWhatsapp(raw: unknown): string | null {
  const digits = String(raw ?? '').replace(/\D/g, '').slice(0, 15);
  return digits.length >= 8 ? digits : null;
}

export async function POST(req: Request) {
  const body = await req.json();
  const handle = normalizeHandle(body.handle_x ?? '');
  const pin = String(body.pin ?? '').trim();
  const nickname = String(body.nickname ?? '').trim();
  const accountsCount = Math.max(1, Math.min(20, Number(body.accounts_count) || 1));

  if (!handle || handle.length < 3) {
    return NextResponse.json({ error: 'Informe um @ do X válido.' }, { status: 400 });
  }
  if (!/^\d{4}$/.test(pin)) {
    return NextResponse.json({ error: 'O PIN precisa ter exatamente 4 números.' }, { status: 400 });
  }

  const resolvedRole: 'admin' | 'member' = isAdminHandle(handle) ? 'admin' : 'member';

  if (isMockMode) {
    const db = getMockDb();
    let user = db.members.find((m) => m.handle_x === handle);
    if (user) {
      if ((user as { is_active?: boolean }).is_active === false) {
        return NextResponse.json(
          { error: 'Este perfil foi desativado pela coordenação.' },
          { status: 403 }
        );
      }
      if (user.pin_hash && !verifyPin(pin, user.pin_hash)) {
        return NextResponse.json({ error: 'PIN incorreto para esse @.' }, { status: 401 });
      }
      user.role = resolvedRole;
      await setSessionCookie(user.id);
      return NextResponse.json({ ok: true, mode: 'login' });
    }

    user = {
      id: crypto.randomUUID(),
      handle_x: handle,
      nickname: nickname || handle.replace('@', ''),
      pin_hash: hashPin(pin),
      role: resolvedRole,
      has_stationhead: false,
      accounts_count: accountsCount,
      created_at: new Date().toISOString(),
    };
    db.members.unshift(user);
    await setSessionCookie(user.id);
    return NextResponse.json({ ok: true, mode: 'register' });
  }

  const { data: existing } = await supabaseAdmin
    .from('members')
    .select('*')
    .eq('handle_x', handle)
    .maybeSingle();

  if (existing) {
    if (existing.is_active === false) {
      return NextResponse.json(
        { error: 'Este perfil foi desativado pela coordenação.' },
        { status: 403 }
      );
    }
    if (!verifyPin(pin, existing.pin_hash)) {
      return NextResponse.json({ error: 'PIN incorreto para esse @.' }, { status: 401 });
    }
    if (existing.role !== resolvedRole) {
      await supabaseAdmin.from('members').update({ role: resolvedRole }).eq('id', existing.id);
    }
    await setSessionCookie(existing.id);
    return NextResponse.json({ ok: true, mode: 'login' });
  }

  const { data: created, error } = await supabaseAdmin
    .from('members')
    .insert({
      handle_x: handle,
      nickname: nickname || handle.replace('@', ''),
      pin_hash: hashPin(pin),
      role: resolvedRole,
      has_stationhead: Boolean(body.has_stationhead),
      accounts_count: accountsCount,
    })
    .select('id')
    .single();

  if (error || !created) {
    return NextResponse.json({ error: 'Não foi possível criar seu perfil.' }, { status: 500 });
  }

  await setSessionCookie(created.id);
  return NextResponse.json({ ok: true, mode: 'register' });
}

export async function PATCH(req: Request) {
  const member = await getSessionMember();
  if (!member) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  const body = await req.json();
  const updates: Record<string, unknown> = {};

  if ('nickname' in body) {
    updates.nickname = String(body.nickname ?? member.nickname).trim().slice(0, 40) || member.nickname;
  }
  if ('has_stationhead' in body) {
    updates.has_stationhead = Boolean(body.has_stationhead);
  }
  if ('accounts_count' in body) {
    updates.accounts_count = Math.max(1, Math.min(20, Number(body.accounts_count) || 1));
  }

  // Mural de PC e Meta pessoal de streams
  if ('is_pc_helper' in body) {
    updates.is_pc_helper = Boolean(body.is_pc_helper);
  }
  if ('pc_helper_hours' in body) {
    updates.pc_helper_hours = String(body.pc_helper_hours ?? '').trim().slice(0, 80) || null;
  }
  if ('personal_stream_goal' in body) {
    const rawGoal = body.personal_stream_goal;
    if (rawGoal === null || rawGoal === '' || Number(rawGoal) === 0) {
      updates.personal_stream_goal = null;
    } else {
      const parsed = Number(rawGoal);
      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 50000) {
        updates.personal_stream_goal = Math.round(parsed);
      }
    }
  }

  // Família, contatos (WhatsApp, Telegram, Spotify), rotina e status rápido do dia
  if ('family_slug' in body) {
    updates.family_slug = String(body.family_slug ?? '').trim().slice(0, 60) || null;
  }
  if ('whatsapp_number' in body) {
    updates.whatsapp_number = normalizeWhatsapp(body.whatsapp_number);
  }
  if ('telegram_handle' in body) {
    updates.telegram_handle = normalizeTelegram(body.telegram_handle);
  }
  if ('spotify_name' in body) {
    updates.spotify_name = String(body.spotify_name ?? '').trim().slice(0, 60) || null;
  }
  if ('routine_note' in body) {
    updates.routine_note = String(body.routine_note ?? '').trim().slice(0, 140) || null;
  }
  if ('daily_status' in body) {
    const st = String(body.daily_status ?? 'ok');
    if (VALID_DAILY_STATUS.has(st)) {
      updates.daily_status = st;
      updates.daily_status_date = getTodayBr();
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ ok: true });
  }

  if (isMockMode) {
    const found = getMockDb().members.find((m) => m.id === member.id);
    if (found) Object.assign(found, updates);
    return NextResponse.json({ ok: true });
  }

  const { error } = await supabaseAdmin.from('members').update(updates).eq('id', member.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}