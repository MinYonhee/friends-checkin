'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Flame,
  Home,
  Laptop,
  LogOut,
  Megaphone,
  Moon,
  Music2,
  Radio,
  Shield,
  Sparkles,
  Star,
  Sun,
  Trophy,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { compressPrint } from '@/lib/compressPrint';
import { InAppBrowserBanner } from '@/components/InAppBrowserBanner';
import { QuickGuideModal } from '@/components/QuickGuideModal';
import {
  CollectibleCardsSection,
  computeCollectibleCards,
} from '@/components/CollectibleCards';

type Tab = 'inicio' | 'checkin' | 'ranking' | 'team' | 'perfil';
type DailyStatusKey = 'ok' | 'busy' | 'help' | 'away';

type CheckinRow = {
  id: string;
  checkin_date: string;
  period: 'diurna' | 'noturna' | 'dinamica';
  prints_count: number;
  accounts_used: number;
  sent_official_form: boolean;
  validation_status: 'pending' | 'approved' | 'rejected';
};

type FamilyRow = {
  slug: string;
  name: string;
  image_url: string | null;
  group_link: string | null;
  captain_handle: string | null;
  sort_order: number;
};

type DashboardData = {
  authenticated: boolean;
  mockMode?: boolean;
  today: string;
  yesterday: string;
  member: {
    id: string;
    handle_x: string;
    nickname: string;
    role: 'member' | 'admin';
    has_stationhead: boolean;
    accounts_count: number;
    personal_stream_goal?: number | null;
    is_pc_helper?: boolean;
    pc_helper_hours?: string | null;
    family_slug?: string | null;
    whatsapp_number?: string | null;
    telegram_handle?: string | null;
    spotify_name?: string | null;
    routine_note?: string | null;
    daily_status?: DailyStatusKey | string;
    daily_status_date?: string | null;
  };
  meStats: {
    days_complete: number;
    days_active: number;
    streak: number;
    sininhos: number;
  };
  config: {
    playlist_diurna_url: string;
    playlist_noturna_url: string;
    playlist_curta_url?: string;
    playlist_alternativa_url?: string;
    playlists_updated_at: string | null;
    official_form_url: string;
    score_friends: number;
    score_slow_dancing: number;
    score_updated_at: string | null;
    dynamic_active: boolean;
    dynamic_title: string;
    dynamic_url: string;
    dynamic_goal: number;
    daily_notice?: string;
    daily_stream_goal?: number;
  };
  families?: FamilyRow[];
  myCheckins: CheckinRow[];
  streamsSummary?: {
    teamStreamsToday: number;
    teamStreamsYesterday?: number;
    teamStreamsTotal?: number;
    dailyGoal: number;
    membersStreamedToday: number;
    myStreamsToday: number;
    myStreamsTotal: number;
    myPreviousTotal?: number;
    myTodayEntered?: number | null;
    dailyHistory?: Array<{ date: string; gained: number; members: number }>;
  };
  pcHelpers?: Array<{
    id: string;
    nickname: string;
    handle_x: string;
    pc_helper_hours: string;
  }>;
  teamSummary: {
    registered: number;
    capacity: number;
    activeToday: number;
    diurnaToday: number;
    noturnaRecent: number;
    totalRegisteredAccounts: number;
    accountsActiveToday: number;
    stationheadReady: number;
    dynamicPrintsCount: number;
    formsToday?: number;
  };
  ranking: Array<{
    id: string;
    handle_x: string;
    nickname: string;
    has_stationhead: boolean;
    accounts_count: number;
    family_slug?: string | null;
    whatsapp_number?: string | null;
    telegram_handle?: string | null;
    spotify_name?: string | null;
    routine_note?: string | null;
    daily_status?: DailyStatusKey | string;
    daily_status_updated_today?: boolean;
    active_today: boolean;
    diurna_today?: boolean;
    noturna_today?: boolean;
    dinamica_today?: boolean;
    sent_form_today?: boolean;
    days_complete: number;
    days_active: number;
    streak: number;
    sininhos: number;
  }>;
};

const CAMPAIGN_START = '2026-12-14';
const MAX_MINUTES = 100000;

const SURPRISE_DYNAMIC_DATES = [
  '2026-12-14',
  '2026-12-17',
  '2026-12-20',
  '2026-12-23',
  '2026-12-26',
];
const SURPRISE_DYNAMIC_SET = new Set(SURPRISE_DYNAMIC_DATES);

const LEVELS = [
  { name: 'Ouvinte', days: 0 },
  { name: 'Fã Ativo', days: 4 },
  { name: 'Cupido do Stream', days: 8 },
  { name: 'Soulmate FRI(END)S', days: 12 },
  { name: 'Lenda Rosa', days: 16 },
];

const DAILY_STATUS_OPTIONS: Array<{
  key: DailyStatusKey;
  emoji: string;
  short: string;
  label: string;
  pill: string;
}> = [
  {
    key: 'ok',
    emoji: '🎧',
    short: 'Rodando',
    label: 'Rodando normal',
    pill: 'bg-emerald-100 text-emerald-800',
  },
  {
    key: 'busy',
    emoji: '💼',
    short: 'Ocupada',
    label: 'Trabalhando / estudando',
    pill: 'bg-amber-100 text-amber-900',
  },
  {
    key: 'help',
    emoji: '🆘',
    short: 'Ajuda',
    label: 'Preciso de ajuda',
    pill: 'bg-rose-100 text-rose-800',
  },
  {
    key: 'away',
    emoji: '✈️',
    short: 'Ausente',
    label: 'Ausente hoje',
    pill: 'bg-neutral-200 text-neutral-700',
  },
];

function getStatusMeta(status?: string) {
  return (
    DAILY_STATUS_OPTIONS.find((s) => s.key === status) ?? DAILY_STATUS_OPTIONS[0]
  );
}

function formatBrDateTime(iso?: string | null) {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return null;
  }
}

function formatDayMonth(dateStr: string) {
  const [, m, d] = dateStr.split('-');
  return `${d}/${m}`;
}

function shiftIsoDate(isoDate: string, deltaDays: number) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function diffDaysYmd(fromYmd: string, toYmd: string) {
  const [fy, fm, fd] = fromYmd.split('-').map(Number);
  const [ty, tm, td] = toYmd.split('-').map(Number);
  const a = Date.UTC(fy, fm - 1, fd);
  const b = Date.UTC(ty, tm - 1, td);
  return Math.round((b - a) / 86_400_000);
}

function formatMinutesToHours(totalMinutes: number) {
  const rounded = Math.max(0, Math.round(totalMinutes));
  if (rounded < 60) return `${rounded} min`;
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return mins > 0
    ? `${hours.toLocaleString('pt-BR')}h ${mins}min`
    : `${hours.toLocaleString('pt-BR')}h`;
}

export default function TeamFriendsApp() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('checkin');
  const [rankSort, setRankSort] = useState<'days' | 'streak' | 'sininhos'>('days');
  const [familyFilter, setFamilyFilter] = useState<string>('all');
  const [toast, setToast] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  const [handleInput, setHandleInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [nickInput, setNickInput] = useState('');
  const [accountsInput, setAccountsInput] = useState('1');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [modalDay, setModalDay] = useState<string | null>(null);
  const [modalBaseDay, setModalBaseDay] = useState<string | null>(null);
  const [period, setPeriod] = useState<'diurna' | 'noturna' | 'dinamica'>('diurna');
  const [printsCount, setPrintsCount] = useState('1');
  const [accountsUsed, setAccountsUsed] = useState('1');
  const [sentOfficial, setSentOfficial] = useState(true);
  const [printFile, setPrintFile] = useState<File | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [streamsInput, setStreamsInput] = useState('');
  const [savingStreams, setSavingStreams] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);

  const [profNick, setProfNick] = useState('');
  const [profSH, setProfSH] = useState(false);
  const [profAccounts, setProfAccounts] = useState('1');
  const [profStreamGoal, setProfStreamGoal] = useState('');
  const [profPcHelper, setProfPcHelper] = useState(false);
  const [profPcHours, setProfPcHours] = useState('');
  const [profFamily, setProfFamily] = useState('');
  const [profWhatsapp, setProfWhatsapp] = useState('');
  const [profTelegram, setProfTelegram] = useState('');
  const [profSpotify, setProfSpotify] = useState('');
  const [profRoutine, setProfRoutine] = useState('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  async function loadDashboard() {
    const res = await fetch('/api/dashboard', { cache: 'no-store' });
    const json = await res.json();
    if (json.authenticated) {
      setData(json);
      setProfNick(json.member.nickname);
      setProfSH(json.member.has_stationhead);
      setProfAccounts(String(json.member.accounts_count || 1));
      setProfStreamGoal(
        json.member.personal_stream_goal ? String(json.member.personal_stream_goal) : ''
      );
      setProfPcHelper(Boolean(json.member.is_pc_helper));
      setProfPcHours(json.member.pc_helper_hours || '');
      setProfFamily(json.member.family_slug || '');
      setProfWhatsapp(json.member.whatsapp_number || '');
      setProfTelegram(json.member.telegram_handle || '');
      setProfSpotify(json.member.spotify_name || '');
      setProfRoutine(json.member.routine_note || '');
      const todaySaved = json.streamsSummary?.myTodayEntered;
      setStreamsInput(todaySaved != null ? String(todaySaved) : '');
    } else {
      setData(null);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        handle_x: handleInput,
        pin: pinInput,
        nickname: nickInput,
        accounts_count: Number(accountsInput) || 1,
      }),
    });
    const json = await res.json().catch(() => null);
    setAuthBusy(false);
    if (!res.ok) {
      setAuthError(json?.error || 'Erro ao entrar.');
      return;
    }
    await loadDashboard();
    notify('Bem-vinda(o) ao TEAM FRI(END)S 🩷');
  }

  function openDayModal(dateStr: string, presetPeriod?: 'diurna' | 'noturna' | 'dinamica') {
    setModalDay(dateStr);
    setModalBaseDay(dateStr);
    setPeriod(presetPeriod ?? 'diurna');
    setPrintsCount('1');
    setAccountsUsed(String(data?.member.accounts_count || 1));
    setSentOfficial(true);
    setPrintFile(null);
    setModalError(null);
  }

  function closeDayModal() {
    setModalDay(null);
    setModalBaseDay(null);
    setModalError(null);
  }

  async function handleSaveCheckin(e: React.FormEvent) {
    e.preventDefault();
    if (!modalDay) return;
    setModalError(null);
    setSubmitting(true);

    try {
      const fd = new FormData();
      fd.append('checkin_date', modalDay);
      fd.append('period', period);
      fd.append('prints_count', printsCount || '1');
      fd.append('accounts_used', accountsUsed || '1');
      fd.append('sent_official_form', String(sentOfficial));

      if (printFile) {
        const compressed = await compressPrint(printFile);
        fd.append('file', compressed, compressed.name || 'print.jpg');
      }

      const res = await fetch('/api/checkins', { method: 'POST', body: fd });

      if (res.status === 413) {
        throw new Error(
          'O print ficou grande demais para enviar. Tente tirar um print comum da tela ou abrir o site no Chrome/Safari.'
        );
      }

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.error || 'Não foi possível salvar o check-in. Tente novamente.');
      }

      closeDayModal();
      await loadDashboard();
      notify(
        printFile ? 'Print comprimido e enviado para conferência 🩷' : 'Check-in registrado 🩷'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar check-in.';
      setModalError(msg);
      notify(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveStreams(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    const count = Number(streamsInput);
    if (!Number.isFinite(count) || count < 0 || count > MAX_MINUTES) {
      notify(`Informe um número de minutos entre 0 e ${MAX_MINUTES.toLocaleString('pt-BR')}.`);
      return;
    }

    const prevBase = data.streamsSummary?.myPreviousTotal ?? 0;
    const gainedNow = Math.max(0, Math.round(count) - prevBase);

    setSavingStreams(true);
    try {
      const res = await fetch('/api/streams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stream_date: data.today,
          streams_count: count,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.error || 'Não foi possível salvar seus minutos.');
      }
      await loadDashboard();
      notify(
        prevBase > 0
          ? `Atualizado para ${Math.round(count).toLocaleString('pt-BR')} min (+${gainedNow.toLocaleString('pt-BR')} min hoje) 🎵`
          : `Total salvo: ${Math.round(count).toLocaleString('pt-BR')} min no Tae 🎵`
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao salvar minutos.');
    } finally {
      setSavingStreams(false);
    }
  }

  async function handleQuickStatus(nextStatus: DailyStatusKey) {
    if (savingStatus) return;
    setSavingStatus(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ daily_status: nextStatus }),
      });
      if (!res.ok) throw new Error('Erro ao atualizar status.');
      await loadDashboard();
      const meta = getStatusMeta(nextStatus);
      notify(`Status de hoje: ${meta.emoji} ${meta.short}`);
    } catch {
      notify('Não foi possível atualizar seu status.');
    } finally {
      setSavingStatus(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/auth', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nickname: profNick,
        has_stationhead: profSH,
        accounts_count: Number(profAccounts) || 1,
        personal_stream_goal: profStreamGoal ? Number(profStreamGoal) : null,
        is_pc_helper: profPcHelper,
        pc_helper_hours: profPcHours,
        family_slug: profFamily || null,
        whatsapp_number: profWhatsapp,
        telegram_handle: profTelegram,
        spotify_name: profSpotify,
        routine_note: profRoutine,
      }),
    });
    if (res.ok) {
      await loadDashboard();
      notify('Perfil atualizado 🩷');
    } else {
      notify('Erro ao salvar perfil.');
    }
  }

  async function handleLogout() {
    await fetch('/api/auth', { method: 'DELETE' });
    setData(null);
  }

  const familiesList = useMemo(() => data?.families ?? [], [data]);
  const familyNameMap = useMemo(() => {
    const map = new Map<string, FamilyRow>();
    for (const f of familiesList) map.set(f.slug, f);
    return map;
  }, [familiesList]);

  const filteredTeamMembers = useMemo(() => {
    if (!data) return [];
    if (familyFilter === 'all') return data.ranking;
    if (familyFilter === 'none') return data.ranking.filter((m) => !m.family_slug);
    return data.ranking.filter((m) => m.family_slug === familyFilter);
  }, [data, familyFilter]);

  function copyWhatsAppSummary() {
    if (!data) return;
    const { teamSummary, config, streamsSummary } = data;
    const scoreTime = formatBrDateTime(config.score_updated_at);
    const hasFormsMetric = typeof teamSummary.formsToday === 'number';
    const totalAcc = streamsSummary?.teamStreamsTotal ?? 0;
    const gainedToday = streamsSummary?.teamStreamsToday ?? 0;
    const gainedYesterday = streamsSummary?.teamStreamsYesterday ?? 0;

    const lines = [
      `🩷 *RESUMO TEAM FRI(END)S* (${formatDayMonth(data.today)})`,
      `📊 Placar de referência: FRI(END)S ${config.score_friends} x ${config.score_slow_dancing} Slow Dancing${scoreTime ? ` (atualizado ${scoreTime})` : ''}`,
      streamsSummary && (gainedToday > 0 || totalAcc > 0)
        ? `⏱️ Minutagem hoje: *+${gainedToday.toLocaleString('pt-BR')} min* / meta ${streamsSummary.dailyGoal.toLocaleString('pt-BR')} (${streamsSummary.membersStreamedToday} pessoas) | Ontem: +${gainedYesterday.toLocaleString('pt-BR')} min | Geral acumulado: *${totalAcc.toLocaleString('pt-BR')} min* (${formatMinutesToHours(totalAcc)})`
        : null,
      `✅ Ativos hoje: *${teamSummary.activeToday}/${teamSummary.capacity}* (${teamSummary.accountsActiveToday} ${teamSummary.accountsActiveToday === 1 ? 'conta rodando' : 'contas rodando'})`,
      `☀️ Diurna hoje: *${teamSummary.diurnaToday}* | 🌙 Noturna: *${teamSummary.noturnaRecent}*${hasFormsMetric ? ` | 📝 Forms: *${teamSummary.formsToday}*` : ''}`,
      `🎧 Prontos na Stationhead: *${teamSummary.stationheadReady}*`,
      config.dynamic_active
        ? `🚨 *DINÂMICA ON:* ${teamSummary.dynamicPrintsCount}/${config.dynamic_goal} prints enviados!`
        : null,
      `🎀 Quem ainda não subiu o print ou atualizou os minutos de hoje, bora registrar no site! #TEAMFRIENDS`,
    ]
      .filter(Boolean)
      .join('\n');

    navigator.clipboard.writeText(lines);
    notify('Resumo copiado para colar no WhatsApp/Telegram 📋');
  }

  function copyRoundFeedback() {
    if (!data) return;
    const scopeName =
      familyFilter === 'all'
        ? 'GERAL DO TIME'
        : familyFilter === 'none'
          ? 'SEM FAMÍLIA DEFINIDA'
          : `FAMÍLIA ${(familyNameMap.get(familyFilter)?.name || familyFilter).toUpperCase()}`;

    const total = filteredTeamMembers.length;
    const activeCount = filteredTeamMembers.filter((m) => m.active_today).length;
    const diurnaCount = filteredTeamMembers.filter((m) => m.diurna_today).length;
    const noturnaCount = filteredTeamMembers.filter((m) => m.noturna_today).length;
    const needHelp = filteredTeamMembers.filter(
      (m) => m.daily_status_updated_today && m.daily_status === 'help'
    );
    const busyOrAway = filteredTeamMembers.filter(
      (m) =>
        m.daily_status_updated_today &&
        (m.daily_status === 'busy' || m.daily_status === 'away')
    );
    const pendingList = filteredTeamMembers.filter(
      (m) => !m.active_today && m.daily_status !== 'away'
    );

    const lines = [
      `💜 *FEEDBACK DA RONDA — ${scopeName}* (${formatDayMonth(data.today)})`,
      `👥 Integrantes: *${total}* | ✅ Ativas hoje: *${activeCount}/${total}*`,
      `☀️ Diurna: *${diurnaCount}* | 🌙 Noturna: *${noturnaCount}*`,
      needHelp.length > 0
        ? `🆘 Precisando de ajuda (${needHelp.length}): ${needHelp.map((m) => `${m.nickname} (${m.telegram_handle || m.handle_x})`).join(', ')}`
        : null,
      busyOrAway.length > 0
        ? `💼/✈️ Com rotina avisada (${busyOrAway.length}): ${busyOrAway.map((m) => `${m.nickname}`).join(', ')}`
        : null,
      pendingList.length > 0
        ? `⏳ Ainda sem check-in hoje (${pendingList.length}): ${pendingList.slice(0, 15).map((m) => m.nickname).join(', ')}${pendingList.length > 15 ? '...' : ''}`
        : '✨ Todo mundo da lista já passou por aqui hoje!',
      `🩷 Lembrete carinhoso: qualquer travamento no Spotify, chama no grupo ou olha o Mural de PC no site!`,
    ]
      .filter(Boolean)
      .join('\n');

    navigator.clipboard.writeText(lines);
    notify('Feedback da ronda copiado 📋');
  }

  function copyFamilyMentions() {
    const handles = filteredTeamMembers
      .map((m) => m.telegram_handle || m.handle_x)
      .filter(Boolean);

    if (handles.length === 0) {
      notify('Nenhum @ encontrado nesse filtro.');
      return;
    }

    navigator.clipboard.writeText(handles.join(' '));
    notify(`${handles.length} @ copiados para colar no grupo 📋`);
  }

  const dayStatusMap = useMemo(() => {
    const map = new Map<
      string,
      {
        hasDiurna: boolean;
        hasNoturna: boolean;
        hasDinamica: boolean;
        status: 'completo' | 'parcial' | 'dinamica';
      }
    >();
    if (!data) return map;

    for (const c of data.myCheckins) {
      const prev = map.get(c.checkin_date) ?? {
        hasDiurna: false,
        hasNoturna: false,
        hasDinamica: false,
        status: 'dinamica' as const,
      };
      if (c.period === 'diurna') prev.hasDiurna = true;
      if (c.period === 'noturna') prev.hasNoturna = true;
      if (c.period === 'dinamica') prev.hasDinamica = true;

      prev.status =
        prev.hasDiurna && prev.hasNoturna
          ? 'completo'
          : prev.hasDiurna || prev.hasNoturna
            ? 'parcial'
            : 'dinamica';

      map.set(c.checkin_date, prev);
    }
    return map;
  }, [data]);

  const sortedRanking = useMemo(() => {
    if (!data) return [];
    return [...data.ranking].sort((a, b) => {
      if (rankSort === 'streak')
        return b.streak - a.streak || b.days_complete - a.days_complete;
      if (rankSort === 'sininhos')
        return b.sininhos - a.sininhos || b.days_complete - a.days_complete;
      return b.days_complete - a.days_complete || b.streak - a.streak;
    });
  }, [data, rankSort]);

  const nextDynamicInfo = useMemo(() => {
    if (!data) return null;
    const nextDate = SURPRISE_DYNAMIC_DATES.find((d) => d >= data.today);
    if (!nextDate) return null;
    const diff = diffDaysYmd(data.today, nextDate);
    return {
      date: nextDate,
      diff,
      label:
        diff === 0
          ? 'HOJE • 17h às 20h'
          : diff === 1
            ? `Amanhã (${formatDayMonth(nextDate)}) • 17h às 20h`
            : `Em ${diff} dias (${formatDayMonth(nextDate)}) • 17h às 20h`,
    };
  }, [data]);

  const cardsProgress = useMemo(() => {
    if (!data) return { unlocked: 0, total: 8 };
    const list = computeCollectibleCards({
      checkins: data.myCheckins,
      daysComplete: data.meStats?.days_complete ?? 0,
      streak: data.meStats?.streak ?? 0,
      sininhos: data.meStats?.sininhos ?? 0,
      accountsCount: data.member.accounts_count || 1,
      hasStationhead: data.member.has_stationhead,
    });
    return { unlocked: list.filter((c) => c.unlocked).length, total: list.length };
  }, [data]);

  if (loading) {
    return (
      <div className="min-h-dvh w-full flex items-center justify-center px-6">
        <div className="text-center space-y-2">
          <p className="font-display text-3xl font-extrabold text-[#881347]">
            FRI<span className="text-[#DB2777]">(END)</span>S
          </p>
          <p className="text-sm text-[#9D174D]/80">Carregando controle do time...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <main className="min-h-dvh w-full flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md min-w-0">
          <InAppBrowserBanner />
        </div>
        <div className="friends-card w-full max-w-md min-w-0 rounded-[28px] p-5 sm:p-7 space-y-6">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-pink-100 px-3 py-1 text-xs font-bold text-[#9D174D]">
              🩷 TEAM FRI(END)S • 110 MEMBROS
            </span>
            <h1 className="font-display text-4xl font-extrabold text-[#5B1032]">
              FRI<span className="text-[#DB2777]">(END)</span>S
            </h1>
            <p className="text-sm leading-relaxed text-[#7A284B]">
              Entre com seu @ do X e crie (ou digite) um PIN de 4 números para salvar seus check-ins.
            </p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            <div className="min-w-0">
              <label className="text-xs font-bold uppercase tracking-wider text-[#881347]">
                Seu @ no X (Twitter)
              </label>
              <input
                type="text"
                autoCapitalize="none"
                autoCorrect="off"
                required
                placeholder="@seuuser"
                value={handleInput}
                onChange={(e) => setHandleInput(e.target.value)}
                className="mt-1.5 w-full min-w-0 min-h-[48px] rounded-2xl border border-pink-200 bg-white px-4 py-3 text-base outline-none focus:border-[#DB2777]"
              />
            </div>

            <div className="min-w-0">
              <label className="text-xs font-bold uppercase tracking-wider text-[#881347]">
                PIN de 4 números
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                required
                placeholder="Ex: 1230"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="mt-1.5 w-full min-w-0 min-h-[48px] rounded-2xl border border-pink-200 bg-white px-4 py-3 text-base tracking-[0.4em] outline-none focus:border-[#DB2777]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
              <div className="min-w-0">
                <label className="text-xs font-bold uppercase tracking-wider text-[#881347]">
                  Apelido (1º acesso)
                </label>
                <input
                  type="text"
                  placeholder="Como te chamam"
                  value={nickInput}
                  onChange={(e) => setNickInput(e.target.value)}
                  className="mt-1.5 w-full min-w-0 min-h-[48px] rounded-2xl border border-pink-200 bg-white px-4 py-3 text-base outline-none focus:border-[#DB2777]"
                />
              </div>
              <div className="min-w-0">
                <label className="text-xs font-bold uppercase tracking-wider text-[#881347]">
                  Quantas contas usa?
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={20}
                  value={accountsInput}
                  onChange={(e) => setAccountsInput(e.target.value)}
                  className="mt-1.5 w-full min-w-0 min-h-[48px] rounded-2xl border border-pink-200 bg-white px-4 py-3 text-base outline-none focus:border-[#DB2777]"
                />
              </div>
            </div>

            {authError && (
              <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {authError}
              </p>
            )}

            <button
              disabled={authBusy}
              className="w-full min-h-[50px] rounded-2xl bg-[#5B1032] py-3.5 text-sm font-bold text-white shadow-lg shadow-pink-900/20 active:scale-[0.99] hover:bg-[#7A1644] transition disabled:opacity-50"
            >
              {authBusy ? 'Entrando...' : 'Entrar no TEAM FRI(END)S 🩷'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const daysComplete = data.meStats?.days_complete ?? 0;
  const nextLevel = LEVELS.find((l) => l.days > daysComplete) ?? LEVELS[LEVELS.length - 1];
  const levelPct = Math.min(100, Math.round((daysComplete / Math.max(1, nextLevel.days)) * 100));

  const scoreUpdatedLabel = formatBrDateTime(data.config.score_updated_at);
  const playlistsUpdatedLabel = formatBrDateTime(data.config.playlists_updated_at);
  const decDays = Array.from({ length: 31 }, (_, i) => i + 1);
  const modalDayInfo = modalDay ? dayStatusMap.get(modalDay) : undefined;
  const formsTodayCount = data.teamSummary.formsToday;

  const teamStreamsToday = data.streamsSummary?.teamStreamsToday ?? 0;
  const teamStreamsYesterday = data.streamsSummary?.teamStreamsYesterday ?? 0;
  const teamStreamsTotal = data.streamsSummary?.teamStreamsTotal ?? 0;
  const dailyStreamGoal = data.streamsSummary?.dailyGoal ?? 5000;
  const teamStreamsPct = Math.min(
    100,
    Math.round((teamStreamsToday / Math.max(1, dailyStreamGoal)) * 100)
  );
  const myStreamsToday = data.streamsSummary?.myStreamsToday ?? 0;
  const myStreamsTotal = data.streamsSummary?.myStreamsTotal ?? 0;
  const myPreviousTotal = data.streamsSummary?.myPreviousTotal ?? 0;
  const dailyHistory = data.streamsSummary?.dailyHistory ?? [];
  const maxHistoryGain = Math.max(1, dailyStreamGoal, ...dailyHistory.map((h) => h.gained));

  const typedMinutes = streamsInput.trim() === '' ? null : Number(streamsInput);
  const previewDelta =
    typedMinutes !== null && Number.isFinite(typedMinutes)
      ? Math.round(typedMinutes) - myPreviousTotal
      : null;

  const pcHelpers = data.pcHelpers ?? [];

  const myStatusToday: DailyStatusKey =
    data.member.daily_status_date === data.today &&
    (data.member.daily_status === 'ok' ||
      data.member.daily_status === 'busy' ||
      data.member.daily_status === 'help' ||
      data.member.daily_status === 'away')
      ? data.member.daily_status
      : 'ok';

  const selectedFamilyObj =
    familyFilter !== 'all' && familyFilter !== 'none'
      ? familyNameMap.get(familyFilter)
      : undefined;

  const canSeeWhatsappFor = (memberFamilySlug?: string | null) => {
    if (data.member.role === 'admin') return true;
    if (!memberFamilySlug) return false;
    const fam = familyNameMap.get(memberFamilySlug);
    if (!fam?.captain_handle) return false;
    return fam.captain_handle.toLowerCase() === data.member.handle_x.toLowerCase();
  };

  const modalRefDay = modalBaseDay ?? modalDay;
  const prevModalDay = modalRefDay ? shiftIsoDate(modalRefDay, -1) : null;
  const canPickPrevModalDay = Boolean(prevModalDay && prevModalDay >= CAMPAIGN_START);
  const isTodayModal = modalRefDay === data.today;

  return (
    <div className="min-h-dvh w-full pb-nav-safe px-3 pt-3 sm:pt-5 max-w-md mx-auto">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] w-[calc(100%-2rem)] max-w-sm text-center rounded-2xl bg-[#5B1032] px-4 py-3 text-xs font-semibold text-pink-50 shadow-xl">
          {toast}
        </div>
      )}

      <InAppBrowserBanner />

      {data.mockMode && (
        <div className="mb-2.5 rounded-2xl bg-white/85 border border-pink-200 px-3 py-2 text-[11px] font-semibold text-[#881347] text-center">
          🧪 Modo de teste local (dados salvos em memória)
        </div>
      )}

      {data.config.dynamic_active && (
        <div className="mb-3 w-full min-w-0 rounded-[24px] bg-gradient-to-r from-[#881347] via-[#BE185D] to-[#DB2777] p-4 text-white shadow-lg">
          <div className="flex items-start justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-pink-100">
                <Radio className="w-3.5 h-3.5 animate-pulse shrink-0" /> Dinâmica Surpresa Ativa
              </p>
              <h2 className="font-display text-lg font-bold leading-snug mt-0.5 break-words">
                {data.config.dynamic_title}
              </h2>
            </div>
            <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-1 text-xs font-bold tabular-nums">
              {data.teamSummary.dynamicPrintsCount}/{data.config.dynamic_goal}
            </span>
          </div>

          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/25">
            <div
              className="h-full rounded-full bg-pink-200 transition-all"
              style={{
                width: `${Math.min(
                  100,
                  Math.round(
                    (data.teamSummary.dynamicPrintsCount / Math.max(1, data.config.dynamic_goal)) *
                      100
                  )
                )}%`,
              }}
            />
          </div>

          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {data.config.dynamic_url && (
              <a
                href={data.config.dynamic_url}
                target="_blank"
                rel="noreferrer"
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-semibold active:scale-[0.98]"
              >
                Abrir Stationhead <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            )}
            <button
              onClick={() => openDayModal(data.today, 'dinamica')}
              className="min-h-[42px] rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#881347] active:scale-[0.98]"
            >
              + Subir Print Dinâmica
            </button>
          </div>
        </div>
      )}

      <main className="friends-card w-full min-w-0 rounded-[26px] sm:rounded-[32px] p-4 sm:p-6">
        {tab === 'inicio' && (
          <div className="space-y-4 sm:space-y-5 min-w-0">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#DB2777]">
                  TEAM FRI(END)S
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#5B1032] truncate">
                  Oi, {data.member.nickname} 🩷
                </h1>
              </div>
              {data.member.role === 'admin' && (
                <Link
                  href="/admin"
                  className="shrink-0 min-h-[38px] inline-flex items-center gap-1 rounded-full bg-pink-100 px-3.5 py-2 text-xs font-bold text-[#881347] active:scale-95"
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" /> Admin
                </Link>
              )}
            </div>

            {data.config.daily_notice && data.config.daily_notice.trim().length > 0 && (
              <div className="rounded-2xl border border-[#DB2777]/35 bg-gradient-to-r from-pink-50 to-rose-50 p-3.5 space-y-1">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#DB2777]">
                  <Megaphone className="w-3.5 h-3.5 shrink-0" /> Recado do Dia
                </p>
                <p className="text-xs leading-relaxed text-[#5B1032] whitespace-pre-line">
                  {data.config.daily_notice}
                </p>
              </div>
            )}

            <div className="rounded-2xl border border-pink-200/80 bg-pink-50/50 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#881347]">
                  Seu status hoje
                </p>
                {data.member.family_slug && familyNameMap.get(data.member.family_slug) && (
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#DB2777] border border-pink-200">
                    💜 {familyNameMap.get(data.member.family_slug)?.name}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {DAILY_STATUS_OPTIONS.map((opt) => {
                  const active = myStatusToday === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      disabled={savingStatus}
                      onClick={() => handleQuickStatus(opt.key)}
                      className={`min-h-[42px] rounded-xl border px-1 py-1.5 text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 active:scale-95 transition ${
                        active
                          ? 'border-[#5B1032] bg-[#5B1032] text-white shadow-sm'
                          : 'border-pink-200 bg-white text-[#7A284B]'
                      }`}
                    >
                      <span className="text-sm leading-none">{opt.emoji}</span>
                      <span className="truncate max-w-full">{opt.short}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-pink-200 bg-white p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#881347]">
                  <Music2 className="w-3.5 h-3.5 text-[#DB2777] shrink-0" />
                  Minutos no Tae Hoje
                </span>
                <span className="shrink-0 rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-bold text-[#881347] tabular-nums">
                  +{teamStreamsToday.toLocaleString('pt-BR')} /{' '}
                  {dailyStreamGoal.toLocaleString('pt-BR')} min ({teamStreamsPct}%)
                </span>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-pink-100">
                <div
                  className="friends-stripes h-full rounded-full transition-all"
                  style={{ width: `${teamStreamsToday > 0 ? Math.max(4, teamStreamsPct) : 0}%` }}
                />
              </div>

              {teamStreamsToday >= dailyStreamGoal && dailyStreamGoal > 0 && (
                <p className="text-[11px] font-bold text-emerald-700">
                  🎉 Meta diária batida! (+
                  {(teamStreamsToday - dailyStreamGoal).toLocaleString('pt-BR')} min acima da meta)
                </p>
              )}

              <div className="grid grid-cols-2 gap-2 rounded-xl bg-pink-50/75 p-2.5 text-[11px] tabular-nums">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#9D174D]/75">
                    Acumulado Geral
                  </p>
                  <p className="font-display text-base font-extrabold text-[#5B1032]">
                    {teamStreamsTotal.toLocaleString('pt-BR')} min
                  </p>
                  <p className="text-[10px] text-[#7A284B]">
                    ⏱️ {formatMinutesToHours(teamStreamsTotal)} no total
                  </p>
                </div>
                <div className="min-w-0 border-l border-pink-200/80 pl-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#9D174D]/75">
                    Ganho ontem ({formatDayMonth(data.yesterday)})
                  </p>
                  <p className="font-display text-base font-extrabold text-[#DB2777]">
                    +{teamStreamsYesterday.toLocaleString('pt-BR')} min
                  </p>
                  <p className="text-[10px] text-[#7A284B]">
                    {data.streamsSummary?.membersStreamedToday ?? 0}{' '}
                    {(data.streamsSummary?.membersStreamedToday ?? 0) === 1
                      ? 'atualizou hoje'
                      : 'atualizaram hoje'}
                  </p>
                </div>
              </div>

              {dailyHistory.length > 0 && (
                <div className="space-y-1.5 pt-0.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#9D174D]/80">
                    Evolução diária do time (ganho por dia)
                  </p>
                  <div className="space-y-1">
                    {dailyHistory.map((h) => {
                      const pct = Math.min(100, Math.round((h.gained / maxHistoryGain) * 100));
                      const isTodayRow = h.date === data.today;
                      return (
                        <div key={h.date} className="flex items-center gap-2 text-[10px] tabular-nums">
                          <span
                            className={`w-10 shrink-0 font-bold ${
                              isTodayRow ? 'text-[#DB2777]' : 'text-[#7A284B]'
                            }`}
                          >
                            {isTodayRow ? 'Hoje' : formatDayMonth(h.date)}
                          </span>
                          <div className="flex-1 h-2 rounded-full bg-pink-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isTodayRow ? 'bg-[#DB2777]' : 'bg-[#881347]/60'
                              }`}
                              style={{ width: `${h.gained > 0 ? Math.max(5, pct) : 0}%` }}
                            />
                          </div>
                          <span className="w-16 text-right font-bold text-[#5B1032] shrink-0">
                            +{h.gained.toLocaleString('pt-BR')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <form onSubmit={handleSaveStreams} className="space-y-1.5">
                <p className="text-[10px] text-[#7A284B] leading-snug">
                  Digite seu <strong>total acumulado atual</strong> de minutos no Spotify (ex.: ontem{' '}
                  <strong>3.000</strong> → hoje <strong>3.500</strong> conta{' '}
                  <strong>+500 min</strong>).
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={MAX_MINUTES}
                    placeholder={
                      myPreviousTotal > 0
                        ? `Total atual (último: ${myPreviousTotal.toLocaleString('pt-BR')})`
                        : 'Seu total em min (ex: 3000)'
                    }
                    value={streamsInput}
                    onChange={(e) => setStreamsInput(e.target.value)}
                    className="flex-1 min-w-0 min-h-[42px] rounded-xl border border-pink-200 bg-pink-50/40 px-3 py-2 text-sm text-[#5B1032] outline-none focus:border-[#DB2777]"
                  />
                  <button
                    type="submit"
                    disabled={savingStreams}
                    className="shrink-0 min-h-[42px] rounded-xl bg-[#5B1032] px-4 py-2 text-xs font-bold text-white active:scale-95 transition disabled:opacity-50"
                  >
                    {savingStreams ? '...' : 'Salvar'}
                  </button>
                </div>

                {previewDelta !== null && myPreviousTotal > 0 && previewDelta < 0 && (
                  <p className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 leading-snug">
                    ⚠️ Seu último total foi {myPreviousTotal.toLocaleString('pt-BR')} min. Digite o
                    novo total acumulado (ex.: {(myPreviousTotal + 500).toLocaleString('pt-BR')})
                    para contar seu ganho de hoje.
                  </p>
                )}

                {previewDelta !== null && myPreviousTotal > 0 && previewDelta >= 0 && (
                  <p className="text-[10px] font-semibold text-emerald-700 leading-snug">
                    ✅ Vai somar <strong>+{previewDelta.toLocaleString('pt-BR')} min</strong> (
                    {formatMinutesToHours(previewDelta)}) no geral de hoje.
                  </p>
                )}
              </form>

              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#7A284B] tabular-nums border-t border-pink-100 pt-2">
                <span>
                  Seu ganho hoje: <strong>+{myStreamsToday.toLocaleString('pt-BR')} min</strong>
                  {data.member.personal_stream_goal
                    ? ` / meta ${data.member.personal_stream_goal.toLocaleString('pt-BR')}`
                    : ''}
                </span>
                <span>
                  Seu total: <strong>{myStreamsTotal.toLocaleString('pt-BR')} min</strong>
                </span>
              </div>
            </div>

            {nextDynamicInfo && (
              <div
                className={`rounded-2xl border p-3.5 space-y-2 ${
                  nextDynamicInfo.diff === 0
                    ? 'border-amber-400 bg-amber-50'
                    : 'border-pink-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#881347]">
                    <Calendar className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    Próxima Dinâmica Surpresa
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      nextDynamicInfo.diff === 0
                        ? 'bg-amber-500 text-white'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {nextDynamicInfo.label}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SURPRISE_DYNAMIC_DATES.map((d) => {
                    const isPast = d < data.today;
                    const isNext = d === nextDynamicInfo.date;
                    return (
                      <span
                        key={d}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                          isNext
                            ? 'bg-[#5B1032] text-white'
                            : isPast
                              ? 'bg-pink-100/70 text-[#9D174D]/50 line-through'
                              : 'bg-pink-50 text-[#881347] border border-pink-200'
                        }`}
                      >
                        🔔 {formatDayMonth(d)}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-pink-200/70 bg-pink-50/70 p-3.5 sm:p-4 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#9D174D] text-center">
                Placar Oficial de Referência
              </p>
              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="rounded-xl bg-white p-3 border border-pink-200 min-w-0">
                  <p className="text-xs font-bold text-[#DB2777] truncate">FRI(END)S</p>
                  <p className="font-display text-3xl font-extrabold text-[#5B1032] tabular-nums">
                    {data.config.score_friends}
                  </p>
                </div>
                <div className="rounded-xl bg-white/75 p-3 border border-pink-100 min-w-0">
                  <p className="text-xs font-semibold text-neutral-500 truncate">Slow Dancing</p>
                  <p className="font-display text-3xl font-extrabold text-neutral-600 tabular-nums">
                    {data.config.score_slow_dancing}
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-[#7A284B]/85 text-center leading-snug">
                <Clock className="inline-block w-3 h-3 mr-1 -mt-0.5 align-middle" />
                Atualizado manualmente após a divulgação oficial
                {scoreUpdatedLabel ? ` • Última edição: ${scoreUpdatedLabel}` : ''}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                <span className="text-[#5B1032] truncate">Participação de hoje no time</span>
                <span className="shrink-0 text-[#DB2777] tabular-nums">
                  {data.teamSummary.activeToday} / {data.teamSummary.capacity}
                </span>
              </div>
              <div className="h-3.5 w-full overflow-hidden rounded-full bg-pink-100">
                <div
                  className="friends-stripes h-full rounded-full transition-all"
                  style={{
                    width:
                      data.teamSummary.activeToday > 0
                        ? `${Math.min(
                            100,
                            Math.max(
                              5,
                              Math.round(
                                (data.teamSummary.activeToday / data.teamSummary.capacity) * 100
                              )
                            )
                          )}%`
                        : '0%',
                  }}
                />
              </div>
              <p className="text-[11px] font-medium text-[#9D174D]/80 tabular-nums">
                {data.teamSummary.accountsActiveToday}{' '}
                {data.teamSummary.accountsActiveToday === 1 ? 'conta ativa' : 'contas ativas'} hoje •{' '}
                {data.teamSummary.totalRegisteredAccounts}{' '}
                {data.teamSummary.totalRegisteredAccounts === 1
                  ? 'conta mapeada'
                  : 'contas mapeadas'}{' '}
                no time
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#881347]">
                  Playlists do Dia
                </p>
                {playlistsUpdatedLabel && (
                  <span className="text-[10px] font-medium text-[#9D174D]/75 shrink-0">
                    Links de {playlistsUpdatedLabel}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                {data.config.playlist_diurna_url ? (
                  <a
                    href={data.config.playlist_diurna_url}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[76px] min-w-0 flex flex-col justify-between gap-1 rounded-2xl border border-pink-200 bg-rose-50/75 p-3 sm:p-3.5 active:scale-[0.98] transition"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#881347] leading-tight">
                      <Sun className="w-4 h-4 text-amber-500 shrink-0" /> Playlist Diurna
                    </span>
                    <span className="text-[11px] text-[#9D174D]/80">Abrir no Spotify ↗</span>
                  </a>
                ) : (
                  <div className="min-h-[76px] min-w-0 flex flex-col justify-between gap-1 rounded-2xl border border-dashed border-pink-200 bg-white/70 p-3 sm:p-3.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#881347]/70 leading-tight">
                      <Sun className="w-4 h-4 text-amber-400 shrink-0" /> Playlist Diurna
                    </span>
                    <span className="text-[11px] text-[#9D174D]/60">Aguardando link</span>
                  </div>
                )}

                {data.config.playlist_noturna_url ? (
                  <a
                    href={data.config.playlist_noturna_url}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[76px] min-w-0 flex flex-col justify-between gap-1 rounded-2xl border border-pink-200 bg-pink-50/90 p-3 sm:p-3.5 active:scale-[0.98] transition"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B1032] leading-tight">
                      <Moon className="w-4 h-4 text-[#DB2777] shrink-0" /> Playlist Noturna
                    </span>
                    <span className="text-[11px] text-[#9D174D]/80">Abrir no Spotify ↗</span>
                  </a>
                ) : (
                  <div className="min-h-[76px] min-w-0 flex flex-col justify-between gap-1 rounded-2xl border border-dashed border-pink-200 bg-white/70 p-3 sm:p-3.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B1032]/70 leading-tight">
                      <Moon className="w-4 h-4 text-pink-300 shrink-0" /> Playlist Noturna
                    </span>
                    <span className="text-[11px] text-[#9D174D]/60">Aguardando link</span>
                  </div>
                )}

                {data.config.playlist_curta_url && (
                  <a
                    href={data.config.playlist_curta_url}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[72px] min-w-0 flex flex-col justify-between gap-1 rounded-2xl border border-pink-200 bg-white p-3 active:scale-[0.98] transition"
                  >
                    <span className="text-xs font-bold text-[#881347] leading-tight">
                      ⏱️ Playlist Curta (1h)
                    </span>
                    <span className="text-[11px] text-[#9D174D]/80">Para intervalos ↗</span>
                  </a>
                )}

                {data.config.playlist_alternativa_url && (
                  <a
                    href={data.config.playlist_alternativa_url}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[72px] min-w-0 flex flex-col justify-between gap-1 rounded-2xl border border-pink-200 bg-white p-3 active:scale-[0.98] transition"
                  >
                    <span className="text-xs font-bold text-[#5B1032] leading-tight">
                      🎶 Alternativa KTHBR
                    </span>
                    <span className="text-[11px] text-[#9D174D]/80">Abrir no Spotify ↗</span>
                  </a>
                )}
              </div>

              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                className="w-full min-h-[46px] flex items-center justify-between gap-2 rounded-2xl border border-pink-200 bg-pink-50/80 px-4 py-3 text-xs font-bold text-[#5B1032] active:scale-[0.99]"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <BookOpen className="w-4 h-4 text-[#DB2777] shrink-0" />
                  💡 Guia rápido: anti-pausa, Musicat e regras
                </span>
                <span className="shrink-0 text-[#DB2777]">Abrir →</span>
              </button>

              {data.config.official_form_url && (
                <a
                  href={data.config.official_form_url}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[46px] flex items-center justify-between gap-2 rounded-2xl border border-[#DB2777]/30 bg-white px-4 py-3 text-xs font-bold text-[#881347] active:scale-[0.99]"
                >
                  <span className="truncate">📌 Formulário Oficial (reserva caso dê erro)</span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>
              )}

              <button
                onClick={() => openDayModal(data.today, 'diurna')}
                className="w-full min-h-[50px] rounded-2xl bg-[#5B1032] py-3.5 px-4 text-sm font-bold text-white shadow-md active:scale-[0.99] transition"
              >
                Enviar comprovante / check-in 🩷
              </button>
            </div>
          </div>
        )}

        {tab === 'checkin' && (
          <div className="space-y-4 min-w-0">
            <div className="flex items-baseline justify-between gap-2">
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#5B1032]">
                Meus dias
              </h1>
              <button
                type="button"
                onClick={() => setTab('perfil')}
                className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-2.5 py-1 text-[11px] font-bold text-[#881347] active:scale-95 shrink-0"
              >
                <Sparkles className="w-3 h-3 text-[#DB2777]" />
                {cardsProgress.unlocked}/{cardsProgress.total} cards
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-[11px] text-emerald-950">
              <span>
                ✅ <strong>Enviou por aqui?</strong> Não precisa preencher o Forms!
              </span>
              {data.config.official_form_url && (
                <a
                  href={data.config.official_form_url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold underline text-emerald-800 shrink-0"
                >
                  Deu erro? Use o Forms reserva
                </a>
              )}
            </div>

            <div className="grid grid-cols-2 divide-x divide-pink-200/80 rounded-2xl border border-pink-200/90 bg-white py-3 text-center">
              <div className="px-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#9D174D]/75">
                  Dias de Streak
                </p>
                <p className="font-display mt-0.5 text-2xl font-extrabold text-[#5B1032] tabular-nums">
                  {data.meStats?.streak ?? 0}
                </p>
              </div>
              <div className="px-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#9D174D]/75">
                  Sininhos
                </p>
                <p className="font-display mt-0.5 text-2xl font-extrabold text-[#5B1032] tabular-nums">
                  {data.meStats?.sininhos ?? 0}
                </p>
              </div>
            </div>

            <div>
              <h2 className="font-display text-center text-base sm:text-xl font-bold text-[#5B1032] mb-2.5">
                Dezembro 2026
              </h2>

              <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center text-[10px] sm:text-[11px] font-bold text-[#881347] mb-1.5">
                {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                <div />
                {decDays.map((day) => {
                  const dateStr = `2026-12-${String(day).padStart(2, '0')}`;
                  const isActiveWindow = day >= 14 && day <= 29;
                  const isFuture = dateStr > data.today;
                  const isScheduledDynamic = SURPRISE_DYNAMIC_SET.has(dateStr);
                  const info = dayStatusMap.get(dateStr);
                  const isToday = dateStr === data.today;

                  if (!isActiveWindow || isFuture) {
                    return (
                      <div
                        key={day}
                        title={
                          isScheduledDynamic
                            ? 'Dinâmica Surpresa agendada (17h–20h)'
                            : undefined
                        }
                        className={`relative aspect-square min-h-[34px] sm:min-h-[38px] flex flex-col items-center justify-center text-xs tabular-nums ${
                          isScheduledDynamic && isActiveWindow
                            ? 'rounded-xl sm:rounded-2xl border border-amber-300/80 bg-amber-50/60 font-bold text-amber-800/80'
                            : 'text-pink-900/25'
                        }`}
                      >
                        <span>{day}</span>
                        {isScheduledDynamic && isActiveWindow && (
                          <Bell className="w-2.5 h-2.5 text-amber-500" />
                        )}
                      </div>
                    );
                  }

                  const boxStyle =
                    info?.status === 'completo'
                      ? 'bg-emerald-50 border-emerald-500 text-[#5B1032]'
                      : info?.status === 'parcial'
                        ? 'bg-pink-50 border-pink-400 text-[#5B1032]'
                        : info?.status === 'dinamica'
                          ? 'bg-amber-50 border-amber-400 text-[#5B1032]'
                          : isScheduledDynamic
                            ? 'bg-amber-50/40 border-amber-300 border-dashed text-[#881347]'
                            : 'bg-white border-pink-200/90 border-dashed text-[#881347]';

                  return (
                    <button
                      key={day}
                      onClick={() => openDayModal(dateStr)}
                      className={`relative aspect-square min-h-[38px] sm:min-h-[42px] rounded-xl sm:rounded-2xl border-2 flex flex-col items-center justify-center text-xs font-bold tabular-nums active:scale-95 transition ${boxStyle} ${
                        isToday ? 'ring-2 ring-[#5B1032] ring-offset-1' : ''
                      }`}
                    >
                      <span>{day}</span>
                      {info?.status === 'completo' && (
                        <Check className="w-3 h-3 text-emerald-600 stroke-[3]" />
                      )}
                      {info?.status === 'parcial' && (
                        <span className="text-[9px] font-extrabold text-[#DB2777] leading-none">
                          {info.hasDiurna ? '☀️' : '🌙'}
                        </span>
                      )}
                      {info?.status === 'dinamica' && (
                        <Bell className="w-3 h-3 text-amber-500" />
                      )}
                      {(info?.hasDinamica || isScheduledDynamic) && info?.status !== 'dinamica' && (
                        <span
                          title={
                            info?.hasDinamica
                              ? 'Dinâmica registrada neste dia'
                              : 'Dia de Dinâmica Surpresa (17h–20h)'
                          }
                          className={`absolute top-1 right-1 h-1.5 w-1.5 rounded-full ${
                            info?.hasDinamica ? 'bg-amber-500' : 'bg-amber-300'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] font-medium text-[#7A284B]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border-2 border-emerald-500 bg-emerald-50 shrink-0" />
                  completo (diurna + noturna)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border-2 border-pink-400 bg-pink-50 shrink-0" />
                  parcial (1 playlist)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border-2 border-amber-400 bg-amber-50 shrink-0" />
                  🔔 dinâmica (14, 17, 20, 23, 26)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border-2 border-dashed border-pink-300 bg-white shrink-0" />
                  sem check-in
                </span>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[#5B1032]">
                <span className="truncate">Próximo nível: {nextLevel.name}</span>
                <span className="shrink-0 tabular-nums">
                  {daysComplete}/{nextLevel.days}
                </span>
              </div>
              <div className="h-3.5 sm:h-4 w-full overflow-hidden rounded-full bg-pink-100">
                <div
                  className="friends-stripes h-full rounded-full transition-all"
                  style={{ width: `${levelPct}%` }}
                />
              </div>
              <p className="text-[11px] text-[#9D174D]/75 leading-snug">
                Conta os dias completos (Diurna + Noturna). Toque em qualquer dia liberado acima para subir seu print.
              </p>
            </div>
          </div>
        )}

        {tab === 'ranking' && (
          <div className="space-y-4 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#5B1032]">
                Ranking FRI(END)S
              </h1>
              <span className="shrink-0 rounded-full bg-pink-100 px-2.5 py-1 text-[10px] font-bold text-[#881347]">
                🔒 Uso interno
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-pink-100/80 p-1 text-xs font-bold">
              {(
                [
                  ['days', 'Completos'],
                  ['streak', 'Streak'],
                  ['sininhos', 'Sininhos'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setRankSort(key)}
                  className={`min-h-[38px] min-w-0 truncate rounded-xl px-1.5 py-2 transition ${
                    rankSort === key ? 'bg-[#5B1032] text-white shadow' : 'text-[#881347]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="space-y-2 sm:max-h-[430px] sm:overflow-y-auto sm:pr-1">
              {sortedRanking.map((m, idx) => (
                <div
                  key={m.id}
                  className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-3 min-w-0 ${
                    m.id === data.member.id
                      ? 'border-[#DB2777] bg-pink-50'
                      : 'border-pink-100 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 text-center font-display text-base font-bold text-[#881347] shrink-0">
                      {idx < 3 ? ['🥇', '🥈', '🥉'][idx] : `${idx + 1}º`}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#5B1032]">{m.nickname}</p>
                      <p className="truncate text-[11px] text-[#9D174D]/75">{m.handle_x}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-sm font-extrabold text-[#DB2777]">
                      {rankSort === 'days'
                        ? `${m.days_complete} ${m.days_complete === 1 ? 'dia' : 'dias'}`
                        : rankSort === 'streak'
                          ? `${m.streak}d 🔥`
                          : `${m.sininhos} 🔔`}
                    </p>
                    <p className="text-[10px] text-[#9D174D]/70">
                      {m.days_active} {m.days_active === 1 ? 'dia ativo' : 'dias ativos'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'team' && (
          <div className="space-y-4 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#5B1032]">
                Nosso Time
              </h1>
              <span className="shrink-0 rounded-full bg-pink-100 px-3 py-1 text-xs font-bold text-[#881347] tabular-nums">
                {data.teamSummary.registered}/110 cadastrados
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex flex-col justify-between gap-1.5 min-w-0 rounded-2xl border border-pink-200 bg-rose-50/75 p-3">
                <p className="font-bold text-[#5B1032] leading-snug">☀️ Diurna hoje</p>
                <p className="font-display text-lg sm:text-xl font-extrabold text-[#DB2777] tabular-nums">
                  {data.teamSummary.diurnaToday}{' '}
                  {data.teamSummary.diurnaToday === 1 ? 'pessoa' : 'pessoas'}
                </p>
              </div>
              <div className="flex flex-col justify-between gap-1.5 min-w-0 rounded-2xl border border-pink-200 bg-pink-50/85 p-3">
                <p className="font-bold text-[#5B1032] leading-snug">🌙 Noturna (ontem/hoje)</p>
                <p className="font-display text-lg sm:text-xl font-extrabold text-[#881347] tabular-nums">
                  {data.teamSummary.noturnaRecent}{' '}
                  {data.teamSummary.noturnaRecent === 1 ? 'pessoa' : 'pessoas'}
                </p>
              </div>
              <div className="flex flex-col justify-between gap-1.5 min-w-0 rounded-2xl border border-pink-100 bg-white p-3">
                <p className="font-bold text-[#5B1032] leading-snug">🎧 Stationhead</p>
                <p className="font-display text-lg sm:text-xl font-extrabold text-[#5B1032] tabular-nums">
                  {data.teamSummary.stationheadReady}{' '}
                  {data.teamSummary.stationheadReady === 1 ? 'pronto' : 'prontos'}
                </p>
              </div>
              <div className="flex flex-col justify-between gap-1.5 min-w-0 rounded-2xl border border-pink-100 bg-white p-3">
                <p className="font-bold text-[#5B1032] leading-snug">
                  {typeof formsTodayCount === 'number'
                    ? '📝 Forms oficiais hoje'
                    : '📱 Contas ativas hoje'}
                </p>
                <p className="font-display text-lg sm:text-xl font-extrabold text-[#DB2777] tabular-nums">
                  {typeof formsTodayCount === 'number'
                    ? `${formsTodayCount} ${formsTodayCount === 1 ? 'envio' : 'envios'}`
                    : `${data.teamSummary.accountsActiveToday} / ${data.teamSummary.totalRegisteredAccounts}`}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-pink-200 bg-pink-50/65 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#5B1032]">
                  <Laptop className="w-4 h-4 text-[#DB2777] shrink-0" />
                  Mural de Apoio PC / Notebook
                </p>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#881347] tabular-nums">
                  {pcHelpers.length} {pcHelpers.length === 1 ? 'voluntária' : 'voluntárias'}
                </span>
              </div>
              {pcHelpers.length === 0 ? (
                <p className="text-[11px] text-[#7A284B]">
                  Tem PC/notebook livre para ajudar a rodar contas de quem está pausando no celular?
                  Ative a opção no seu <strong>Perfil</strong>.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {pcHelpers.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs border border-pink-100"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#5B1032] truncate">{h.nickname}</p>
                        <p className="text-[10px] text-[#9D174D]/75 truncate">{h.handle_x}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-semibold text-[#881347]">
                        {h.pc_helper_hours}
                      </span>
                    </div>
                  ))}
                  <p className="text-[10px] text-[#7A284B]/85 leading-snug pt-0.5">
                    🔒 Combine sempre no privado e use senhas temporárias apenas em contas secundárias.
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-pink-200 bg-white p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-[#5B1032]">
                  💜 Famílias Spotify & Rondas
                </label>
                {data.member.family_slug && familyFilter !== data.member.family_slug && (
                  <button
                    type="button"
                    onClick={() => setFamilyFilter(data.member.family_slug || 'all')}
                    className="text-[10px] font-bold text-[#DB2777] underline"
                  >
                    Ir pra minha família
                  </button>
                )}
              </div>

              <select
                value={familyFilter}
                onChange={(e) => setFamilyFilter(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-pink-200 bg-pink-50/40 px-3 py-2 text-xs font-bold text-[#5B1032] outline-none focus:border-[#DB2777]"
              >
                <option value="all">Todas as famílias ({data.ranking.length})</option>
                {familiesList.map((fam) => {
                  const count = data.ranking.filter((m) => m.family_slug === fam.slug).length;
                  return (
                    <option key={fam.slug} value={fam.slug}>
                      {fam.name} ({count})
                    </option>
                  );
                })}
                <option value="none">
                  Sem família definida ({data.ranking.filter((m) => !m.family_slug).length})
                </option>
              </select>

              {selectedFamilyObj && (
                <div className="rounded-xl bg-pink-50/75 px-3 py-2 text-[11px] text-[#7A284B] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Capitã:{' '}
                    <strong>{selectedFamilyObj.captain_handle || 'A definir no /admin'}</strong>
                  </span>
                  {selectedFamilyObj.group_link && (
                    <a
                      href={selectedFamilyObj.group_link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-[#DB2777] underline"
                    >
                      Abrir grupo <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={copyRoundFeedback}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-pink-100 px-2.5 py-2 text-[11px] font-bold text-[#5B1032] active:scale-[0.98]"
                >
                  <Copy className="w-3.5 h-3.5 shrink-0" /> Feedback Ronda
                </button>
                <button
                  type="button"
                  onClick={copyFamilyMentions}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-pink-200 bg-white px-2.5 py-2 text-[11px] font-bold text-[#881347] active:scale-[0.98]"
                >
                  <Copy className="w-3.5 h-3.5 shrink-0" /> Copiar @s
                </button>
              </div>
            </div>

            <button
              onClick={copyWhatsAppSummary}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#5B1032] px-3 py-3 text-xs font-bold text-white text-center leading-tight active:scale-[0.99]"
            >
              <Copy className="w-4 h-4 shrink-0" /> Copiar resumo geral pro WhatsApp/Telegram
            </button>

            <div className="flex flex-wrap gap-2 text-[10px] font-semibold text-[#9D174D]/80">
              <span>☀️ Diurna</span>
              <span>🌙 Noturna</span>
              <span>🔔 Dinâmica</span>
              <span>📝 Forms</span>
              <span>🎧/💼/🆘/✈️ Status</span>
            </div>

            <div className="space-y-2 sm:max-h-[340px] sm:overflow-y-auto sm:pr-1">
              {filteredTeamMembers.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-pink-200 bg-white/70 p-4 text-center text-xs text-[#9D174D]/75">
                  Nenhuma integrante nessa família ainda.
                </p>
              ) : (
                filteredTeamMembers.map((m) => {
                  const hasDetailedFlags =
                    typeof m.diurna_today === 'boolean' ||
                    typeof m.noturna_today === 'boolean' ||
                    typeof m.dinamica_today === 'boolean';
                  const st = getStatusMeta(m.daily_status);
                  const famName = m.family_slug ? familyNameMap.get(m.family_slug)?.name : null;
                  const showWpp = Boolean(m.whatsapp_number) && canSeeWhatsappFor(m.family_slug);

                  return (
                    <div
                      key={m.id}
                      className="rounded-xl border border-pink-100 bg-white px-3 py-2.5 text-xs space-y-1.5 min-w-0"
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="min-w-0">
                          <p className="font-bold text-[#5B1032] truncate">
                            {m.nickname}{' '}
                            {m.has_stationhead && (
                              <span className="ml-1 rounded bg-pink-100 px-1.5 py-0.5 text-[10px] text-[#9D174D]">
                                SH
                              </span>
                            )}
                            {m.daily_status_updated_today && (
                              <span
                                title={st.label}
                                className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${st.pill}`}
                              >
                                {st.emoji} {st.short}
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-[#9D174D]/75 truncate">
                            {m.handle_x}
                            {m.telegram_handle ? ` • TG ${m.telegram_handle}` : ''} •{' '}
                            {m.accounts_count} {m.accounts_count === 1 ? 'conta' : 'contas'}
                          </p>
                        </div>

                        <div className="shrink-0 flex items-center gap-1">
                          {hasDetailedFlags && m.active_today ? (
                            <>
                              {m.diurna_today && (
                                <span
                                  title="Diurna enviada hoje"
                                  className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px]"
                                >
                                  ☀️
                                </span>
                              )}
                              {m.noturna_today && (
                                <span
                                  title="Noturna enviada"
                                  className="rounded-full bg-pink-100 px-1.5 py-0.5 text-[11px]"
                                >
                                  🌙
                                </span>
                              )}
                              {m.dinamica_today && (
                                <span
                                  title="Dinâmica enviada hoje"
                                  className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px]"
                                >
                                  🔔
                                </span>
                              )}
                              {m.sent_form_today && (
                                <span
                                  title="Enviou no formulário oficial hoje"
                                  className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[11px]"
                                >
                                  📝
                                </span>
                              )}
                            </>
                          ) : (
                            <span
                              className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                                m.active_today
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-pink-100 text-[#9D174D]'
                              }`}
                            >
                              {m.active_today ? 'On hoje' : 'Pendente'}
                            </span>
                          )}
                        </div>
                      </div>

                      {(famName || m.spotify_name || m.routine_note || showWpp) && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-pink-50 text-[10px] text-[#7A284B]">
                          {famName && (
                            <span className="rounded-full bg-pink-50 px-2 py-0.5 font-semibold text-[#881347]">
                              💜 {famName}
                            </span>
                          )}
                          {m.spotify_name && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800">
                              🎧 {m.spotify_name}
                            </span>
                          )}
                          {showWpp && m.whatsapp_number && (
                            <a
                              href={`https://wa.me/${m.whatsapp_number.length <= 11 ? `55${m.whatsapp_number}` : m.whatsapp_number}`}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-900 underline"
                            >
                              💬 WhatsApp
                            </a>
                          )}
                          {m.routine_note && (
                            <span className="w-full text-[#7A284B]/85 leading-snug">
                              🗓️ {m.routine_note}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {tab === 'perfil' && (
          <div className="space-y-5 min-w-0">
            <form onSubmit={handleSaveProfile} className="space-y-4 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#5B1032]">
                  Meu Perfil
                </h1>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="shrink-0 min-h-[36px] inline-flex items-center gap-1 px-2 text-xs font-bold text-rose-600"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sair
                </button>
              </div>

              <p className="text-xs font-bold text-[#DB2777] truncate">{data.member.handle_x}</p>

              <div className="min-w-0">
                <label className="text-xs font-bold text-[#881347]">Apelido</label>
                <input
                  value={profNick}
                  onChange={(e) => setProfNick(e.target.value)}
                  className="mt-1 w-full min-w-0 min-h-[46px] rounded-2xl border border-pink-200 bg-white px-3.5 py-2.5 text-base"
                />
              </div>

              <div className="min-w-0">
                <label className="text-xs font-bold text-[#881347]">
                  Minha Família Spotify (opcional)
                </label>
                <select
                  value={profFamily}
                  onChange={(e) => setProfFamily(e.target.value)}
                  className="mt-1 w-full min-w-0 min-h-[46px] rounded-2xl border border-pink-200 bg-white px-3.5 py-2.5 text-sm text-[#5B1032]"
                >
                  <option value="">Ainda sem família definida</option>
                  {familiesList.map((fam) => (
                    <option key={fam.slug} value={fam.slug}>
                      💜 {fam.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5 min-w-0">
                <div className="min-w-0">
                  <label className="text-xs font-bold text-[#881347]">Contas Spotify</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={20}
                    value={profAccounts}
                    onChange={(e) => setProfAccounts(e.target.value)}
                    className="mt-1 w-full min-w-0 min-h-[46px] rounded-2xl border border-pink-200 bg-white px-3.5 py-2.5 text-base"
                  />
                </div>
                <div className="min-w-0">
                  <label className="text-xs font-bold text-[#881347]">Meta min/dia</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={50000}
                    placeholder="Opcional"
                    value={profStreamGoal}
                    onChange={(e) => setProfStreamGoal(e.target.value)}
                    className="mt-1 w-full min-w-0 min-h-[46px] rounded-2xl border border-pink-200 bg-white px-3.5 py-2.5 text-base"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
                <div className="min-w-0">
                  <label className="text-xs font-bold text-[#881347]">
                    @ do Telegram (opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="@seutelegram"
                    value={profTelegram}
                    onChange={(e) => setProfTelegram(e.target.value)}
                    className="mt-1 w-full min-w-0 min-h-[46px] rounded-2xl border border-pink-200 bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="min-w-0">
                  <label className="text-xs font-bold text-[#881347]">
                    Nome no Spotify (opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Bea • V"
                    value={profSpotify}
                    onChange={(e) => setProfSpotify(e.target.value)}
                    className="mt-1 w-full min-w-0 min-h-[46px] rounded-2xl border border-pink-200 bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="min-w-0">
                <label className="text-xs font-bold text-[#881347]">
                  WhatsApp com DDD (opcional — visível só para Admin/Capitã)
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  placeholder="Ex: 81999998888"
                  value={profWhatsapp}
                  onChange={(e) => setProfWhatsapp(e.target.value)}
                  className="mt-1 w-full min-w-0 min-h-[46px] rounded-2xl border border-pink-200 bg-white px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="min-w-0">
                <label className="text-xs font-bold text-[#881347]">
                  Rotina / horários de stream (opcional)
                </label>
                <input
                  type="text"
                  maxLength={140}
                  placeholder="Ex: Consigo diurna à tarde e noturna no PC"
                  value={profRoutine}
                  onChange={(e) => setProfRoutine(e.target.value)}
                  className="mt-1 w-full min-w-0 min-h-[46px] rounded-2xl border border-pink-200 bg-white px-3.5 py-2.5 text-sm"
                />
              </div>

              <label className="flex items-center gap-3 rounded-2xl border border-pink-200 bg-pink-50/70 p-3.5 text-xs font-semibold text-[#5B1032] leading-snug">
                <input
                  type="checkbox"
                  checked={profSH}
                  onChange={(e) => setProfSH(e.target.checked)}
                  className="h-5 w-5 accent-[#DB2777] shrink-0"
                />
                Tenho conta ativa na Stationhead para dinâmicas surpresa
              </label>

              <div className="rounded-2xl border border-pink-200 bg-white p-3.5 space-y-2.5">
                <label className="flex items-center gap-3 text-xs font-semibold text-[#5B1032] leading-snug">
                  <input
                    type="checkbox"
                    checked={profPcHelper}
                    onChange={(e) => setProfPcHelper(e.target.checked)}
                    className="h-5 w-5 accent-[#DB2777] shrink-0"
                  />
                  💻 Posso ajudar a rodar conta de alguém no meu PC/Notebook
                </label>
                {profPcHelper && (
                  <input
                    type="text"
                    placeholder="Horários disponíveis (ex: 14h às 22h)"
                    value={profPcHours}
                    onChange={(e) => setProfPcHours(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-pink-200 bg-pink-50/40 px-3 py-2 text-sm text-[#5B1032]"
                  />
                )}
              </div>

              <button className="w-full min-h-[48px] rounded-2xl bg-[#5B1032] py-3 text-sm font-bold text-white active:scale-[0.99]">
                Salvar alterações
              </button>

              {data.member.role === 'admin' && (
                <Link
                  href="/admin"
                  className="min-h-[46px] flex items-center justify-center w-full rounded-2xl border border-[#881347] px-3 py-2.5 text-xs font-bold text-[#881347] text-center"
                >
                  Abrir Painel da Coordenação (/admin)
                </Link>
              )}
            </form>

            <CollectibleCardsSection
              checkins={data.myCheckins}
              daysComplete={data.meStats?.days_complete ?? 0}
              streak={data.meStats?.streak ?? 0}
              sininhos={data.meStats?.sininhos ?? 0}
              accountsCount={data.member.accounts_count || 1}
              hasStationhead={data.member.has_stationhead}
              nickname={data.member.nickname}
              handleX={data.member.handle_x}
            />
          </div>
        )}
      </main>

      <nav className="fixed bottom-safe left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md z-40 rounded-[28px] bg-[#5B1032] p-1.5 shadow-2xl shadow-pink-950/35">
        <div className="grid grid-cols-5 gap-1">
          {(
            [
              ['inicio', 'Início', Home],
              ['checkin', 'Check-in', CheckCircle2],
              ['ranking', 'Ranking', Trophy],
              ['team', 'Team', Users],
              ['perfil', 'Perfil', Star],
            ] as const
          ).map(([id, label, Icon]) => {
            const active = tab === id;
            return (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`min-h-[48px] min-w-0 flex flex-col items-center justify-center gap-0.5 rounded-[22px] px-0.5 py-1.5 text-[10px] sm:text-[11px] font-bold active:scale-95 transition ${
                  active ? 'bg-[#FFF0F5] text-[#5B1032] shadow-sm' : 'text-pink-100/85'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate max-w-full">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <QuickGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />

      {modalDay && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#3B0720]/55 p-0 sm:p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveCheckin}
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white px-5 pt-3 pb-sheet-safe sm:p-5 space-y-4 shadow-2xl border-t sm:border border-pink-200"
          >
            <div className="mx-auto h-1.5 w-12 rounded-full bg-pink-200 sm:hidden" />

            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#DB2777]">
                  Registrar comprovante
                </p>
                <h3 className="font-display text-2xl font-extrabold text-[#5B1032]">
                  Dia {formatDayMonth(modalDay)}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeDayModal}
                className="shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-pink-50 text-[#881347]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="rounded-xl bg-pink-50 px-3 py-2 text-[11px] leading-relaxed text-[#7A284B]">
              📌 <strong>Envie um período por vez:</strong> anexe o print, toque em confirmar e só
              depois abra o dia novamente para enviar o próximo período.
            </p>

            {modalDayInfo && (
              <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                {modalDayInfo.hasDiurna && (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-800">
                    ☀️ Diurna já enviada
                  </span>
                )}
                {modalDayInfo.hasNoturna && (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-800">
                    🌙 Noturna já enviada
                  </span>
                )}
                {modalDayInfo.hasDinamica && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-800">
                    🔔 Dinâmica registrada
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-3 gap-1.5 text-[11px] sm:text-xs font-bold">
              {(
                [
                  ['diurna', '☀️ Diurna'],
                  ['noturna', '🌙 Noturna'],
                  ['dinamica', '🚨 Dinâmica'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  type="button"
                  key={k}
                  onClick={() => {
                    setPeriod(k);
                    setModalError(null);
                  }}
                  className={`min-h-[44px] min-w-0 rounded-xl border px-1 py-2 active:scale-95 transition ${
                    period === k
                      ? 'border-[#DB2777] bg-pink-100 text-[#5B1032]'
                      : 'border-pink-100 text-[#9D174D]/75'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {period === 'noturna' && modalRefDay && prevModalDay && (
              <div className="rounded-2xl border border-pink-200 bg-pink-50/70 p-3 space-y-2">
                <p className="text-[11px] font-semibold text-[#7A284B]">
                  A noturna rodou na noite anterior? Escolha para qual dia contar:
                </p>
                <div
                  className={`grid gap-1.5 text-xs font-bold ${
                    canPickPrevModalDay ? 'grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {canPickPrevModalDay && (
                    <button
                      type="button"
                      onClick={() => setModalDay(prevModalDay)}
                      className={`min-h-[38px] rounded-xl border py-1.5 ${
                        modalDay === prevModalDay
                          ? 'border-[#5B1032] bg-[#5B1032] text-white'
                          : 'border-pink-200 bg-white text-[#881347]'
                      }`}
                    >
                      {isTodayModal ? 'Ontem' : 'Dia anterior'} ({formatDayMonth(prevModalDay)})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setModalDay(modalRefDay)}
                    className={`min-h-[38px] rounded-xl border py-1.5 ${
                      modalDay === modalRefDay
                        ? 'border-[#5B1032] bg-[#5B1032] text-white'
                        : 'border-pink-200 bg-white text-[#881347]'
                    }`}
                  >
                    {isTodayModal ? 'Hoje' : 'Dia selecionado'} ({formatDayMonth(modalRefDay)})
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 min-w-0">
              <div className="min-w-0">
                <label className="text-xs font-bold text-[#881347]">Qtd. Prints válidos</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={50}
                  value={printsCount}
                  onChange={(e) => setPrintsCount(e.target.value)}
                  className="mt-1 w-full min-w-0 min-h-[46px] rounded-xl border border-pink-200 px-3 py-2 text-base"
                />
              </div>
              <div className="min-w-0">
                <label className="text-xs font-bold text-[#881347]">Qtd. Contas usadas</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={20}
                  value={accountsUsed}
                  onChange={(e) => setAccountsUsed(e.target.value)}
                  className="mt-1 w-full min-w-0 min-h-[46px] rounded-xl border border-pink-200 px-3 py-2 text-base"
                />
              </div>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-pink-300 bg-pink-50/50 p-4 text-center active:bg-pink-100/60">
              <Upload className="w-5 h-5 text-[#DB2777]" />
              <span className="text-xs font-bold text-[#5B1032] break-all">
                {printFile ? printFile.name : 'Toque para anexar o print da galeria'}
              </span>
              <span className="text-[11px] text-[#9D174D]/70">
                Comprimido automaticamente e apagado após conferência
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  setPrintFile(e.target.files?.[0] ?? null);
                  setModalError(null);
                }}
              />
            </label>

            <label className="flex items-center gap-2.5 text-xs font-semibold text-[#5B1032] leading-snug">
              <input
                type="checkbox"
                checked={sentOfficial}
                onChange={(e) => setSentOfficial(e.target.checked)}
                className="h-5 w-5 accent-[#DB2777] shrink-0"
              />
              Já enviei também no formulário oficial de hoje
            </label>

            {modalError && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 leading-relaxed">
                ⚠️ {modalError}
              </div>
            )}

            <button
              disabled={submitting}
              className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#5B1032] py-3.5 text-sm font-bold text-white active:scale-[0.99] disabled:opacity-50"
            >
              <Flame className="w-4 h-4 shrink-0" />
              {submitting ? 'Comprimindo e salvando...' : 'Confirmar check-in 🩷'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}