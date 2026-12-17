'use client';

import { useMemo, useState } from 'react';
import { Lock, Sparkles, X } from 'lucide-react';

export type CardCheckinItem = {
  checkin_date: string;
  period: 'diurna' | 'noturna' | 'dinamica';
  accounts_used: number;
};

export type CollectibleCard = {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  rarity: 'Comum' | 'Raro' | 'Épico' | 'Lendário';
  emoji: string;
  gradient: string;
  requirement: string;
  unlocked: boolean;
  progressText: string;
};

type CardsInput = {
  checkins: CardCheckinItem[];
  daysComplete: number;
  streak: number;
  sininhos: number;
  accountsCount: number;
  hasStationhead: boolean;
};

export function computeCollectibleCards(input: CardsInput): CollectibleCard[] {
  const totalCheckins = input.checkins.length;
  const maxAccounts = Math.max(
    input.accountsCount || 1,
    ...input.checkins.map((c) => c.accounts_used || 1)
  );

  return [
    {
      id: 'first-checkin',
      code: '#01',
      title: 'Primeiro Play',
      subtitle: 'FRI(END)S Debut',
      rarity: 'Comum',
      emoji: '🩷',
      gradient: 'from-[#F472B6] via-[#EC4899] to-[#BE185D]',
      requirement: 'Envie seu 1º check-in no site',
      unlocked: totalCheckins >= 1,
      progressText: `${Math.min(1, totalCheckins)}/1 check-in`,
    },
    {
      id: 'day-complete',
      code: '#02',
      title: 'Sol & Lua',
      subtitle: 'Dia 100% Completo',
      rarity: 'Comum',
      emoji: '☀️',
      gradient: 'from-[#FB7185] via-[#DB2777] to-[#881347]',
      requirement: 'Complete 1 dia inteiro (Diurna + Noturna)',
      unlocked: input.daysComplete >= 1,
      progressText: `${Math.min(1, input.daysComplete)}/1 dia`,
    },
    {
      id: 'stationhead',
      code: '#03',
      title: 'Sinal Ligado',
      subtitle: 'Tropa da Stationhead',
      rarity: 'Comum',
      emoji: '🎧',
      gradient: 'from-[#C084FC] via-[#A855F7] to-[#7E22CE]',
      requirement: 'Ative a opção Stationhead no seu Perfil',
      unlocked: input.hasStationhead,
      progressText: input.hasStationhead ? 'Ativado' : 'Marque no Perfil',
    },
    {
      id: 'dynamic-bell',
      code: '#04',
      title: 'Alarme Surpresa',
      subtitle: 'Presença na Dinâmica',
      rarity: 'Raro',
      emoji: '🔔',
      gradient: 'from-[#FBBF24] via-[#F59E0B] to-[#B45309]',
      requirement: 'Participe de 1 Dinâmica Surpresa',
      unlocked: input.sininhos >= 1,
      progressText: `${Math.min(1, input.sininhos)}/1 sininho`,
    },
    {
      id: 'multi-accounts',
      code: '#05',
      title: 'Exército Rosa',
      subtitle: 'Modo Multi-Contas',
      rarity: 'Raro',
      emoji: '⚡',
      gradient: 'from-[#FB7185] via-[#E11D48] to-[#881337]',
      requirement: 'Rode playlists com 2 ou mais contas',
      unlocked: maxAccounts >= 2,
      progressText: `${maxAccounts}/2 contas`,
    },
    {
      id: 'streak-3',
      code: '#06',
      title: 'Chama Acesa',
      subtitle: 'Constância de Ouro',
      rarity: 'Épico',
      emoji: '🔥',
      gradient: 'from-[#F97316] via-[#EA580C] to-[#9A3412]',
      requirement: 'Alcance 3 dias seguidos de Streak',
      unlocked: input.streak >= 3,
      progressText: `${Math.min(3, input.streak)}/3 dias`,
    },
    {
      id: 'marathon-5',
      code: '#07',
      title: 'Soulmate do Tae',
      subtitle: 'Maratona FRI(END)S',
      rarity: 'Épico',
      emoji: '💌',
      gradient: 'from-[#EC4899] via-[#BE185D] to-[#5B1032]',
      requirement: 'Complete 5 dias inteiros no projeto',
      unlocked: input.daysComplete >= 5,
      progressText: `${Math.min(5, input.daysComplete)}/5 dias`,
    },
    {
      id: 'legend-10',
      code: '#08',
      title: 'Lenda FRI(END)S',
      subtitle: 'Edição Especial Dez/26',
      rarity: 'Lendário',
      emoji: '👑',
      gradient: 'from-[#FDE047] via-[#EC4899] to-[#5B1032]',
      requirement: 'Complete 10 dias inteiros no projeto',
      unlocked: input.daysComplete >= 10,
      progressText: `${Math.min(10, input.daysComplete)}/10 dias`,
    },
  ];
}

type Props = CardsInput & {
  nickname: string;
  handleX: string;
};

export function CollectibleCardsSection({
  checkins,
  daysComplete,
  streak,
  sininhos,
  accountsCount,
  hasStationhead,
  nickname,
  handleX,
}: Props) {
  const [selected, setSelected] = useState<CollectibleCard | null>(null);

  const cards = useMemo(
    () =>
      computeCollectibleCards({
        checkins,
        daysComplete,
        streak,
        sininhos,
        accountsCount,
        hasStationhead,
      }),
    [checkins, daysComplete, streak, sininhos, accountsCount, hasStationhead]
  );

  const unlockedCount = cards.filter((c) => c.unlocked).length;

  return (
    <section className="space-y-3 pt-2 border-t border-pink-200/80">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#DB2777]">
            <Sparkles className="w-3.5 h-3.5 shrink-0" /> Coleção Exclusiva
          </p>
          <h2 className="font-display text-lg font-extrabold text-[#5B1032]">
            Meus Cards FRI(END)S
          </h2>
        </div>
        <span className="shrink-0 rounded-full bg-pink-100 px-2.5 py-1 text-xs font-bold text-[#881347] tabular-nums">
          {unlockedCount}/{cards.length}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => setSelected(card)}
            className={`relative overflow-hidden rounded-2xl p-3 text-left transition active:scale-[0.98] ${
              card.unlocked
                ? `bg-gradient-to-br ${card.gradient} text-white shadow-md`
                : 'border-2 border-dashed border-pink-200 bg-pink-50/60 text-[#881347]/70'
            }`}
          >
            <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
              <span className="opacity-85">{card.code}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[9px] uppercase tracking-wide ${
                  card.unlocked ? 'bg-white/20 text-white' : 'bg-pink-100 text-[#9D174D]'
                }`}
              >
                {card.rarity}
              </span>
            </div>

            <div className="my-2.5 flex items-center justify-center">
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-2xl text-2xl ${
                  card.unlocked ? 'bg-white/20 backdrop-blur-sm' : 'bg-white/80 grayscale opacity-55'
                }`}
              >
                {card.unlocked ? card.emoji : <Lock className="w-4 h-4 text-pink-400" />}
              </span>
            </div>

            <p className="truncate font-display text-xs font-extrabold">{card.title}</p>
            <p
              className={`truncate text-[10px] mt-0.5 ${
                card.unlocked ? 'text-white/85' : 'text-[#9D174D]/75'
              }`}
            >
              {card.unlocked ? card.subtitle : card.progressText}
            </p>
          </button>
        ))}
      </div>

      {selected && (
        <div
          onClick={() => setSelected(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B0720]/65 p-5 backdrop-blur-sm"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xs space-y-3">
            <div
              className={`relative overflow-hidden rounded-[28px] p-5 shadow-2xl border-2 ${
                selected.unlocked
                  ? `bg-gradient-to-br ${selected.gradient} border-white/40 text-white`
                  : 'bg-white border-pink-200 text-[#5B1032]'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="tracking-wider opacity-90">
                  TEAM FRI(END)S • {selected.code}
                </span>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Fechar card"
                  className="rounded-full bg-black/15 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="my-7 flex flex-col items-center text-center">
                <div
                  className={`flex h-20 w-20 items-center justify-center rounded-3xl text-4xl shadow-inner ${
                    selected.unlocked ? 'bg-white/20 backdrop-blur-md' : 'bg-pink-50'
                  }`}
                >
                  {selected.unlocked ? selected.emoji : <Lock className="w-8 h-8 text-pink-400" />}
                </div>
                <span
                  className={`mt-3 rounded-full px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
                    selected.unlocked ? 'bg-white/20' : 'bg-pink-100 text-[#881347]'
                  }`}
                >
                  {selected.rarity}
                </span>
                <h3 className="mt-2 font-display text-2xl font-extrabold">{selected.title}</h3>
                <p className="text-xs opacity-85 mt-0.5">{selected.subtitle}</p>
              </div>

              <div
                className={`rounded-2xl p-3 text-center text-xs ${
                  selected.unlocked ? 'bg-black/20' : 'bg-pink-50 text-[#7A284B]'
                }`}
              >
                {selected.unlocked ? (
                  <>
                    <p className="font-bold">✨ Desbloqueado por {nickname}</p>
                    <p className="text-[11px] opacity-80">{handleX}</p>
                  </>
                ) : (
                  <>
                    <p className="font-bold">🔒 Como desbloquear:</p>
                    <p className="mt-0.5">{selected.requirement}</p>
                    <p className="mt-1 font-extrabold text-[#DB2777]">{selected.progressText}</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}