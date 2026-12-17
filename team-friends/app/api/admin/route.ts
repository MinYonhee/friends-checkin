import { NextResponse } from 'next/server';
import { getMockDb, isMockMode, supabaseAdmin } from '@/lib/supabaseAdmin';
import { getSessionMember, isAdminHandle } from '@/lib/auth';

const CAMPAIGN_START = '2026-12-14';

type AdminCheckinRow = {
  member_id: string;
  checkin_date: string;
  period: string;
  prints_count: number;
  validation_status: string;
  created_at: string;
};

type FamilyRow = {
  slug: string;
  name: string;
  image_url: string | null;
  group_link: string | null;
  captain_handle: string | null;
  sort_order: number;
};

const DEFAULT_FAMILIES: FamilyRow[] = [
  { slug: 'christmas-tree', name: 'Christmas Tree', image_url: null, group_link: null, captain_handle: null, sort_order: 1 },
  { slug: 'love-me-again', name: 'Love Me Again', image_url: null, group_link: null, captain_handle: null, sort_order: 2 },
  { slug: 'blue', name: 'Blue', image_url: null, group_link: null, captain_handle: null, sort_order: 3 },
  { slug: 'sweet-night', name: 'Sweet Night', image_url: null, group_link: null, captain_handle: null, sort_order: 4 },
  { slug: 'snow-flower', name: 'Snow Flower', image_url: null, group_link: null, captain_handle: null, sort_order: 5 },
  { slug: 'rainy-days', name: 'Rainy Days', image_url: null, group_link: null, captain_handle: null, sort_order: 6 },
  { slug: 'its-definitely-you', name: "It's Definitely You", image_url: null, group_link: null, captain_handle: null, sort_order: 7 },
  { slug: 'for-us', name: 'For Us', image_url: null, group_link: null, captain_handle: null, sort_order: 8 },
  { slug: 'winter-ahead', name: 'Winter Ahead', image_url: null, group_link: null, captain_handle: null, sort_order: 9 },
];

function toBrDate(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(iso));
}

function normalizeOptionalHandle(raw: unknown): string | null {
  const clean = String(raw ?? '')
    .trim()
    .replace(/^@+/, '')
    .replace(/\s+/g, '')
    .slice(0, 40);
  return clean ? `@${clean}` : null;
}

async function requireOwnerAdmin() {
  const member = await getSessionMember();
  if (!member || member.role !== 'admin' || !isAdminHandle(member.handle_x)) return null;
  return member;
}

async function fetchAllAdminCheckins(): Promise<AdminCheckinRow[]> {
  const pageSize = 1000;
  let from = 0;
  const rows: AdminCheckinRow[] = [];

  while (true) {
    const { data, error } = await supabaseAdmin
      .from('checkins')
      .select('member_id, checkin_date, period, prints_count, validation_status, created_at')
      .neq('validation_status', 'rejected')
      .gte('checkin_date', CAMPAIGN_START)
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) throw new Error(error.message);
    if (!data || data.length === 0) break;

    rows.push(...(data as AdminCheckinRow[]));
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return rows;
}

export async function GET(req: Request) {
  const admin = await requireOwnerAdmin();
  if (!admin) return NextResponse.json({ error: 'Acesso restrito.' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get('page') ?? 1));
  const pageSize = 10;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const todayBr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
  }).format(new Date());
  const todayMs = new Date(`${todayBr}T12:00:00Z`).getTime();

  if (isMockMode) {
    const db = getMockDb() as ReturnType<typeof getMockDb> & {
      families?: FamilyRow[];
    };
    if (!db.families) db.families = DEFAULT_FAMILIES.map((f) => ({ ...f }));

    const pendingAll = db.checkins.filter((c) => c.validation_status === 'pending');
    const queue = pendingAll.slice(from, from + pageSize).map((row) => {
      const m = db.members.find((u) => u.id === row.member_id);
      return {
        ...row,
        signedUrl: row.mock_preview_url,
        members: m ? { handle_x: m.handle_x, nickname: m.nickname } : null,
      };
    });

    const validCheckins = db.checkins.filter(
      (c) =>
        c.validation_status !== 'rejected' &&
        c.checkin_date >= CAMPAIGN_START &&
        c.checkin_date <= todayBr
    );
    const lastActivityByMember = new Map<string, string>();
    for (const c of validCheckins) {
      const createdBr = toBrDate(c.created_at);
      const effectiveDate = createdBr > c.checkin_date ? createdBr : c.checkin_date;
      const prev = lastActivityByMember.get(c.member_id);
      if (!prev || effectiveDate > prev) lastActivityByMember.set(c.member_id, effectiveDate);
    }

    const radar = db.members.map((m) => {
      const lastDate = lastActivityByMember.get(m.id) ?? null;
      const daysIdle = lastDate
        ? Math.round((todayMs - new Date(`${lastDate}T12:00:00Z`).getTime()) / (1000 * 60 * 60 * 24))
        : 99;
      const status = daysIdle <= 0 ? 'ativo' : daysIdle <= 2 ? 'morno' : 'zerado';
      const activeFlag = (m as { is_active?: boolean }).is_active !== false;
      return { ...m, is_active: activeFlag, lastDate, daysIdle, status };
    });

    const dynamicPrints = validCheckins
      .filter((c) => {
        if (c.period !== 'dinamica') return false;
        if (db.config.dynamic_started_at) {
          return new Date(c.created_at) >= new Date(db.config.dynamic_started_at);
        }
        return c.checkin_date === todayBr;
      })
      .reduce((sum, c) => sum + (c.prints_count || 1), 0);

    return NextResponse.json({
      config: db.config,
      families: db.families,
      queue,
      pendingTotal: pendingAll.length,
      page,
      pageSize,
      radar,
      dynamicPrints,
    });
  }

  const [
    { data: config },
    { data: pendingRows, count: pendingTotal },
    { data: members },
    allCheckins,
    { data: familiesData },
  ] = await Promise.all([
    supabaseAdmin.from('team_config').select('*').eq('id', 1).single(),
    supabaseAdmin
      .from('checkins')
      .select(
        'id, checkin_date, period, prints_count, accounts_used, sent_official_form, image_path, created_at, members!checkins_member_id_fkey(handle_x, nickname)',
        { count: 'exact' }
      )
      .eq('validation_status', 'pending')
      .order('created_at', { ascending: true })
      .range(from, to),
    supabaseAdmin
      .from('members')
      .select(
        'id, handle_x, nickname, accounts_count, has_stationhead, created_at, is_active, family_slug, telegram_handle, whatsapp_number'
      ),
    fetchAllAdminCheckins(),
    supabaseAdmin
      .from('families')
      .select('slug, name, image_url, group_link, captain_handle, sort_order')
      .order('sort_order', { ascending: true }),
  ]);

  const queue = await Promise.all(
    (pendingRows ?? []).map(async (row) => {
      let signedUrl: string | null = null;
      if (row.image_path) {
        const { data } = await supabaseAdmin.storage
          .from('prints')
          .createSignedUrl(row.image_path, 60 * 10);
        signedUrl = data?.signedUrl ?? null;
      }
      const memberObj = Array.isArray(row.members) ? row.members[0] ?? null : row.members ?? null;
      return { ...row, members: memberObj, signedUrl };
    })
  );

  const validCheckins = allCheckins.filter((c) => c.checkin_date <= todayBr);

  const lastActivityByMember = new Map<string, string>();
  for (const c of validCheckins) {
    const createdBr = toBrDate(c.created_at);
    const effectiveDate = createdBr > c.checkin_date ? createdBr : c.checkin_date;
    const prev = lastActivityByMember.get(c.member_id);
    if (!prev || effectiveDate > prev) lastActivityByMember.set(c.member_id, effectiveDate);
  }

  const radar = (members ?? []).map((m) => {
    const lastDate = lastActivityByMember.get(m.id) ?? null;
    const daysIdle = lastDate
      ? Math.round((todayMs - new Date(`${lastDate}T12:00:00Z`).getTime()) / (1000 * 60 * 60 * 24))
      : 99;
    const status = daysIdle <= 0 ? 'ativo' : daysIdle <= 2 ? 'morno' : 'zerado';
    return { ...m, is_active: m.is_active !== false, lastDate, daysIdle, status };
  });

  const dynamicPrints = validCheckins
    .filter((c) => {
      if (c.period !== 'dinamica') return false;
      if (config?.dynamic_started_at) {
        return new Date(c.created_at) >= new Date(config.dynamic_started_at);
      }
      return c.checkin_date === todayBr;
    })
    .reduce((sum, c) => sum + (c.prints_count || 1), 0);

  const families =
    familiesData && familiesData.length > 0 ? (familiesData as FamilyRow[]) : DEFAULT_FAMILIES;

  return NextResponse.json({
    config,
    families,
    queue,
    pendingTotal: pendingTotal ?? 0,
    page,
    pageSize,
    radar,
    dynamicPrints,
  });
}

export async function POST(req: Request) {
  const admin = await requireOwnerAdmin();
  if (!admin) return NextResponse.json({ error: 'Acesso restrito.' }, { status: 403 });

  const body = await req.json();

  // Ação 1: Desativar ou reativar membro sem apagar histórico
  if (body.action === 'toggle_member_active') {
    const memberId = String(body.memberId ?? '');
    const isActive = Boolean(body.isActive);

    if (!memberId) {
      return NextResponse.json({ error: 'Membro inválido.' }, { status: 400 });
    }
    if (memberId === admin.id && !isActive) {
      return NextResponse.json(
        { error: 'Você não pode desativar o próprio perfil de admin.' },
        { status: 400 }
      );
    }

    if (isMockMode) {
      const target = getMockDb().members.find((m) => m.id === memberId) as
        | (ReturnType<typeof getMockDb>['members'][number] & { is_active?: boolean })
        | undefined;
      if (!target) return NextResponse.json({ error: 'Membro não encontrado.' }, { status: 404 });
      target.is_active = isActive;
      return NextResponse.json({ ok: true });
    }

    const { error } = await supabaseAdmin
      .from('members')
      .update({ is_active: isActive })
      .eq('id', memberId);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  // Ação 2: Atualizar capitã e link do grupo de uma das 9 Famílias
  if (body.action === 'update_family') {
    const slug = String(body.slug ?? '').trim();
    const captainHandle = normalizeOptionalHandle(body.captain_handle);
    const groupLink = String(body.group_link ?? '').trim().slice(0, 300) || null;

    if (!slug) {
      return NextResponse.json({ error: 'Família inválida.' }, { status: 400 });
    }

    if (isMockMode) {
      const db = getMockDb() as ReturnType<typeof getMockDb> & { families?: FamilyRow[] };
      if (!db.families) db.families = DEFAULT_FAMILIES.map((f) => ({ ...f }));
      const fam = db.families.find((f) => f.slug === slug);
      if (fam) {
        fam.captain_handle = captainHandle;
        fam.group_link = groupLink;
      }
      return NextResponse.json({ ok: true });
    }

    const { error } = await supabaseAdmin
      .from('families')
      .update({
        captain_handle: captainHandle,
        group_link: groupLink,
      })
      .eq('slug', slug);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  // Ação padrão: Conferência de print (aprovar / recusar)
  const { checkinId, decision, reason } = body;
  if (!['approved', 'rejected'].includes(decision)) {
    return NextResponse.json({ error: 'Decisão inválida.' }, { status: 400 });
  }

  if (isMockMode) {
    const found = getMockDb().checkins.find((c) => c.id === checkinId);
    if (!found) return NextResponse.json({ error: 'Envio não encontrado.' }, { status: 404 });
    found.validation_status = decision;
    found.rejection_reason = decision === 'rejected' ? reason || 'Print fora do padrão' : null;
    found.reviewed_by = admin.id;
    found.reviewed_at = new Date().toISOString();
    found.image_path = null;
    found.mock_preview_url = null;
    return NextResponse.json({ ok: true });
  }

  const { data: checkin } = await supabaseAdmin
    .from('checkins')
    .select('id, image_path')
    .eq('id', checkinId)
    .single();

  if (!checkin) return NextResponse.json({ error: 'Envio não encontrado.' }, { status: 404 });

  const { error } = await supabaseAdmin
    .from('checkins')
    .update({
      validation_status: decision,
      rejection_reason: decision === 'rejected' ? reason || 'Print fora do padrão' : null,
      reviewed_by: admin.id,
      reviewed_at: new Date().toISOString(),
      image_path: null,
    })
    .eq('id', checkinId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (checkin.image_path) {
    await supabaseAdmin.storage.from('prints').remove([checkin.image_path]);
  }

  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  const admin = await requireOwnerAdmin();
  if (!admin) return NextResponse.json({ error: 'Acesso restrito.' }, { status: 403 });

  const body = await req.json();
  const nowIso = new Date().toISOString();

  const nextDiurna = String(body.playlist_diurna_url ?? '').trim();
  const nextNoturna = String(body.playlist_noturna_url ?? '').trim();
  const nextCurta = String(body.playlist_curta_url ?? '').trim();
  const nextAlternativa = String(body.playlist_alternativa_url ?? '').trim();
  const nextDailyNotice = String(body.daily_notice ?? '').trim().slice(0, 600);
  const nextStreamGoal = Math.max(100, Math.min(1000000, Number(body.daily_stream_goal ?? 5000) || 5000));

  if (isMockMode) {
    const cfg = getMockDb().config as ReturnType<typeof getMockDb>['config'] & {
      playlist_curta_url?: string;
      playlist_alternativa_url?: string;
      daily_notice?: string;
      daily_stream_goal?: number;
    };
    const turningOn = Boolean(body.dynamic_active) && !cfg.dynamic_active;
    const nextFriends = Number(body.score_friends ?? cfg.score_friends);
    const nextSlow = Number(body.score_slow_dancing ?? cfg.score_slow_dancing);

    if (
      nextFriends !== cfg.score_friends ||
      nextSlow !== cfg.score_slow_dancing ||
      body.touch_score_time
    ) {
      cfg.score_updated_at = nowIso;
    }
    if (
      nextDiurna !== cfg.playlist_diurna_url ||
      nextNoturna !== cfg.playlist_noturna_url ||
      nextCurta !== (cfg.playlist_curta_url ?? '') ||
      nextAlternativa !== (cfg.playlist_alternativa_url ?? '')
    ) {
      cfg.playlists_updated_at = nowIso;
    }

    cfg.playlist_diurna_url = nextDiurna;
    cfg.playlist_noturna_url = nextNoturna;
    cfg.playlist_curta_url = nextCurta;
    cfg.playlist_alternativa_url = nextAlternativa;
    cfg.daily_notice = nextDailyNotice;
    cfg.daily_stream_goal = nextStreamGoal;
    cfg.official_form_url = String(body.official_form_url ?? '');
    cfg.score_friends = nextFriends;
    cfg.score_slow_dancing = nextSlow;
    cfg.dynamic_active = Boolean(body.dynamic_active);
    cfg.dynamic_title = String(body.dynamic_title ?? 'Dinâmica Surpresa na Stationhead');
    cfg.dynamic_url = String(body.dynamic_url ?? '');
    cfg.dynamic_goal = Math.max(10, Number(body.dynamic_goal ?? 380));
    if (turningOn || body.reset_dynamic_counter) {
      cfg.dynamic_started_at = nowIso;
    }
    cfg.updated_at = nowIso;
    return NextResponse.json({ ok: true });
  }

  const { data: current } = await supabaseAdmin
    .from('team_config')
    .select('*')
    .eq('id', 1)
    .single();

  const turningOnDynamic = Boolean(body.dynamic_active) && !current?.dynamic_active;
  const nextFriends = Number(body.score_friends ?? 50);
  const nextSlow = Number(body.score_slow_dancing ?? 53);

  const scoreChanged =
    nextFriends !== current?.score_friends ||
    nextSlow !== current?.score_slow_dancing ||
    Boolean(body.touch_score_time);

  const playlistsChanged =
    nextDiurna !== (current?.playlist_diurna_url ?? '') ||
    nextNoturna !== (current?.playlist_noturna_url ?? '') ||
    nextCurta !== (current?.playlist_curta_url ?? '') ||
    nextAlternativa !== (current?.playlist_alternativa_url ?? '');

  const { error } = await supabaseAdmin
    .from('team_config')
    .update({
      playlist_diurna_url: nextDiurna,
      playlist_noturna_url: nextNoturna,
      playlist_curta_url: nextCurta,
      playlist_alternativa_url: nextAlternativa,
      playlists_updated_at: playlistsChanged ? nowIso : current?.playlists_updated_at,
      daily_notice: nextDailyNotice,
      daily_stream_goal: nextStreamGoal,
      official_form_url: String(body.official_form_url ?? ''),
      score_friends: nextFriends,
      score_slow_dancing: nextSlow,
      score_updated_at: scoreChanged ? nowIso : current?.score_updated_at ?? nowIso,
      dynamic_active: Boolean(body.dynamic_active),
      dynamic_title: String(body.dynamic_title ?? 'Dinâmica Surpresa na Stationhead'),
      dynamic_url: String(body.dynamic_url ?? ''),
      dynamic_goal: Math.max(10, Number(body.dynamic_goal ?? 380)),
      dynamic_started_at: turningOnDynamic
        ? nowIso
        : body.reset_dynamic_counter
          ? nowIso
          : current?.dynamic_started_at,
      updated_at: nowIso,
    })
    .eq('id', 1);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}