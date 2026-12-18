'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  Lock,
  PackageOpen,
  RotateCw,
  Scissors,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CardRarity,
  PHOTOCARDS_CATALOG,
  PhotocardDef,
  RARITY_CONFIG,
  rollWeightedPhotocard,
} from '@/lib/photocardsCatalog';

type CheckinLite = {
  id: string;
  checkin_date: string;
  period: 'diurna' | 'noturna' | 'dinamica';
};

export type CollectibleCardsProps = {
  checkins: CheckinLite[];
  daysComplete: number;
  streak: number;
  sininhos: number;
  accountsCount: number;
  hasStationhead: boolean;
  nickname: string;
  handleX: string;
};

type OwnedMap = Record<string, number>;

type LocalSaveState = {
  owned: OwnedMap;
  packsOpened: number;
};

function getStorageKey(handleX: string) {
  return `team_friends_binder_v1_${(handleX || 'anon').toLowerCase()}`;
}

export function computeCollectibleCards(input: {
  checkins: CheckinLite[];
  daysComplete: number;
  streak: number;
  sininhos: number;
  accountsCount: number;
  hasStationhead: boolean;
  handleX?: string;
}) {
  let owned: OwnedMap = {};
  if (typeof window !== 'undefined') {
    try {
      const keys = Object.keys(window.localStorage).filter((k) =>
        k.startsWith('team_friends_binder_v1_')
      );
      const key = input.handleX ? getStorageKey(input.handleX) : keys[0];
      if (key) {
        const raw = window.localStorage.getItem(key);
        if (raw) owned = (JSON.parse(raw) as LocalSaveState).owned ?? {};
      }
    } catch {
      owned = {};
    }
  }
  return PHOTOCARDS_CATALOG.map((card) => ({
    ...card,
    unlocked: Boolean(owned[card.id]),
  }));
}

function HoloPhotocard({
  card,
  interactive = true,
  size = 'md',
  count,
  isNew,
}: {
  card: PhotocardDef;
  interactive?: boolean;
  size?: 'sm' | 'md' | 'lg';
  count?: number;
  isNew?: boolean;
}) {
  const [imgError, setImgError] = useState(false);
  const [tilt, setTilt] = useState({
    rx: 0,
    ry: 0,
    mx: 50,
    my: 50,
    holoX: 50,
    holoY: 50,
    active: false,
  });
  const cfg = RARITY_CONFIG[card.rarity];
  const showHolo = size !== 'sm';
  const rarityKey = card.rarity.toLowerCase();

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!interactive || !showHolo) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const ry = (x - 0.5) * 28;
    const rx = (0.5 - y) * 28;
    setTilt({
      rx,
      ry,
      mx: Math.round(x * 100),
      my: Math.round(y * 100),
      holoX: Math.round(50 + (x - 0.5) * 95),
      holoY: Math.round(50 + (y - 0.5) * 95),
      active: true,
    });
  }

  function handlePointerLeave() {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50, holoX: 50, holoY: 50, active: false });
  }

  const padClass =
    size === 'sm'
      ? 'p-[3px] rounded-xl'
      : size === 'lg'
        ? 'p-[6px] rounded-[22px]'
        : 'p-[4px] rounded-2xl';
  const innerRadius =
    size === 'sm'
      ? 'rounded-[9px]'
      : size === 'lg'
        ? 'rounded-[17px]'
        : 'rounded-[13px]';

  const cardStyle = {
    transform:
      interactive && showHolo
        ? `perspective(950px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.active ? 1.03 : 1})`
        : undefined,
    boxShadow: showHolo
      ? `0 20px 44px -12px ${cfg.glowColor}, 0 0 0 1px rgba(255,255,255,0.28)`
      : undefined,
    '--mx': `${tilt.mx}%`,
    '--my': `${tilt.my}%`,
    '--holo-x': `${tilt.holoX}%`,
    '--holo-y': `${tilt.holoY}%`,
  } as React.CSSProperties;

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerUp={handlePointerLeave}
      style={cardStyle}
      className={`relative aspect-[55/85] w-full select-none bg-gradient-to-br ${cfg.frameGradient} ${
        showHolo && card.rarity === 'R' ? 'rarity-r-border' : ''
      } ${padClass} transition-transform duration-150 ease-out ${showHolo ? 'touch-none' : ''}`}
    >
      <div className={`relative h-full w-full overflow-hidden bg-[#2A0919] ${innerRadius}`}>
        {!imgError ? (
          <img
            src={card.image}
            alt={`Photocard #${String(card.number).padStart(2, '0')}`}
            draggable={false}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#5B1032] to-[#2A0919] p-2 text-center text-pink-100">
            <Sparkles className="h-5 w-5 text-pink-300 mb-1" />
            <p className="text-[10px] font-extrabold leading-tight">
              #{String(card.number).padStart(2, '0')}
            </p>
            <p className="text-[9px] text-pink-200/75 mt-0.5">{card.id}.jpg</p>
          </div>
        )}

        {showHolo && (
          <>
            <div
              data-active={tilt.active ? 'true' : 'false'}
              className={`pointer-events-none absolute inset-0 holo-interactive holo-foil-${rarityKey} transition-opacity duration-200`}
            />
            <div
              data-active={tilt.active ? 'true' : 'false'}
              className={`pointer-events-none absolute inset-0 holo-glare-${rarityKey} transition-opacity duration-200`}
            />
          </>
        )}

        <div
          className={`absolute top-1.5 left-1.5 flex items-center justify-center rounded-md font-display font-black shadow-md ring-1 ring-white/60 ${
            cfg.badgeBg
          } ${size === 'sm' ? 'h-5 w-5 text-[10px]' : size === 'lg' ? 'h-8 w-8 text-base' : 'h-6 w-6 text-xs'}`}
        >
          {cfg.shortLabel}
        </div>

        {isNew && (
          <span className="absolute top-1.5 right-1.5 rounded-full bg-[#DB2777] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow">
            NOVO!
          </span>
        )}
        {!isNew && count && count > 1 && (
          <span className="absolute top-1.5 right-1.5 rounded-full bg-[#5B1032]/90 px-1.5 py-0.5 text-[9px] font-bold text-pink-100 tabular-nums shadow">
            ×{count}
          </span>
        )}
      </div>
    </div>
  );
}

function PackOpeningModal({
  open,
  onClose,
  onPullCard,
  remainingPacks,
}: {
  open: boolean;
  onClose: () => void;
  onPullCard: () => Promise<{ card: PhotocardDef; isNew: boolean }>;
  remainingPacks: number;
}) {
  const [stage, setStage] = useState<'sealed' | 'burst' | 'reveal'>('sealed');
  const [tearProgress, setTearProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [pulled, setPulled] = useState<{ card: PhotocardDef; isNew: boolean } | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);
  const tearStripRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setStage('sealed');
      setTearProgress(0);
      setDragging(false);
      setPulled(null);
      setFlipped(false);
      setBusy(false);
    }
  }, [open]);

  if (!open) return null;

  function handleOpenNext() {
    if (remainingPacks <= 0) return;
    setStage('sealed');
    setTearProgress(0);
    setDragging(false);
    setPulled(null);
    setFlipped(false);
    setBusy(false);
  }

  async function completeTear() {
    if (busy || stage !== 'sealed') return;
    setBusy(true);
    setTearProgress(1);
    setDragging(false);

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.([25, 35, 65]);
    }

    const result = await onPullCard();
    setPulled(result);
    setStage('burst');

    setTimeout(() => {
      setStage('reveal');
      setTimeout(() => setFlipped(true), 240);
    }, 520);
  }

  function updateTearFromClientX(clientX: number) {
    const el = tearStripRef.current;
    if (!el || stage !== 'sealed') return;
    const rect = el.getBoundingClientRect();
    const raw = (clientX - rect.left) / rect.width;
    const clamped = Math.max(0, Math.min(1, raw));
    setTearProgress((prev) => {
      const next = Math.max(prev, clamped);
      if (next >= 0.76) {
        void completeTear();
      }
      return next;
    });
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (stage !== 'sealed') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateTearFromClientX(e.clientX);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging || stage !== 'sealed') return;
    updateTearFromClientX(e.clientX);
  }

  function handlePointerUp() {
    if (stage !== 'sealed') return;
    setDragging(false);
    if (tearProgress < 0.76) {
      setTearProgress(0);
    }
  }

  const rarityGlow = pulled ? RARITY_CONFIG[pulled.card.rarity].glowColor : 'rgba(219,39,119,0.6)';

  return (
    <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#230613]/92 p-4 backdrop-blur-md">
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-pink-100 active:scale-95"
      >
        <X className="h-5 w-5" />
      </button>

      {(stage === 'sealed' || stage === 'burst') && (
        <div className="flex flex-col items-center gap-5 w-full max-w-[290px]">
          <div className="text-center space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-pink-300">
              TEAM FRI(END)S • PACK V
            </p>
            <h3 className="font-display text-xl font-extrabold text-white">
              {stage === 'burst' ? 'Abrindo...' : 'Passe o dedo para rasgar ✂️'}
            </h3>
          </div>

          <div
            className={`relative w-[240px] select-none ${
              stage === 'sealed' && !dragging ? 'animate-pack-float' : ''
            }`}
          >
            {stage === 'burst' && (
              <div
                className="pointer-events-none absolute -inset-12 z-30 rounded-full animate-burst-flash"
                style={{
                  background: `radial-gradient(circle, #ffffff 0%, ${rarityGlow} 42%, transparent 72%)`,
                }}
              />
            )}

            <div
              style={{
                transform:
                  stage === 'burst'
                    ? 'translateY(-64px) rotate(-18deg) scale(0.95)'
                    : `translateY(${-tearProgress * 20}px) rotate(${-tearProgress * 10}deg)`,
                opacity: stage === 'burst' ? 0 : 1,
                transformOrigin: 'right bottom',
              }}
              className="relative z-20 h-12 w-full rounded-t-[18px] border border-pink-200/60 bg-gradient-to-r from-[#881347] via-[#DB2777] to-[#9D174D] shadow-lg transition-all duration-300"
            >
              <div
                className="h-3.5 w-full rounded-t-[18px] opacity-35"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, #fff 0px, #fff 2px, transparent 2px, transparent 6px)',
                }}
              />
              <p className="mt-1.5 text-center text-[9px] font-black uppercase tracking-[0.25em] text-pink-100/90">
                ★ COLLECTIBLE PHOTOCARD ★
              </p>
            </div>

            <div
              ref={tearStripRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative z-30 -my-3 flex h-11 w-full cursor-grab items-center px-2 touch-none active:cursor-grabbing"
            >
              <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/25">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-pink-200 via-amber-200 to-white shadow-[0_0_16px_#fff]"
                  style={{ width: `${Math.round(tearProgress * 100)}%` }}
                />
              </div>

              <div
                style={{ left: `calc(${Math.round(tearProgress * 100)}% - 14px)` }}
                className={`pointer-events-none absolute flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#881347] shadow-lg ${
                  !dragging && tearProgress === 0 ? 'animate-swipe-hint' : ''
                }`}
              >
                <Scissors className="h-3.5 w-3.5" />
              </div>
            </div>

            <div
              className={`relative z-10 h-[310px] w-full overflow-hidden rounded-b-[20px] border border-pink-200/50 bg-gradient-to-br from-[#5B1032] via-[#9D174D] to-[#4A0825] p-5 text-center shadow-2xl transition-transform duration-300 ${
                stage === 'burst' ? 'translate-y-4 scale-95 opacity-0' : ''
              }`}
            >
              <div className="pointer-events-none absolute inset-0 pack-foil-shine" />

              <div className="relative z-10 flex h-full flex-col items-center justify-between border border-pink-200/30 rounded-2xl p-4">
                <span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-pink-100">
                  V • Kim Taehyung
                </span>

                <div className="space-y-1.5">
                  <p className="font-display text-3xl font-black tracking-tight text-white drop-shadow">
                    FRI<span className="text-pink-300">(END)</span>S
                  </p>
                  <p className="text-[11px] font-semibold text-pink-100/85">
                    Binder Oficial • {PHOTOCARDS_CATALOG.length} Cards
                  </p>
                  <div className="mt-2 flex items-center justify-center gap-1 text-[9px] font-black">
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 text-slate-900">B</span>
                    <span className="rounded bg-indigo-500 px-1.5 py-0.5 text-white">A</span>
                    <span className="rounded bg-amber-400 px-1.5 py-0.5 text-amber-950">S</span>
                    <span className="rounded bg-gradient-to-r from-pink-400 via-amber-200 to-cyan-300 px-1.5 py-0.5 text-[#3B0720]">
                      R
                    </span>
                  </div>
                </div>

                <p className="text-[10px] font-medium text-pink-200/75">
                  1 Photocard Aleatório
                </p>
              </div>
            </div>
          </div>

          {stage === 'sealed' && (
            <button
              type="button"
              onClick={() => void completeTear()}
              className="text-[11px] font-semibold text-pink-200/75 underline underline-offset-4"
            >
              Ou toque aqui para abrir direto
            </button>
          )}
        </div>
      )}

      {stage === 'reveal' && pulled && (
        <div className="flex w-full max-w-[280px] flex-col items-center gap-4">
          <div className="text-center space-y-1">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider shadow ${
                RARITY_CONFIG[pulled.card.rarity].badgeBg
              }`}
            >
              <Sparkles className="h-3 w-3" />
              {RARITY_CONFIG[pulled.card.rarity].label}
            </span>
            <p className="text-xs font-semibold text-pink-100/90">
              {pulled.isNew ? '✨ Novo card adicionado ao seu binder!' : 'Card repetido (+1 na coleção)'}
            </p>
          </div>

          <div
            onClick={() => setFlipped(true)}
            className="perspective-1000 w-[236px] cursor-pointer"
          >
            <div
              className={`relative aspect-[55/85] w-full preserve-3d transition-transform duration-700 ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-[22px] border-2 border-pink-300/70 bg-gradient-to-br from-[#5B1032] via-[#881347] to-[#3B0720] p-6 text-center shadow-2xl">
                <p className="font-display text-2xl font-black text-pink-100">
                  FRI<span className="text-pink-300">(END)</span>S
                </p>
                <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.2em] text-pink-200/80">
                  Toque para virar
                </p>
              </div>

              <div className="backface-hidden rotate-y-180 absolute inset-0">
                <HoloPhotocard
                  card={pulled.card}
                  size="lg"
                  isNew={pulled.isNew}
                  interactive
                />
              </div>
            </div>
          </div>

          <p className="text-[11px] text-pink-200/75 text-center">
            Passe o dedo sobre o card para ver o brilho holográfico ✨
          </p>

          <div className="flex w-full flex-col gap-2">
            {remainingPacks > 0 && (
              <button
                type="button"
                onClick={handleOpenNext}
                className="w-full min-h-[46px] rounded-2xl bg-[#DB2777] py-3 text-sm font-extrabold text-white shadow-lg active:scale-[0.98]"
              >
                Abrir próximo pacote ({remainingPacks}) ✨
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] rounded-2xl bg-white py-2.5 text-sm font-extrabold text-[#5B1032] shadow-lg active:scale-[0.98]"
            >
              {remainingPacks > 0 ? 'Guardar e voltar pro Binder' : 'Guardar no Binder 🩷'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function CollectibleCardsSection({
  checkins,
  daysComplete,
  sininhos,
  handleX,
}: CollectibleCardsProps) {
  const [owned, setOwned] = useState<OwnedMap>({});
  const [packsOpened, setPacksOpened] = useState(0);
  const [page, setPage] = useState(0);
  const [rarityFilter, setRarityFilter] = useState<'ALL' | CardRarity>('ALL');
  const [packModalOpen, setPackModalOpen] = useState(false);
  const [inspectCard, setInspectCard] = useState<PhotocardDef | null>(null);

  useEffect(() => {
    let active = true;
    const key = getStorageKey(handleX);

    async function load() {
      try {
        const res = await fetch('/api/cards', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (active && json && typeof json.owned === 'object') {
            setOwned(json.owned);
            setPacksOpened(Number(json.packsOpened) || 0);
            window.localStorage.setItem(
              key,
              JSON.stringify({ owned: json.owned, packsOpened: Number(json.packsOpened) || 0 })
            );
            return;
          }
        }
      } catch {
        // fallback para localStorage
      }

      try {
        const raw = window.localStorage.getItem(key);
        if (raw && active) {
          const parsed = JSON.parse(raw) as LocalSaveState;
          setOwned(parsed.owned ?? {});
          setPacksOpened(parsed.packsOpened ?? 0);
        }
      } catch {
        // ignora erro de parse
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [handleX]);

  const totalPacksEarned = 1 + checkins.length + daysComplete + sininhos;
  const availablePacks = Math.max(0, totalPacksEarned - packsOpened);
  const totalPages = Math.max(1, Math.ceil(PHOTOCARDS_CATALOG.length / 9));

  const unlockedCount = useMemo(
    () => PHOTOCARDS_CATALOG.filter((c) => Boolean(owned[c.id])).length,
    [owned]
  );

  const isCollectionComplete = unlockedCount >= PHOTOCARDS_CATALOG.length;

  const visibleCards = useMemo(() => {
    if (rarityFilter !== 'ALL') {
      return PHOTOCARDS_CATALOG.filter((c) => c.rarity === rarityFilter);
    }
    const start = page * 9;
    return PHOTOCARDS_CATALOG.slice(start, start + 9);
  }, [page, rarityFilter]);

  async function handlePullCard(): Promise<{ card: PhotocardDef; isNew: boolean }> {
    const key = getStorageKey(handleX);

    try {
      const res = await fetch('/api/cards', { method: 'POST' });
      if (res.ok) {
        const json = await res.json();
        const card = PHOTOCARDS_CATALOG.find((c) => c.id === json.cardId);
        if (card) {
          const nextOwned = (json.owned ?? { ...owned, [card.id]: (owned[card.id] || 0) + 1 }) as OwnedMap;
          const nextOpened = typeof json.packsOpened === 'number' ? json.packsOpened : packsOpened + 1;
          setOwned(nextOwned);
          setPacksOpened(nextOpened);
          window.localStorage.setItem(key, JSON.stringify({ owned: nextOwned, packsOpened: nextOpened }));
          return { card, isNew: Boolean(json.isNew) };
        }
      }
    } catch {
      // fallback local
    }

    const ownedIds = Object.keys(owned).filter((id) => owned[id] > 0);
    const card = rollWeightedPhotocard(ownedIds) ?? PHOTOCARDS_CATALOG[0];
    const isNew = !owned[card.id];
    const nextOwned = { ...owned, [card.id]: (owned[card.id] || 0) + 1 };
    const nextOpened = packsOpened + 1;

    setOwned(nextOwned);
    setPacksOpened(nextOpened);
    try {
      window.localStorage.setItem(key, JSON.stringify({ owned: nextOwned, packsOpened: nextOpened }));
    } catch {
      // ignora quota
    }
    return { card, isNew };
  }

  return (
    <section className="space-y-3.5 border-t border-pink-200/80 pt-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-widest text-[#DB2777]">
            <Layers className="h-3 w-3" /> Binder Digital • V
          </p>
          <h2 className="font-display text-xl font-extrabold text-[#5B1032]">
            Minha Coleção
          </h2>
        </div>
        <span className="rounded-full bg-pink-100 px-3 py-1 text-xs font-extrabold text-[#881347] tabular-nums">
          {unlockedCount} / {PHOTOCARDS_CATALOG.length}
        </span>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-pink-200 bg-gradient-to-r from-[#5B1032] via-[#881347] to-[#BE185D] p-3.5 text-white shadow-md">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-pink-200">
              Pacotes disponíveis
            </p>
            <p className="font-display text-lg font-extrabold leading-tight tabular-nums">
              {availablePacks} {availablePacks === 1 ? 'pacote para abrir' : 'pacotes para abrir'}
            </p>
            <p className="text-[10px] text-pink-100/80 mt-0.5">
              {isCollectionComplete
                ? 'Coleção completa! Seus pacotes extras ficam guardados pro próximo lote ✨'
                : 'Ganhe pacotes fazendo check-ins, dias completos e dinâmicas.'}
            </p>
          </div>
          <button
            type="button"
            disabled={availablePacks === 0 || isCollectionComplete}
            onClick={() => setPackModalOpen(true)}
            className="shrink-0 min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-black text-[#5B1032] shadow active:scale-95 transition disabled:opacity-45"
          >
            <PackageOpen className="h-4 w-4 text-[#DB2777]" />
            {isCollectionComplete ? 'Completo' : 'Abrir'}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-[11px] font-bold">
        {(['ALL', 'B', 'A', 'S', 'R'] as const).map((key) => {
          const active = rarityFilter === key;
          const totalInGroup =
            key === 'ALL'
              ? PHOTOCARDS_CATALOG.length
              : PHOTOCARDS_CATALOG.filter((c) => c.rarity === key).length;
          const ownedInGroup =
            key === 'ALL'
              ? unlockedCount
              : PHOTOCARDS_CATALOG.filter((c) => c.rarity === key && owned[c.id]).length;

          return (
            <button
              key={key}
              type="button"
              onClick={() => setRarityFilter(key)}
              className={`shrink-0 rounded-full px-2.5 py-1 transition tabular-nums ${
                active
                  ? 'bg-[#5B1032] text-white shadow-sm'
                  : 'border border-pink-200 bg-white text-[#881347]'
              }`}
            >
              {key === 'ALL' ? 'Binder 3×3' : `${key} (${ownedInGroup}/${totalInGroup})`}
            </button>
          );
        })}
      </div>

      <div className="rounded-[24px] border border-pink-200/90 bg-gradient-to-b from-pink-50/90 to-rose-50/70 p-2.5 shadow-inner">
        <div className="grid grid-cols-3 gap-2">
          {visibleCards.map((card) => {
            const count = owned[card.id] || 0;
            const unlocked = count > 0;

            if (!unlocked) {
              return (
                <div
                  key={card.id}
                  className="relative flex aspect-[55/85] flex-col items-center justify-center rounded-xl border border-dashed border-pink-300/80 bg-white/65 p-1.5 text-center"
                >
                  <span
                    className={`absolute top-1.5 left-1.5 flex h-4 w-4 items-center justify-center rounded text-[9px] font-black opacity-75 ${
                      RARITY_CONFIG[card.rarity].badgeBg
                    }`}
                  >
                    {card.rarity}
                  </span>
                  <Lock className="h-4 w-4 text-pink-300 mb-1" />
                  <span className="text-[10px] font-bold text-[#9D174D]/45 tabular-nums">
                    #{String(card.number).padStart(2, '0')}
                  </span>
                </div>
              );
            }

            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setInspectCard(card)}
                className="text-left active:scale-[0.97] transition"
              >
                <HoloPhotocard card={card} size="sm" count={count} interactive={false} />
              </button>
            );
          })}
        </div>

        {rarityFilter === 'ALL' && (
          <div className="mt-3 flex items-center justify-between px-1">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-white px-2.5 py-1 text-[11px] font-bold text-[#881347] border border-pink-200 disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Ant.
            </button>
            <span className="text-[11px] font-extrabold text-[#5B1032] tabular-nums">
              Página {page + 1} de {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-white px-2.5 py-1 text-[11px] font-bold text-[#881347] border border-pink-200 disabled:opacity-35"
            >
              Próx. <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <PackOpeningModal
        open={packModalOpen}
        onClose={() => setPackModalOpen(false)}
        onPullCard={handlePullCard}
        remainingPacks={isCollectionComplete ? 0 : availablePacks}
      />

      {inspectCard && (
        <div
          onClick={() => setInspectCard(null)}
          className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#230613]/90 p-5 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-[280px] flex-col items-center gap-3.5"
          >
            <div className="flex w-full items-center justify-between text-pink-100">
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-black uppercase ${
                  RARITY_CONFIG[inspectCard.rarity].badgeBg
                }`}
              >
                {RARITY_CONFIG[inspectCard.rarity].label}
              </span>
              <button
                type="button"
                onClick={() => setInspectCard(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="w-[244px]">
              <HoloPhotocard
                card={inspectCard}
                size="lg"
                count={owned[inspectCard.id]}
                interactive
              />
            </div>

            <p className="inline-flex items-center gap-1.5 text-[11px] text-pink-200/80">
              <RotateCw className="h-3.5 w-3.5" /> Arraste o dedo no card para inclinar o brilho
            </p>
          </div>
        </div>
      )}
    </section>
  );
}