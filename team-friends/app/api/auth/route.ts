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
  const updates = {
    nickname: String(body.nickname ?? member.nickname).trim().slice(0, 40) || member.nickname,
    has_stationhead: Boolean(body.has_stationhead),
    accounts_count: Math.max(1, Math.min(20, Number(body.accounts_count) || 1)),
  };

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