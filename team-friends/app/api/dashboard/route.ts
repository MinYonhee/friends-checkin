import { NextResponse } from 'next/server';
import { getMockDb, isMockMode, supabaseAdmin } from '@/lib/supabaseAdmin';
import { getSessionMember } from '@/lib/auth';

const CAMPAIGN_START = '2026-12-14';

type CheckinDbRow = {
  id: string;
  member_id: string;
  checkin_date: string;
  period: 'diurna' | 'noturna' | 'dinamica';
  prints_count: number;
  accounts_used: number;
  sent_official_form: boolean;
  validation_status: 'pending' | 'approved' | 'rejected';
  rejection_reason: string | null;
  created_at: string;
};

type MemberCardRow = {
  id: string;
  card_code: string;
  rarity: 'B' | 'A' | 'S' | 'R';
  opened_at: string;
};

type StreamRow = {
  member_id: string;
  stream_date: string;
  streams_count: number;
};

type MemberDbRow = {
  id: string;
  handle_x: string;
  nickname: string;
  role: 'member' | 'admin';
  has_stationhead: boolean;
  accounts_count: number;
  personal_stream_goal?: number | null;
  is_pc_helper?: boolean;
  pc_helper_hours?: string | null;
  is_active?: boolean;
};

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

async function fetchAllValidCheckins(): Promise<CheckinDbRow[]> {
  const pageSize = 1000;
  let from = 0;
  const rows: CheckinDbRow[] = [];

  while (true) {
    const { data, error } = await supabaseAdmin
      .from('checkins')
      .select(
        'id, member_id, checkin_date, period, prints_count, accounts_used, sent_official_form, validation_status, rejection_reason, created_at'
      )
      .neq('validation_status', 'rejected')
      .gte('checkin_date', CAMPAIGN_START)
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) throw new Error(error.message);
    if (!data || data.length === 0) break;

    rows.push(...(data as CheckinDbRow[]));
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return rows;
}

export async function GET() {
  const sessionMember = await getSessionMember();
  if (!sessionMember) return NextResponse.json({ authenticated: false }, { status: 200 });

  const todayBr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
  }).format(new Date());

  const yDate = new Date(`${todayBr}T12:00:00Z`);
  yDate.setUTCDate(yDate.getUTCDate() - 1);
  const yesterdayBr = yDate.toISOString().slice(0, 10);

  let config;
  let allMembers: MemberDbRow[] = [];
  let rawCheckins: CheckinDbRow[] = [];
  let myCards: MemberCardRow[] = [];
  let allStreams: StreamRow[] = [];

  if (isMockMode) {
    const db = getMockDb() as ReturnType<typeof getMockDb> & {
      memberCards?: Array<MemberCardRow & { member_id: string }>;
      dailyStreams?: StreamRow[];
    };
    config = db.config;
    allMembers = db.members as MemberDbRow[];
    rawCheckins = db.checkins.filter(
      (c) => c.validation_status !== 'rejected'
    ) as CheckinDbRow[];
    myCards = (db.memberCards ?? [])
      .filter((c) => c.member_id === sessionMember.id)
      .map(({ id, card_code, rarity, opened_at }) => ({ id, card_code, rarity, opened_at }));
    allStreams = db.dailyStreams ?? [];
  } else {
    const [cfgRes, memRes, allCheckins, cardsRes, streamsRes] = await Promise.all([
      supabaseAdmin.from('team_config').select('*').eq('id', 1).single(),
      supabaseAdmin
        .from('members')
        .select(
          'id, handle_x, nickname, role, has_stationhead, accounts_count, personal_stream_goal, is_pc_helper, pc_helper_hours, is_active'
        ),
      fetchAllValidCheckins(),
      supabaseAdmin
        .from('member_cards')
        .select('id, card_code, rarity, opened_at')
        .eq('member_id', sessionMember.id)
        .order('opened_at', { ascending: false }),
      supabaseAdmin
        .from('daily_streams')
        .select('member_id, stream_date, streams_count')
        .gte('stream_date', CAMPAIGN_START),
    ]);

    config = cfgRes.data;
    allMembers = (memRes.data ?? []) as MemberDbRow[];
    rawCheckins = allCheckins;
    myCards = (cardsRes.data ?? []) as MemberCardRow[];
    allStreams = (streamsRes.data ?? []) as StreamRow[];
  }

  const members = allMembers.filter((m) => m.is_active !== false);
  const fullMember = allMembers.find((m) => m.id === sessionMember.id) ?? sessionMember;

  const checkins = rawCheckins.filter(
    (c) => c.checkin_date >= CAMPAIGN_START && c.checkin_date <= todayBr
  );

  const myCheckins = checkins.filter((c) => c.member_id === sessionMember.id);
  const packsAvailable = Math.max(0, myCheckins.length - myCards.length);

  // Streams de hoje e totais da campanha
  const todayStreamsList = allStreams.filter((s) => s.stream_date === todayBr);
  const teamStreamsToday = todayStreamsList.reduce((sum, s) => sum + (s.streams_count || 0), 0);
  const membersStreamedToday = todayStreamsList.filter((s) => (s.streams_count || 0) > 0).length;
  const myStreamsToday =
    todayStreamsList.find((s) => s.member_id === sessionMember.id)?.streams_count ?? 0;
  const myStreamsTotal = allStreams
    .filter((s) => s.member_id === sessionMember.id)
    .reduce((sum, s) => sum + (s.streams_count || 0), 0);

  // Voluntárias do Mural de PC / Notebook
  const pcHelpers = members
    .filter((m) => m.is_pc_helper)
    .map((m) => ({
      id: m.id,
      nickname: m.nickname,
      handle_x: m.handle_x,
      pc_helper_hours: m.pc_helper_hours || 'Combinar no grupo',
    }));

  const activeTodaySet = new Set<string>();
  const diurnaTodaySet = new Set<string>();
  const noturnaRecentSet = new Set<string>();
  const noturnaTodaySet = new Set<string>();
  const dinamicaTodaySet = new Set<string>();
  const sentFormTodaySet = new Set<string>();
  const accountsActiveTodayMap = new Map<string, number>();

  for (const c of checkins) {
    const createdBr = toBrDate(c.created_at);
    const isActiveToday = c.checkin_date === todayBr || createdBr === todayBr;

    if (isActiveToday) {
      activeTodaySet.add(c.member_id);
      const prevAcc = accountsActiveTodayMap.get(c.member_id) ?? 0;
      accountsActiveTodayMap.set(c.member_id, Math.max(prevAcc, c.accounts_used || 1));

      if (c.period === 'noturna') noturnaTodaySet.add(c.member_id);
      if (c.period === 'dinamica') dinamicaTodaySet.add(c.member_id);
      if (c.sent_official_form) sentFormTodaySet.add(c.member_id);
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
      diurna_today: diurnaTodaySet.has(m.id),
      noturna_today: noturnaTodaySet.has(m.id),
      dinamica_today: dinamicaTodaySet.has(m.id),
      sent_form_today: sentFormTodaySet.has(m.id),
      days_complete: daysComplete,
      days_active: activeDates.length,
      streak: calcStreak(activeDates),
      sininhos,
    };
  });

  const meStats = ranking.find((r) => r.id === sessionMember.id);

  return NextResponse.json({
    authenticated: true,
    mockMode: isMockMode,
    today: todayBr,
    yesterday: yesterdayBr,
    member: fullMember,
    meStats,
    config,
    myCheckins,
    myCards,
    packsAvailable,
    streamsSummary: {
      teamStreamsToday,
      dailyGoal: config?.daily_stream_goal || 5000,
      membersStreamedToday,
      myStreamsToday,
      myStreamsTotal,
    },
    pcHelpers,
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
      formsToday: sentFormTodaySet.size,
    },
    ranking,
  });
}