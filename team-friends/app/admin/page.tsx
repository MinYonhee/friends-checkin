'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Copy, Radio, Trash2, Users, X } from 'lucide-react';

type AdminPayload = {
  config: {
    playlist_diurna_url: string;
    playlist_noturna_url: string;
    playlists_updated_at: string | null;
    official_form_url: string;
    score_friends: number;
    score_slow_dancing: number;
    score_updated_at: string | null;
    dynamic_active: boolean;
    dynamic_title: string;
    dynamic_url: string;
    dynamic_goal: number;
  };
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
  radar: Array<{
    id: string;
    handle_x: string;
    nickname: string;
    accounts_count: number;
    lastDate: string | null;
    daysIdle: number;
    status: 'ativo' | 'morno' | 'zerado';
  }>;
};

type SectionTab = 'all' | 'config' | 'queue' | 'radar';

export default function AdminPage() {
  const [data, setData] = useState<AdminPayload | null>(null);
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<SectionTab>('all');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState<AdminPayload['config'] | null>(null);

  const load = useCallback(async (p: number) => {
    const res = await fetch(`/api/admin?page=${p}`, { cache: 'no-store' });
    if (!res.ok) {
      setError('Acesso restrito ao admin do TEAM FRI(END)S.');
      return;
    }
    const json = await res.json();
    setData(json);
    setForm(json.config);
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
    if (res.ok) {
      setMsg('Configurações salvas 🩷');
      setTimeout(() => setMsg(''), 2500);
      load(page);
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
      setMsg(
        decision === 'approved'
          ? 'Aprovado e imagem removida do storage ✅'
          : 'Recusado e imagem removida'
      );
      setTimeout(() => setMsg(''), 2500);
      load(page);
    }
  }

  function copyInactiveList(status: 'morno' | 'zerado') {
    if (!data) return;
    const list = data.radar
      .filter((r) => r.status === status)
      .map((r) => `${r.handle_x} (${r.nickname})`)
      .join('\n');
    navigator.clipboard.writeText(list || 'Nenhum membro nessa faixa.');
    setMsg(`Lista de "${status}" copiada!`);
    setTimeout(() => setMsg(''), 2500);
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

  const mornos = data.radar.filter((r) => r.status === 'morno');
  const zerados = data.radar.filter((r) => r.status === 'zerado');

  const showConfig = tab === 'all' || tab === 'config';
  const showQueue = tab === 'all' || tab === 'queue';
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

        {/* Filtro rápido no mobile */}
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-white/85 p-1.5 border border-pink-100 sm:hidden">
          {(
            [
              { id: 'all', label: 'Ver tudo' },
              { id: 'config', label: 'Links & Placar' },
              { id: 'queue', label: `Prints (${data.pendingTotal})` },
              { id: 'radar', label: `Radar (${zerados.length + mornos.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[40px] w-full min-w-0 truncate rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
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

        {/* 1. Playlists, Placar e Dinâmica Surpresa */}
        {showConfig && (
          <section className="friends-card w-full min-w-0 rounded-[24px] sm:rounded-[26px] p-3.5 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0">
              <h2 className="font-display text-base sm:text-xl font-bold text-[#5B1032] inline-flex items-center gap-2 min-w-0">
                <Radio className="w-5 h-5 text-[#DB2777] shrink-0" />
                <span className="truncate">Links, Placar & Dinâmica</span>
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

              <div className="sm:col-span-2 min-w-0">
                <label className="block text-xs font-bold text-[#881347]">Formulário Oficial</label>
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

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:col-span-2 min-w-0">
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
                <div className="col-span-2 sm:col-span-1 min-w-0">
                  <label className="block text-xs font-bold text-[#881347] truncate">
                    Meta Prints Dinâmica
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

        {/* 3. Radar de Inativos */}
        {showRadar && (
          <section className="friends-card w-full min-w-0 rounded-[24px] sm:rounded-[26px] p-3.5 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0">
              <h2 className="font-display text-base sm:text-xl font-bold text-[#5B1032] inline-flex items-center gap-2 min-w-0">
                <Users className="w-5 h-5 text-[#DB2777] shrink-0" />
                <span className="truncate">Radar de Inativos</span>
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:max-h-64 sm:overflow-y-auto text-xs min-w-0">
              {[...zerados, ...mornos].map((m) => (
                <div
                  key={m.id}
                  className="w-full min-w-0 flex items-center justify-between gap-2 rounded-xl border border-pink-100 bg-white px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#5B1032] truncate">{m.nickname}</p>
                    <p className="text-[11px] text-[#9D174D]/75 truncate">
                      {m.handle_x} • {m.accounts_count} {m.accounts_count === 1 ? 'conta' : 'contas'}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      m.status === 'zerado'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {m.lastDate ? `Último: ${m.lastDate.slice(5)}` : 'Sem envio'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}