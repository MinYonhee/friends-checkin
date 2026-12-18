export type CardRarity = 'B' | 'A' | 'S' | 'R';

export type PhotocardDef = {
  id: string;
  number: number;
  name: string;
  era: string;
  edition: string;
  rarity: CardRarity;
  image: string;
};

export const RARITY_CONFIG: Record<
  CardRarity,
  {
    label: string;
    shortLabel: string;
    dropWeight: number;
    frameGradient: string;
    badgeBg: string;
    glowColor: string;
    holoIntensity: 'soft' | 'medium' | 'gold' | 'prism';
  }
> = {
  B: {
    label: 'Básico',
    shortLabel: 'B',
    dropWeight: 52,
    frameGradient: 'from-zinc-200 via-white to-pink-200',
    badgeBg: 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900',
    glowColor: 'rgba(244, 114, 182, 0.35)',
    holoIntensity: 'soft',
  },
  A: {
    label: 'Avançado',
    shortLabel: 'A',
    dropWeight: 30,
    frameGradient: 'from-sky-300 via-indigo-400 to-fuchsia-400',
    badgeBg: 'bg-gradient-to-br from-sky-400 to-indigo-600 text-white',
    glowColor: 'rgba(99, 102, 241, 0.55)',
    holoIntensity: 'medium',
  },
  S: {
    label: 'Super',
    shortLabel: 'S',
    dropWeight: 13,
    frameGradient: 'from-amber-200 via-yellow-400 to-amber-600',
    badgeBg: 'bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-600 text-[#451a03]',
    glowColor: 'rgba(245, 158, 11, 0.72)',
    holoIntensity: 'gold',
  },
  R: {
    label: 'Raro • Grail',
    shortLabel: 'R',
    dropWeight: 5,
    frameGradient: 'from-pink-400 via-amber-200 via-emerald-300 via-cyan-400 to-fuchsia-500',
    badgeBg: 'bg-gradient-to-br from-fuchsia-500 via-amber-300 to-cyan-400 text-[#3B0720]',
    glowColor: 'rgba(236, 72, 153, 0.9)',
    holoIntensity: 'prism',
  },
};

export const PHOTOCARDS_CATALOG: PhotocardDef[] = [
  // BÁSICOS (11) — Layover
  { id: 'pc-01', number: 1, name: 'Green Ver. • Moletom', era: 'Layover', edition: 'Álbum Regular', rarity: 'B', image: '/cards/pc-01.jpg' },
  { id: 'pc-02', number: 2, name: 'Green Ver. • Yeontan Couro', era: 'Layover', edition: 'Álbum Regular', rarity: 'B', image: '/cards/pc-02.jpg' },
  { id: 'pc-03', number: 3, name: 'Green Ver. • Yeontan Diesel', era: 'Layover', edition: 'Álbum Regular', rarity: 'B', image: '/cards/pc-03.jpg' },
  { id: 'pc-04', number: 4, name: 'Green Ver. • Margarida', era: 'Layover', edition: 'Álbum Regular', rarity: 'B', image: '/cards/pc-04.jpg' },
  { id: 'pc-05', number: 5, name: 'Blue Ver. • Perfil Floral', era: 'Layover', edition: 'Álbum Regular', rarity: 'B', image: '/cards/pc-05.jpg' },
  { id: 'pc-06', number: 6, name: 'Purple Ver. • Listrado', era: 'Layover', edition: 'Álbum Regular', rarity: 'B', image: '/cards/pc-06.jpg' },
  { id: 'pc-07', number: 7, name: 'Purple Ver. • Perfil Couro', era: 'Layover', edition: 'Álbum Regular', rarity: 'B', image: '/cards/pc-07.jpg' },
  { id: 'pc-08', number: 8, name: 'Purple Ver. • Moletom Oliva', era: 'Layover', edition: 'Álbum Regular', rarity: 'B', image: '/cards/pc-08.jpg' },
  { id: 'pc-09', number: 9, name: 'Purple Ver. • Ear Cuff', era: 'Layover', edition: 'Álbum Regular', rarity: 'B', image: '/cards/pc-09.jpg' },
  { id: 'pc-10', number: 10, name: 'Purple Ver. • Floral', era: 'Layover', edition: 'Álbum Regular', rarity: 'B', image: '/cards/pc-10.jpg' },
  { id: 'pc-11', number: 11, name: 'Weverse Albums Ver.', era: 'Layover', edition: 'Weverse Ver.', rarity: 'B', image: '/cards/pc-11.jpg' },

  // AVANÇADOS (8) — POBs, Lucky Draws e Sazonais
  { id: 'pc-12', number: 12, name: 'In The Soop 2', era: 'In The Soop', edition: 'Merch Oficial', rarity: 'A', image: '/cards/pc-12.jpg' },
  { id: 'pc-13', number: 13, name: 'PTD On Stage', era: 'PTD 2021', edition: 'Mini Photocard', rarity: 'A', image: '/cards/pc-13.jpg' },
  { id: 'pc-14', number: 14, name: 'Butter Lucky Draw', era: 'Butter', edition: 'Lucky Draw KR', rarity: 'A', image: '/cards/pc-14.jpg' },
  { id: 'pc-15', number: 15, name: 'Yeontan Parede Azul', era: 'Layover', edition: 'Lucky Draw', rarity: 'A', image: '/cards/pc-15.jpg' },
  { id: 'pc-16', number: 16, name: 'Powerstation Funk', era: 'Layover', edition: 'Powerstation LD', rarity: 'A', image: '/cards/pc-16.jpg' },
  { id: 'pc-17', number: 17, name: 'Bandana & Luva', era: 'ARIRANG', edition: 'Weverse Global R2 LD', rarity: 'A', image: '/cards/pc-17.jpg' },
  { id: 'pc-18', number: 18, name: 'NORMAL x Calvin Klein', era: 'ARIRANG', edition: 'Sleepwear Exclusive', rarity: 'A', image: '/cards/pc-18.jpg' },
  { id: 'pc-19', number: 19, name: 'Rockstar SG 2022', era: "Season's Greetings", edition: '2022 OOP', rarity: 'A', image: '/cards/pc-19.jpg' },

  // SUPER (5) — DVD/Blu-ray OOP e Eventos Presenciais
  { id: 'pc-20', number: 20, name: 'Memories of 2021', era: 'Memories 2021', edition: 'DVD Aleatório OOP', rarity: 'S', image: '/cards/pc-20.jpg' },
  { id: 'pc-21', number: 21, name: 'Tokyo Lucky Draw', era: 'ARIRANG Tour', edition: 'Presencial Tóquio', rarity: 'S', image: '/cards/pc-21.jpg' },
  { id: 'pc-22', number: 22, name: 'Goyang Pick-Up', era: 'ARIRANG Tour', edition: 'Weverse Estádio KR', rarity: 'S', image: '/cards/pc-22.jpg' },
  { id: 'pc-23', number: 23, name: 'Muster Sowoozoo', era: 'Sowoozoo 2021', edition: 'Blu-ray Aleatório OOP', rarity: 'S', image: '/cards/pc-23.jpg' },
  { id: 'pc-24', number: 24, name: 'MOTS ON:E Floral', era: 'MAP OF THE SOUL', edition: 'DVD Aleatório OOP', rarity: 'S', image: '/cards/pc-24.jpg' },

  // RAROS / GRAILS (3) — SanoK, Raffle e Festa Japan
  { id: 'pc-25', number: 25, name: 'Layover Broadcast', era: 'Layover', edition: 'SanoK Presencial KR', rarity: 'R', image: '/cards/pc-25.jpg' },
  { id: 'pc-26', number: 26, name: 'Weverse Raffle Event', era: 'ARIRANG', edition: 'Sorteio Fechado', rarity: 'R', image: '/cards/pc-26.jpg' },
  { id: 'pc-27', number: 27, name: 'FESTA 2026 Japan LD', era: 'FESTA 2026', edition: 'Weverse Japan Limitado', rarity: 'R', image: '/cards/pc-27.jpg' },
];

export function rollWeightedPhotocard(ownedIds: string[] = []): PhotocardDef {
  const totalWeight = Object.values(RARITY_CONFIG).reduce((acc, r) => acc + r.dropWeight, 0);
  let roll = Math.random() * totalWeight;
  let pickedRarity: CardRarity = 'B';

  for (const rarity of ['B', 'A', 'S', 'R'] as CardRarity[]) {
    roll -= RARITY_CONFIG[rarity].dropWeight;
    if (roll <= 0) {
      pickedRarity = rarity;
      break;
    }
  }

  const pool = PHOTOCARDS_CATALOG.filter((c) => c.rarity === pickedRarity);
  const missingInPool = pool.filter((c) => !ownedIds.includes(c.id));

  // 70% de prioridade para cards ainda não obtidos naquela raridade
  const source = missingInPool.length > 0 && Math.random() < 0.7 ? missingInPool : pool;
  return source[Math.floor(Math.random() * source.length)];
}