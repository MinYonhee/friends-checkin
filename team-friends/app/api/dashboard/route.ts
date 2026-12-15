import { NextResponse } from 'next/server';
import { getMockDb, isMockMode, supabaseAdmin } from '@/lib/supabaseAdmin';
import { getSessionMember } from '@/lib/auth';

function toBrDate(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(iso));
}

function calcStreak(dates: string[]): number {
  const unique = Array.from(new Set(dates)).sort().reverse();
  if (unique.length === 0) return 0;

  let streak = 1;
  for (let i = 1; i < unique.length; i++) {
    const prev = new Date(`${unique[i - 1]}T12:00:00Z`);
    const curr = new Date(`${unique[i]}T12:00:00Z`);
    const diffDays = Math.round((prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) streak++;
    else break;
  }
  return streak;
}

async function fetchAllValidCheckins() {
  const pageSize = 1000;
  let from = 0;
  const rows = [];

  while (true) {
    const { data, error } = await supabaseAdmin
      .from('checkins')
      .select(
        'id, member_id, checkin_date, period, prints_count, accounts_used, sent_official_form, validation_status, rejection_reason, created_at'
      )
      .neq('validation_status', 'rejected')
      .gte('checkin_date', '2026-12-01')
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) throw new Error(error.message);
    if (!data || data.length === 0) break;

    rows.push(...data);
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return rows;
}

export async function GET() {
  const member = await getSessionMember();
  if (!member) return NextResponse.json({ authenticated: false }, { status: 200 });

  let config;
  let members;
  let checkins;

  if (isMockMode) {
    const db = getMockDb();
    config = db.config;
    members = db.members;
    checkins = db.checkins.filter((c) => c.validation_status !== 'rejected');
  } else {
    const [cfgRes, memRes, allCheckins] = await Promise.all([
      supabaseAdmin.from('team_config').select('*').eq('id', 1).single(),
      supabaseAdmin
        .from('members')
        .select('id, handle_x, nickname, role, has_stationhead, accounts_count'),
      fetchAllValidCheckins(),
    ]);
    config = cfgRes.data;
    members = memRes.data ?? [];
    checkins = allCheckins;
  }

  const todayBr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
  }).format(new Date());

  const yDate = new Date(`${todayBr}T12:00:00Z`);
  yDate.setUTCDate(yDate.getUTCDate() - 1);
  const yesterdayBr = yDate.toISOString().slice(0, 10);

  const myCheckins = checkins.filter((c) => c.member_id === member.id);

  // Conta como ativo hoje quem marcou o dia de hoje OU enviou hoje a noturna de ontem
  const activeTodaySet = new Set<string>();
  const diurnaTodaySet = new Set<string>();
  const noturnaRecentSet = new Set<string>();
  const accountsActiveTodayMap = new Map<string, number>();

  for (const c of checkins) {
    const createdBr = toBrDate(c.created_at);
    const isActiveToday = c.checkin_date === todayBr || createdBr === todayBr;

    if (isActiveToday) {
      activeTodaySet.add(c.member_id);
      const prevAcc = accountsActiveTodayMap.get(c.member_id) ?? 0;
      accountsActiveTodayMap.set(c.member_id, Math.max(prevAcc, c.accounts_used || 1));
    }

    if (c.period === 'diurna' && c.checkin_date === todayBr) {
      diurnaTodaySet.add(c.member_id);
    }

    if (
      c.period === 'noturna' &&
      (c.checkin_date === yesterdayBr || c.checkin_date === todayBr)
    ) {
      noturnaRecentSet.add(c.member_id);
    }
  }

  const accountsActiveToday = Array.from(accountsActiveTodayMap.values()).reduce(
    (sum, n) => sum + n,
    0
  );

  const dynamicPrintsCount = checkins
    .filter((c) => {
      if (c.period !== 'dinamica') return false;
      if (config?.dynamic_started_at) {
        return new Date(c.created_at) >= new Date(config.dynamic_started_at);
      }
      return c.checkin_date === todayBr;
    })
    .reduce((sum, c) => sum + (c.prints_count || 1), 0);

  const ranking = members.map((m) => {
    const mine = checkins.filter((c) => c.member_id === m.id);

    // Agrupa por data para detectar automaticamente quais dias fecharam Diurna + Noturna
    const byDate = new Map<string, { diurna: boolean; noturna: boolean; dinamica: boolean }>();
    for (const c of mine) {
      const slot = byDate.get(c.checkin_date) ?? {
        diurna: false,
        noturna: false,
        dinamica: false,
      };
      if (c.period === 'diurna') slot.diurna = true;
      if (c.period === 'noturna') slot.noturna = true;
      if (c.period === 'dinamica') slot.dinamica = true;
      byDate.set(c.checkin_date, slot);
    }

    let daysComplete = 0;
    const activeDates: string[] = [];
    for (const [dateStr, slot] of byDate.entries()) {
      activeDates.push(dateStr);
      if (slot.diurna && slot.noturna) daysComplete++;
    }

    const sininhos = mine.filter((c) => c.period === 'dinamica').length;

    return {
      id: m.id,
      handle_x: m.handle_x,
      nickname: m.nickname,
      has_stationhead: m.has_stationhead,
      accounts_count: m.accounts_count || 1,
      active_today: activeTodaySet.has(m.id),
      days_complete: daysComplete,
      days_active: activeDates.length,
      streak: calcStreak(activeDates),
      sininhos,
    };
  });

  const meStats = ranking.find((r) => r.id === member.id);

  return NextResponse.json({
    authenticated: true,
    mockMode: isMockMode,
    today: todayBr,
    yesterday: yesterdayBr,
    member,
    meStats,
    config,
    myCheckins,
    teamSummary: {
      registered: members.length,
      capacity: 110,
      activeToday: activeTodaySet.size,
      diurnaToday: diurnaTodaySet.size,
      noturnaRecent: noturnaRecentSet.size,
      totalRegisteredAccounts: members.reduce((sum, m) => sum + (m.accounts_count || 1), 0),
      accountsActiveToday,
      stationheadReady: members.filter((m) => m.has_stationhead).length,
      dynamicPrintsCount,
    },
    ranking,
  });
}