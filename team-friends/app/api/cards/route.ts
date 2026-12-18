import { NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { isMockMode, supabaseAdmin } from '@/lib/supabaseAdmin';
import { rollWeightedPhotocard } from '@/lib/photocardsCatalog';

type OwnedMap = Record<string, number>;

async function loadMemberCollection(memberId: string) {
  const [{ data: cardsRows, error: cardsErr }, { count: packsOpened, error: opensErr }] =
    await Promise.all([
      supabaseAdmin
        .from('member_cards')
        .select('card_id, quantity')
        .eq('member_id', memberId),
      supabaseAdmin
        .from('member_pack_opens')
        .select('id', { count: 'exact', head: true })
        .eq('member_id', memberId),
    ]);

  if (cardsErr) throw cardsErr;
  if (opensErr) throw opensErr;

  const owned: OwnedMap = {};
  for (const row of cardsRows ?? []) {
    owned[row.card_id] = row.quantity;
  }

  return {
    owned,
    packsOpened: packsOpened ?? 0,
  };
}

async function computeTotalPacksEarned(memberId: string) {
  const { data: checkins, error } = await supabaseAdmin
    .from('checkins')
    .select('checkin_date, period')
    .eq('member_id', memberId);

  if (error) throw error;

  const list = checkins ?? [];
  const byDate = new Map<string, Set<string>>();
  let sininhos = 0;

  for (const c of list) {
    if (c.period === 'dinamica') {
      sininhos += 1;
      continue;
    }
    const set = byDate.get(c.checkin_date) ?? new Set<string>();
    set.add(c.period);
    byDate.set(c.checkin_date, set);
  }

  let daysComplete = 0;
  for (const periods of byDate.values()) {
    if (periods.has('diurna') && periods.has('noturna')) {
      daysComplete += 1;
    }
  }

  return 1 + list.length + daysComplete + sininhos;
}

export async function GET() {
  if (isMockMode) {
    return NextResponse.json({ error: 'Mock mode ativo' }, { status: 501 });
  }

  const member = await getSessionMember();
  if (!member) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }

  try {
    const data = await loadMemberCollection(member.id);
    return NextResponse.json(data);
  } catch (err) {
    console.error('[GET /api/cards]', err);
    return NextResponse.json({ error: 'Erro ao carregar coleção' }, { status: 500 });
  }
}

export async function POST() {
  if (isMockMode) {
    return NextResponse.json({ error: 'Mock mode ativo' }, { status: 501 });
  }

  const member = await getSessionMember();
  if (!member) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }

  try {
    const [{ owned, packsOpened }, totalEarned] = await Promise.all([
      loadMemberCollection(member.id),
      computeTotalPacksEarned(member.id),
    ]);

    if (packsOpened >= totalEarned) {
      return NextResponse.json(
        { error: 'Você não tem pacotes disponíveis no momento.' },
        { status: 400 }
      );
    }

    const ownedIds = Object.keys(owned).filter((id) => owned[id] > 0);
    const pulled = rollWeightedPhotocard(ownedIds);
    const prevQty = owned[pulled.id] ?? 0;
    const isNew = prevQty === 0;
    const nextQty = prevQty + 1;

    const { error: upsertErr } = await supabaseAdmin.from('member_cards').upsert(
      {
        member_id: member.id,
        card_id: pulled.id,
        quantity: nextQty,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'member_id,card_id' }
    );
    if (upsertErr) throw upsertErr;

    const { error: logErr } = await supabaseAdmin.from('member_pack_opens').insert({
      member_id: member.id,
      card_id: pulled.id,
      rarity: pulled.rarity,
    });
    if (logErr) throw logErr;

    const nextOwned: OwnedMap = { ...owned, [pulled.id]: nextQty };

    return NextResponse.json({
      cardId: pulled.id,
      isNew,
      owned: nextOwned,
      packsOpened: packsOpened + 1,
    });
  } catch (err) {
    console.error('[POST /api/cards]', err);
    return NextResponse.json({ error: 'Erro ao abrir pacote' }, { status: 500 });
  }
}