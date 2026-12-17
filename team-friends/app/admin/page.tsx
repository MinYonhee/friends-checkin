'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Copy,
  Megaphone,
  Radio,
  Search,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';

type FamilyRow = {
  slug: string;
  name: string;
  image_url: string | null;
  group_link: string | null;
  captain_handle: string | null;
  sort_order: number;
};

type AdminConfig = {
  playlist_diurna_url: string;
  playlist_noturna_url: string;
  playlist_curta_url: string;
  playlist_alternativa_url: string;
  playlists_updated_at: string | null;
  official_form_url: string;
  score_friends: number;
  score_slow_dancing: number;
  score_updated_at: string | null;
  dynamic_active: boolean;
  dynamic_title: string;
  dynamic_url: string;
  dynamic_goal: number;
  daily_notice: string;
  daily_stream_goal: number;
};

type RadarMember = {
  id: string;
  handle_x: string;
  nickname: string;
  accounts_count: number;
  is_active: boolean;
  family_slug?: string | null;
  telegram_handle?: string | null;
  lastDate: string | null;
  daysIdle: number;
  status: 'ativo' | 'morno' | 'zerado';
};

type AdminPayload = {
  config: Partial<AdminConfig>;
  families?: FamilyRow[];
  queue: Array<{
    id: string;
    checkin_date: string;
    period: string;
    prints_count: number;
    accounts_used: number;
    sent_official_form: boolean;
    signedUrl: string | null;
    members: { handle_x: string; nickname: string } | null;
  }>;
  pendingTotal: number;
  page: number;
  pageSize: number;
  dynamicPrints: number;
  radar: RadarMember[];
};

type SectionTab = 'all' | 'config' | 'queue' | 'families' | 'radar';
type RadarFilter = 'inactive' | 'active' | 'disabled';

export default function AdminPage() {
  const [data, setData] = useState<AdminPayload | null>(null);
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<SectionTab>('all');
  const [radarFilter, setRadarFilter] = useState<RadarFilter>('inactive');
  const [memberSearch, setMemberSearch] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [savingFamily, setSavingFamily] = useState<string | null>(null);
  const [togglingMember, setTogglingMember] = useState<string | null>(null);

  const [form, setForm] = useState<AdminConfig | null>(null);
  const [familyDrafts, setFamilyDrafts] = useState<
    Record<string, { captain_handle: string; group_link: string }>
  >({});

  const flashMsg = (text: string) => {
    setMsg(text);
    setTimeout(() => setMsg(''), 3000);
  };

  const load = useCallback(async (p: number) => {
    const res = await fetch(`/api/admin?page=${p}`, { cache: 'no-store' });
    if (!res.ok) {
      setError('Acesso restrito ao admin do TEAM FRI(END)S.');
      return;
    }
    const json: AdminPayload = await res.json();
    setData(json);

    const cfg = json.config ?? {};
    setForm({
      playlist_diurna_url: cfg.playlist_diurna_url ?? '',
      playlist_noturna_url: cfg.playlist_noturna_url ?? '',
      playlist_curta_url: cfg.playlist_curta_url ?? '',
      playlist_alternativa_url: cfg.playlist_alternativa_url ?? '',
      playlists_updated_at: cfg.playlists_updated_at ?? null,
      official_form_url: cfg.official_form_url ?? '',
      score_friends: cfg.score_friends ?? 0,
      score_slow_dancing: cfg.score_slow_dancing ?? 0,
      score_updated_at: cfg.score_updated_at ?? null,
      dynamic_active: Boolean(cfg.dynamic_active),
      dynamic_title: cfg.dynamic_title ?? 'Dinâmica Surpresa na Stationhead',
      dynamic_url: cfg.dynamic_url ?? '',
      dynamic_goal: cfg.dynamic_goal ?? 380,
      daily_notice: cfg.daily_notice ?? '',
      daily_stream_goal: cfg.daily_stream_goal ?? 5000,
    });

    const drafts: Record<string, { captain_handle: string; group_link: string }> = {};
    for (const fam of json.families ?? []) {
      drafts[fam.slug] = {
        captain_handle: fam.captain_handle ?? '',
        group_link: fam.group_link ?? '',
      };
    }
    setFamilyDrafts(drafts);
  }, []);

  useEffect(() => {
    load(page);
  }, [page, load]);

  async function saveConfig(extra?: {
    reset_dynamic_counter?: boolean;
    touch_score_time?: boolean;
  }) {
    if (!form) return;
    const res = await fetch('/api/admin', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, ...extra }),
    });
    const json = await res.json().catch(() => null);
    if (res.ok) {
      flashMsg('Configurações salvas 🩷');
      load(page);
    } else {
      flashMsg(json?.error || 'Erro ao salvar configurações.');
    }
  }

  async function saveFamily(slug: string, name: string) {
    const draft = familyDrafts[slug];
    if (!draft) return;
    setSavingFamily(slug);
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_family',
        slug,
        captain_handle: draft.captain_handle,
        group_link: draft.group_link,
      }),
    });
    const json = await res.json().catch(() => null);
    setSavingFamily(null);
    if (res.ok) {
      flashMsg(`Família ${name} atualizada 💜`);
      load(page);
    } else {
      flashMsg(json?.error || 'Erro ao salvar família.');
    }
  }

  async function toggleMemberActive(member: RadarMember) {
    const nextActive = !member.is_active;
    if (
      !nextActive &&
      !confirm(
        `Desativar ${member.nickname} (${member.handle_x})? O histórico de check-ins será mantido, mas o perfil sairá do ranking e do radar.`
      )
    ) {
      return;
    }

    setTogglingMember(member.id);
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'toggle_member_active',
        memberId: member.id,
        isActive: nextActive,
      }),
    });
    const json = await res.json().catch(() => null);
    setTogglingMember(null);
    if (res.ok) {
      flashMsg(
        nextActive
          ? `${member.nickname} reativada(o) no time ✅`
          : `${member.nickname} desativada(o) sem apagar histórico`
      );
      load(page);
    } else {
      flashMsg(json?.error || 'Não foi possível atualizar esse membro.');
    }
  }

  async function reviewPrint(checkinId: string, decision: 'approved' | 'rejected') {
    const reason =
      decision === 'rejected'
        ? prompt('Motivo rápido da recusa (ex: faltou horário):') || 'Print fora do padrão'
        : undefined;

    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checkinId, decision, reason }),
    });
    if (res.ok) {
      flashMsg(
        decision === 'approved'
          ? 'Aprovado e imagem removida do storage ✅'
          : 'Recusado e imagem removida'
      );
      load(page);
    }
  }

  const activeRadar = useMemo(
    () => (data?.radar ?? []).filter((r) => r.is_active !== false),
    [data]
  );
  const disabledRadar = useMemo(
    () => (data?.radar ?? []).filter((r) => r.is_active === false),
    [data]
  );

  const mornos = useMemo(
    () => activeRadar.filter((r) => r.status === 'morno'),
    [activeRadar]
  );
  const zerados = useMemo(
    () => activeRadar.filter((r) => r.status === 'zerado'),
    [activeRadar]
  );

  const visibleMembers = useMemo(() => {
    const base =
      radarFilter === 'inactive'
        ? [...zerados, ...mornos]
        : radarFilter === 'disabled'
          ? disabledRadar
          : activeRadar;

    const q = memberSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (m) =>
        m.nickname.toLowerCase().includes(q) ||
        m.handle_x.toLowerCase().includes(q) ||
        (m.telegram_handle ?? '').toLowerCase().includes(q)
    );
  }, [radarFilter, zerados, mornos, disabledRadar, activeRadar, memberSearch]);

  const familyNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const f of data?.families ?? []) map.set(f.slug, f.name);
    return map;
  }, [data]);

  function copyInactiveList(status: 'morno' | 'zerado') {
    const list = activeRadar
      .filter((r) => r.status === status)
      .map((r) => `${r.handle_x} (${r.nickname})`)
      .join('\n');
    navigator.clipboard.writeText(list || 'Nenhum membro ativo nessa faixa.');
    flashMsg(`Lista de "${status}" copiada!`);
  }

  if (error) {
    return (
      <div className="min-h-dvh w-full overflow-x-clip flex flex-col items-center justify-center p-5 text-center gap-3">
        <p className="font-bold text-sm text-[#881347]">{error}</p>
        <Link
          href="/"
          className="min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#5B1032] px-4 py-2.5 text-xs font-bold text-white"
        >
          Voltar para o app
        </Link>
      </div>
    );
  }

  if (!data || !form) {
    return (
      <div className="min-h-dvh w-full overflow-x-clip flex items-center justify-center text-sm px-4">
        Carregando /admin...
      </div>
    );
  }

  const families = data.families ?? [];
  const showConfig = tab === 'all' || tab === 'config';
  const showQueue = tab === 'all' || tab === 'queue';
  const showFamilies = tab === 'all' || tab === 'families';
  const showRadar = tab === 'all' || tab === 'radar';

  return (
    <div className="min-h-dvh w-full overflow-x-clip">
      <div className="w-full max-w-3xl mx-auto px-3 sm:px-4 pt-4 pb-28 space-y-4 sm:space-y-5 min-w-0">
        {/* Topo */}
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <Link
            href="/"
            className="shrink-0 min-h-[42px] inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#5B1032] shadow-sm"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" /> Voltar
          </Link>
          <h1 className="font-display text-base sm:text-2xl font-extrabold text-[#5B1032] truncate text-right min-w-0">
            Coordenação FRI(END)S
          </h1>
        </div>

        {/* Filtro rápido */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 rounded-2xl bg-white/85 p-1.5 border border-pink-100">
          {(
            [
              { id: 'all', label: 'Ver tudo' },
              { id: 'config', label: 'Config & Recado' },
              { id: 'queue', label: `Prints (${data.pendingTotal})` },
              { id: 'families', label: `Famílias (${families.length})` },
              { id: 'radar', label: `Membros (${activeRadar.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[40px] w-full min-w-0 truncate rounded-xl px-2 py-1.5 text-xs font-bold transition ${
                tab === item.id
                  ? 'bg-[#5B1032] text-white'
                  : 'text-[#881347] hover:bg-pink-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {msg && (
          <div className="w-full min-w-0 rounded-2xl bg-[#5B1032] px-4 py-3 text-xs font-bold text-pink-50 break-words">
            {msg}
          </div>
        )}

        {/* 1. Playlists, Recado do Dia, Meta de Minutos, Placar e Dinâmica */}
        {showConfig && (
          <section className="friends-card w-full min-w-0 rounded-[24px] sm:rounded-[26px] p-3.5 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0">
              <h2 className="font-display text-base sm:text-xl font-bold text-[#5B1032] inline-flex items-center gap-2 min-w-0">
                <Radio className="w-5 h-5 text-[#DB2777] shrink-0" />
                <span className="truncate">Recado, Playlists, Metas & Dinâmica</span>
              </h2>
              <label className="min-h-[42px] max-w-full inline-flex items-center gap-2 rounded-full bg-pink-100 px-3.5 py-2 text-xs font-bold text-[#881347] self-start sm:self-auto cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.dynamic_active}
                  onChange={(e) => setForm({ ...form, dynamic_active: e.target.checked })}
                  className="h-4 w-4 shrink-0 accent-[#DB2777]"
                />
                <span className="truncate">
                  Dinâmica ATIVA ({data.dynamicPrints}/{form.dynamic_goal})
                </span>
              </label>
            </div>

            {/* Recado do Dia */}
            <div className="rounded-2xl border border-pink-200 bg-pink-50/50 p-3 space-y-1.5 min-w-0">
              <label className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#881347]">
                <Megaphone className="w-4 h-4 text-[#DB2777] shrink-0" />
                Recado do Dia (aparece fixo no topo do Início — deixe vazio para ocultar)
              </label>
              <textarea
                rows={3}
                maxLength={600}
                placeholder="Ex.: Hoje o foco é bater 5k de streams no Tae! Lembrem de subir o print da diurna até 19h."
                value={form.daily_notice}
                onChange={(e) => setForm({ ...form, daily_notice: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-pink-200 bg-white px-3 py-2 text-sm text-[#5B1032] outline-none focus:border-[#DB2777]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
              <div className="min-w-0">
                <label className="block text-xs font-bold text-[#881347]">Playlist Diurna</label>
                <input
                  type="url"
                  placeholder="Cole o link da playlist diurna"
                  value={form.playlist_diurna_url}
                  onChange={(e) => setForm({ ...form, playlist_diurna_url: e.target.value })}
                  className="mt-1 w-full min-w-0 min-h-[46px] rounded-xl border border-pink-200 bg-white px-3 py-2.5 text-base sm:text-sm"
                />
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-bold text-[#881347]">Playlist Noturna</label>
                <input
                  type="url"
                  placeholder="Cole o link da playlist noturna"
                  value={form.playlist_noturna_url}
                  onChange={(e) => setForm({ ...form, playlist_noturna_url: e.target.value })}
                  className="mt-1 w-full min-w-0 min-h-[46px] rounded-xl border border-pink-200 bg-white px-3 py-2.5 text-base sm:text-sm"
                />
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-bold text-[#881347]">
                  ⏱️ Playlist Curta (1h / intervalo)
                </label>
                <input
                  type="url"
                  placeholder="Link opcional da playlist curta"
                  value={form.playlist_curta_url}
                  onChange={(e) => setForm({ ...form, playlist_curta_url: e.target.value })}
                  className="mt-1 w-full min-w-0 min-h-[46px] rounded-xl border border-pink-200 bg-white px-3 py-2.5 text-base sm:text-sm"
                />
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-bold text-[#881347]">
                  🎶 Playlist Alternativa (KTHBR)
                </label>
                <input
                  type="url"
                  placeholder="Link opcional da playlist KTHBR"
                  value={form.playlist_alternativa_url}
                  onChange={(e) => setForm({ ...form, playlist_alternativa_url: e.target.value })}
                  className="mt-1 w-full min-w-0 min-h-[46px] rounded-xl border border-pink-200 bg-white px-3 py-2.5 text-base sm:text-sm"
                />
              </div>

              <div className="sm:col-span-2 min-w-0">
                <label className="block text-xs font-bold text-[#881347]">
                  Formulário Oficial (reserva)
                </label>
                <input
                  type="url"
                  placeholder="Cole o link do formulário"
                  value={form.official_form_url}
                  onChange={(e) => setForm({ ...form, official_form_url: e.target.value })}
                  className="mt-1 w-full min-w-0 min-h-[46px] rounded-xl border border-pink-200 bg-white px-3 py-2.5 text-base sm:text-sm"
                />
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-bold text-[#881347]">Título da Dinâmica</label>
                <input
                  placeholder="Ex.: Dinâmica Surpresa"
                  value={form.dynamic_title}
                  onChange={(e) => setForm({ ...form, dynamic_title: e.target.value })}
                  className="mt-1 w-full min-w-0 min-h-[46px] rounded-xl border border-pink-200 bg-white px-3 py-2.5 text-base sm:text-sm"
                />
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-bold text-[#881347]">
                  Link Stationhead / Dinâmica
                </label>
                <input
                  type="url"
                  placeholder="Cole o link da dinâmica"
                  value={form.dynamic_url}
                  onChange={(e) => setForm({ ...form, dynamic_url: e.target.value })}
                  className="mt-1 w-full min-w-0 min-h-[46px] rounded-xl border border-pink-200 bg-white px-3 py-2.5 text-base sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:col-span-2 min-w-0">
                <div className="min-w-0">
                  <label className="block text-xs font-bold text-[#881347] truncate">
                    Pts FRI(END)S
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={form.score_friends}
                    onChange={(e) => setForm({ ...form, score_friends: Number(e.target.value) })}
                    className="mt-1 w-full min-w-0 min-h-[44px] rounded-xl border border-pink-200 bg-white px-3 py-2 text-base sm:text-sm"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-xs font-bold text-[#881347] truncate">
                    Pts Slow Dancing
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={form.score_slow_dancing}
                    onChange={(e) =>
                      setForm({ ...form, score_slow_dancing: Number(e.target.value) })
                    }
                    className="mt-1 w-full min-w-0 min-h-[44px] rounded-xl border border-pink-200 bg-white px-3 py-2 text-base sm:text-sm"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-xs font-bold text-[#881347] truncate">
                    Meta Streams/Dia
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={100}
                    value={form.daily_stream_goal}
                    onChange={(e) =>
                      setForm({ ...form, daily_stream_goal: Number(e.target.value) })
                    }
                    className="mt-1 w-full min-w-0 min-h-[44px] rounded-xl border border-pink-200 bg-white px-3 py-2 text-base sm:text-sm"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-xs font-bold text-[#881347] truncate">
                    Meta Dinâmica
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={form.dynamic_goal}
                    onChange={(e) => setForm({ ...form, dynamic_goal: Number(e.target.value) })}
                    className="mt-1 w-full min-w-0 min-h-[44px] rounded-xl border border-pink-200 bg-white px-3 py-2 text-base sm:text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 min-w-0">
              <button
                type="button"
                onClick={() => saveConfig()}
                className="w-full min-w-0 min-h-[46px] rounded-xl bg-[#5B1032] px-4 py-2.5 text-xs font-bold text-white active:scale-[0.99]"
              >
                Salvar alterações
              </button>
              <button
                type="button"
                onClick={() => saveConfig({ touch_score_time: true })}
                className="w-full min-w-0 min-h-[46px] rounded-xl border border-pink-300 bg-pink-50 px-3 py-2.5 text-xs font-bold text-[#881347] active:scale-[0.99]"
              >
                Atualizar horário do placar
              </button>
              <button
                type="button"
                onClick={() => saveConfig({ reset_dynamic_counter: true })}
                className="w-full min-w-0 min-h-[46px] rounded-xl border border-pink-300 bg-white px-3 py-2.5 text-xs font-bold text-[#881347] active:scale-[0.99]"
              >
                Zerar contador da dinâmica
              </button>
            </div>
          </section>
        )}

        {/* 2. Fila de Prints */}
        {showQueue && (
          <section className="friends-card w-full min-w-0 rounded-[24px] sm:rounded-[26px] p-3.5 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
              <h2 className="font-display text-base sm:text-xl font-bold text-[#5B1032]">
                Conferência de Prints ({data.pendingTotal})
              </h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9D174D]">
                <Trash2 className="w-3.5 h-3.5 shrink-0" /> Apaga imagem ao validar
              </span>
            </div>

            {data.queue.length === 0 ? (
              <p className="text-xs text-[#9D174D]/80">Nenhum print pendente nesta página ✨</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
                {data.queue.map((item) => (
                  <div
                    key={item.id}
                    className="w-full min-w-0 rounded-2xl border border-pink-200 bg-white p-3.5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2 text-xs min-w-0">
                      <div className="min-w-0">
                        <p className="font-bold text-[#5B1032] truncate">
                          {item.members?.nickname}
                        </p>
                        <p className="text-[11px] text-[#9D174D] truncate">
                          {item.members?.handle_x}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-pink-100 px-2.5 py-1 text-[10px] font-bold uppercase text-[#881347]">
                        {item.period} • {item.checkin_date.slice(5)}
                      </span>
                    </div>

                    {item.signedUrl && (
                      <img
                        src={item.signedUrl}
                        alt="Print enviado"
                        loading="lazy"
                        className="w-full max-h-72 object-contain rounded-xl bg-pink-50 border border-pink-100"
                      />
                    )}

                    <p className="text-[11px] text-[#7A284B] break-words">
                      {item.prints_count} print(s) • {item.accounts_used}{' '}
                      {item.accounts_used === 1 ? 'conta' : 'contas'} •{' '}
                      {item.sent_official_form ? 'Forms oficial ✅' : 'Forms oficial pendente ⚠️'}
                    </p>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => reviewPrint(item.id, 'approved')}
                        className="min-h-[44px] w-full inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white active:scale-95"
                      >
                        <Check className="w-4 h-4 shrink-0" /> Aprovar
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewPrint(item.id, 'rejected')}
                        className="min-h-[44px] w-full inline-flex items-center justify-center gap-1 rounded-xl bg-rose-600 py-2 text-xs font-bold text-white active:scale-95"
                      >
                        <X className="w-4 h-4 shrink-0" /> Recusar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 text-xs pt-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="min-h-[42px] rounded-xl border border-pink-200 bg-white px-4 py-1.5 font-bold disabled:opacity-40"
              >
                Anterior
              </button>
              <span className="font-semibold">Página {page}</span>
              <button
                type="button"
                disabled={page * data.pageSize >= data.pendingTotal}
                onClick={() => setPage((p) => p + 1)}
                className="min-h-[42px] rounded-xl border border-pink-200 bg-white px-4 py-1.5 font-bold disabled:opacity-40"
              >
                Próxima
              </button>
            </div>
          </section>
        )}

        {/* 3. Gestão das 9 Famílias Spotify */}
        {showFamilies && (
          <section className="friends-card w-full min-w-0 rounded-[24px] sm:rounded-[26px] p-3.5 sm:p-5 space-y-3">
            <div>
              <h2 className="font-display text-base sm:text-xl font-bold text-[#5B1032]">
                💜 9 Famílias Spotify (Capitãs & Links)
              </h2>
              <p className="text-[11px] text-[#7A284B] mt-0.5">
                A capitã informada abaixo (com o @ do X) também consegue ver o WhatsApp opcional da
                própria família para fazer as rondas.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
              {families.map((fam) => {
                const draft = familyDrafts[fam.slug] ?? { captain_handle: '', group_link: '' };
                const memberCount = activeRadar.filter((m) => m.family_slug === fam.slug).length;
                return (
                  <div
                    key={fam.slug}
                    className="rounded-2xl border border-pink-200 bg-white p-3 space-y-2 min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-xs text-[#5B1032] truncate">💜 {fam.name}</p>
                      <span className="shrink-0 rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-bold text-[#881347] tabular-nums">
                        {memberCount} {memberCount === 1 ? 'membro' : 'membros'}
                      </span>
                    </div>

                    <input
                      type="text"
                      placeholder="@ do X da capitã"
                      value={draft.captain_handle}
                      onChange={(e) =>
                        setFamilyDrafts((prev) => ({
                          ...prev,
                          [fam.slug]: { ...draft, captain_handle: e.target.value },
                        }))
                      }
                      className="w-full min-h-[40px] rounded-xl border border-pink-200 bg-pink-50/30 px-3 py-1.5 text-xs text-[#5B1032]"
                    />

                    <input
                      type="url"
                      placeholder="Link do grupo WhatsApp/Telegram"
                      value={draft.group_link}
                      onChange={(e) =>
                        setFamilyDrafts((prev) => ({
                          ...prev,
                          [fam.slug]: { ...draft, group_link: e.target.value },
                        }))
                      }
                      className="w-full min-h-[40px] rounded-xl border border-pink-200 bg-pink-50/30 px-3 py-1.5 text-xs text-[#5B1032]"
                    />

                    <button
                      type="button"
                      disabled={savingFamily === fam.slug}
                      onClick={() => saveFamily(fam.slug, fam.name)}
                      className="w-full min-h-[38px] rounded-xl bg-[#5B1032] px-3 py-1.5 text-xs font-bold text-white active:scale-[0.98] disabled:opacity-50"
                    >
                      {savingFamily === fam.slug ? 'Salvando...' : 'Salvar família'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. Radar de Inativos & Gestão de Membros */}
        {showRadar && (
          <section className="friends-card w-full min-w-0 rounded-[24px] sm:rounded-[26px] p-3.5 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0">
              <h2 className="font-display text-base sm:text-xl font-bold text-[#5B1032] inline-flex items-center gap-2 min-w-0">
                <Users className="w-5 h-5 text-[#DB2777] shrink-0" />
                <span className="truncate">Radar & Gestão de Membros</span>
              </h2>
              <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => copyInactiveList('morno')}
                  className="min-h-[42px] w-full sm:w-auto inline-flex items-center justify-center gap-1 rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800"
                >
                  <Copy className="w-3.5 h-3.5 shrink-0" /> Mornos ({mornos.length})
                </button>
                <button
                  type="button"
                  onClick={() => copyInactiveList('zerado')}
                  className="min-h-[42px] w-full sm:w-auto inline-flex items-center justify-center gap-1 rounded-xl bg-rose-100 px-3 py-1.5 text-xs font-bold text-rose-800"
                >
                  <Copy className="w-3.5 h-3.5 shrink-0" /> Zerados ({zerados.length})
                </button>
              </div>
            </div>

            {/* Sub-filtros + busca */}
            <div className="flex flex-col sm:flex-row gap-2 min-w-0">
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-pink-100/70 p-1 text-[11px] font-bold flex-1">
                {(
                  [
                    ['inactive', `Inativos (${zerados.length + mornos.length})`],
                    ['active', `Ativos (${activeRadar.length})`],
                    ['disabled', `Desativados (${disabledRadar.length})`],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setRadarFilter(k)}
                    className={`min-h-[36px] rounded-lg px-2 py-1 truncate transition ${
                      radarFilter === k ? 'bg-[#5B1032] text-white' : 'text-[#881347]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <div className="relative sm:w-56">
                <Search className="w-4 h-4 text-[#9D174D]/60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Buscar @ ou apelido..."
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-pink-200 bg-white pl-9 pr-3 py-2 text-xs text-[#5B1032] outline-none focus:border-[#DB2777]"
                />
              </div>
            </div>

            {visibleMembers.length === 0 ? (
              <p className="text-xs text-[#9D174D]/75 py-2">
                Nenhum membro encontrado nesse filtro.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:max-h-96 sm:overflow-y-auto text-xs min-w-0">
                {visibleMembers.map((m) => {
                  const famName = m.family_slug ? familyNameMap.get(m.family_slug) : null;
                  return (
                    <div
                      key={m.id}
                      className={`w-full min-w-0 flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                        m.is_active === false
                          ? 'border-neutral-200 bg-neutral-50/80 opacity-85'
                          : 'border-pink-100 bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#5B1032] truncate">{m.nickname}</p>
                        <p className="text-[11px] text-[#9D174D]/75 truncate">
                          {m.handle_x} • {m.accounts_count}{' '}
                          {m.accounts_count === 1 ? 'conta' : 'contas'}
                        </p>
                        <div className="flex flex-wrap items-center gap-1 mt-1">
                          {famName && (
                            <span className="rounded-full bg-pink-50 px-2 py-0.5 text-[10px] font-semibold text-[#881347]">
                              💜 {famName}
                            </span>
                          )}
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              m.is_active === false
                                ? 'bg-neutral-200 text-neutral-700'
                                : m.status === 'ativo'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : m.status === 'zerado'
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {m.is_active === false
                              ? 'Desativado'
                              : m.lastDate
                                ? `Último: ${m.lastDate.slice(5)}`
                                : 'Sem envio'}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={togglingMember === m.id}
                        onClick={() => toggleMemberActive(m)}
                        title={m.is_active === false ? 'Reativar membro' : 'Desativar membro'}
                        className={`shrink-0 min-h-[36px] inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[10px] font-bold active:scale-95 transition disabled:opacity-50 ${
                          m.is_active === false
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {m.is_active === false ? (
                          <>
                            <UserCheck className="w-3.5 h-3.5 shrink-0" /> Reativar
                          </>
                        ) : (
                          <>
                            <UserX className="w-3.5 h-3.5 shrink-0" /> Desativar
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}