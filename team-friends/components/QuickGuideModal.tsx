'use client';

import { useState } from 'react';
import { BookOpen, X } from 'lucide-react';

type GuideTab = 'antipausa' | 'streams' | 'regras';

type Props = {
  open: boolean;
  onClose: () => void;
};

export function QuickGuideModal({ open, onClose }: Props) {
  const [guideTab, setGuideTab] = useState<GuideTab>('antipausa');

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#3B0720]/55 p-0 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white px-5 pt-3 pb-sheet-safe sm:p-5 space-y-4 shadow-2xl border-t sm:border border-pink-200">
        <div className="mx-auto h-1.5 w-12 rounded-full bg-pink-200 sm:hidden" />

        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#DB2777]">
              <BookOpen className="w-3.5 h-3.5 shrink-0" /> Guia Rápido FRI(END)S
            </p>
            <h3 className="font-display text-xl font-extrabold text-[#5B1032]">
              Anti-pausa, Streams & Regras
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar guia"
            className="shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-pink-50 text-[#881347]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-pink-100/80 p-1 text-xs font-bold">
          {(
            [
              ['antipausa', '🎧 Anti-pausa'],
              ['streams', '📊 Musicat'],
              ['regras', '📌 Regras'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setGuideTab(key)}
              className={`min-h-[38px] min-w-0 truncate rounded-xl px-1.5 py-2 transition ${
                guideTab === key ? 'bg-[#5B1032] text-white shadow' : 'text-[#881347]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {guideTab === 'antipausa' && (
          <div className="space-y-2.5 text-xs text-[#5B1032] leading-relaxed">
            <div className="rounded-2xl border border-pink-200 bg-pink-50/70 p-3">
              <p className="font-bold text-[#881347]">💻 Dica de ouro: use PC ou notebook</p>
              <p className="mt-1 text-[#7A284B]">
                No computador a playlist quase nunca pausa e não esquenta o celular. Se usar conta
                Free no PC e travar em um anúncio, basta fechar e abrir o Spotify de novo.
              </p>
            </div>

            <ul className="space-y-2 rounded-2xl border border-pink-100 bg-white p-3.5">
              <li>
                <strong>1. Não deixe a mesma conta em 2 aparelhos:</strong> deslogue (ou desinstale)
                do outro celular para evitar conflito de reprodução.
              </li>
              <li>
                <strong>2. Tire da economia de bateria:</strong> nas configurações do celular, vá em
                <em> Apps → Spotify → Bateria</em> e marque <strong>Sem restrições</strong>.
              </li>
              <li>
                <strong>3. Libere uso em segundo plano:</strong> ative dados e execução em segundo
                plano pro Spotify não encerrar com a tela apagada.
              </li>
              <li>
                <strong>4. Desligue a Reprodução Automática (Autoplay):</strong> no Spotify, vá em
                <em> Configurações → Reprodução</em> e desative o Autoplay.
              </li>
              <li>
                <strong>5. Limpe o cache e evite abrir vídeos/áudios:</strong> limpar o cache nas
                configurações do Spotify ajuda quando a memória está cheia.
              </li>
            </ul>
          </div>
        )}

        {guideTab === 'streams' && (
          <div className="space-y-2.5 text-xs text-[#5B1032] leading-relaxed">
            <div className="rounded-2xl border border-pink-200 bg-rose-50/70 p-3">
              <p className="font-bold text-[#881347]">
                🔎 Como ver seus streams do Taehyung hoje
              </p>
              <p className="mt-1 text-[#7A284B]">
                No app (stats.fm / Musicat), siga esse caminho e ajuste o filtro de data no
                calendário inferior para <strong>Hoje</strong>:
              </p>
              <p className="mt-2 rounded-xl bg-white px-3 py-2 font-bold text-[#5B1032] border border-pink-200 text-center">
                Artista → V → Mais → Álbuns → Grade → Hoje
              </p>
            </div>

            <div className="rounded-2xl border border-pink-100 bg-white p-3.5 space-y-2">
              <p className="font-bold text-[#881347]">⚠️ Os números parecem travados?</p>
              <p className="text-[#7A284B]">
                Vá nas <strong>Configurações</strong> do app de contagem e rode o{' '}
                <strong>diagnóstico / sincronização</strong> novamente para forçar a atualização das
                reproduções.
              </p>
              <p className="text-[#7A284B]">
                Lembre-se de somar as <strong>reproduções (streams)</strong> das músicas do Taehyung
                — não os minutos gerais da conta.
              </p>
            </div>
          </div>
        )}

        {guideTab === 'regras' && (
          <div className="space-y-2.5 text-xs text-[#5B1032] leading-relaxed">
            <div className="rounded-2xl border border-pink-200 bg-pink-50/70 p-3">
              <p className="font-bold text-[#881347]">🏆 O que conta para vencermos</p>
              <p className="mt-1 text-[#7A284B]">
                Streams válidos focados nas músicas do <strong>Taehyung</strong>, participação nas{' '}
                <strong>Dinâmicas Surpresa</strong> (14, 17, 20, 23 e 26/12 das 17h às 20h) e envio
                certinho dos comprovantes.
              </p>
            </div>

            <ul className="space-y-2 rounded-2xl border border-pink-100 bg-white p-3.5">
              <li>
                <strong>🚫 Nunca use loop/repetir:</strong> deixar música ou playlist no loop faz o
                Spotify filtrar seus streams.
              </li>
              <li>
                <strong>🎵 Intervalo mínimo:</strong> mantenha pelo menos{' '}
                <strong>2 faixas diferentes</strong> entre repetições da mesma música (as playlists
                do projeto já seguem isso).
              </li>
              <li>
                <strong>♾️ Limite diário:</strong> no contador geral não há limite de reproduções no
                dia (o teto de 20x por versão/dia vale apenas para charts).
              </li>
              <li>
                <strong>🔒 Regra de sigilo do time:</strong> evite postar prints dos nossos números
                e rankings na TL — compartilhe apenas no grupo interno.
              </li>
            </ul>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[46px] rounded-2xl bg-[#5B1032] py-3 text-xs font-bold text-white active:scale-[0.99]"
        >
          Entendi, bora dar stream 🩷
        </button>
      </div>
    </div>
  );
}