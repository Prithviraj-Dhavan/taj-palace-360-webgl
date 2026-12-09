import gsap from 'gsap';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';

gsap.registerPlugin(ScrollToPlugin);

export type ModalType = 'room' | 'dining' | 'facilities' | 'booking';

export type SceneId =
  | 'exterior'
  | 'apollo-360'
  | 'entrance'
  | 'staircase-360'
  | 'suites'
  | 'dining'
  | 'finale';

export interface TourScene {
  id: SceneId;
  label: string;
  anchor: number;
  start: number;
  end: number;
  is360: boolean;
  panoId?: 'exterior360' | 'staircase360';
  panoLabel?: string;
  eyebrow: string | null;
  title: string | null;
  subtitle: string | null;
  align: 'center' | 'left' | 'right';
  infoType?: ModalType;
  ctaLabel?: string;
  secondaryInfoType?: ModalType;
  secondaryCtaLabel?: string;
  isFinale?: boolean;
}

export interface PanoHotspot {
  id: string;
  u: number;
  v: number;
  title: string;
  detail: string;
  actionLabel?: string;
  targetProgress?: number;
  modalType?: ModalType;
  lookAtUv?: { u: number; v: number };
}

export interface PhotoLayerSpec {
  id:
    | 'heroExterior'
    | 'entranceHorses'
    | 'lobbyLounge'
    | 'nightJharokha'
    | 'gardenDining'
    | 'nightFacade';
  src: string;
  alt: string;
  priority?: boolean;
}

export interface PhotoFrameState {
  id: PhotoLayerSpec['id'];
  opacity: number;
  zoom: number;
  panX: number;
  panY: number;
}

export interface SceneEvalState {
  photos: PhotoFrameState[];
  exterior360Opacity: number;
  staircase360Opacity: number;
  activePano: 'exterior360' | 'staircase360' | null;
  baseYaw: number;
  basePitch: number;
  baseFov: number;
  isInteractive360: boolean;
}

export const ASSETS = {
  heroExterior: '/photos/hero-exterior.jpg',
  entranceHorses: '/assets/aistudio/image_fcf87f2e.png',
  lobbyLounge: '/photos/lobby-lounge.jpg',
  nightJharokha: '/assets/aistudio/image_e983e701.png',
  gardenDining: '/assets/aistudio/image_f5324ee2.png',
  nightFacade: '/assets/aistudio/image_968c5ae1.png',
  facadeArches: '/photos/facade-arches.jpg',
  waterfrontPanorama: '/photos/waterfront-panorama.jpg',
  poolCourtyard: '/photos/pool-courtyard.jpg',
  artGallery: '/photos/art-gallery.jpg',
  lobbyCorridor: '/photos/lobby-corridor.jpg',
  seaWaterfront: '/photos/sea-waterfront.jpg',
  panoExterior360: '/panos/pano-exterior-360.jpg',
  panoStaircase360: '/panos/pano-staircase-360.jpg',
};

export const PHOTO_LAYERS: PhotoLayerSpec[] = [
  {
    id: 'heroExterior',
    src: ASSETS.heroExterior,
    alt: 'The Taj Mahal Palace Hotel, Mumbai at dusk',
    priority: true,
  },
  {
    id: 'entranceHorses',
    src: ASSETS.entranceHorses,
    alt: 'The Taj Mahal Palace 1903 Heritage Entrance',
  },
  {
    id: 'lobbyLounge',
    src: ASSETS.lobbyLounge,
    alt: 'The Taj Mahal Palace Lobby and Reception Lounge',
  },
  {
    id: 'nightJharokha',
    src: ASSETS.nightJharokha,
    alt: 'The Taj Mahal Palace Illuminated Jharokha Suites',
  },
  {
    id: 'gardenDining',
    src: ASSETS.gardenDining,
    alt: 'The Taj Mahal Palace Courtyard Fine Dining',
  },
  {
    id: 'nightFacade',
    src: ASSETS.nightFacade,
    alt: 'The Taj Mahal Palace Mumbai Harbour Night View',
  },
];

export const TOUR_SCENES: TourScene[] = [
  {
    id: 'exterior',
    label: 'Exterior',
    anchor: 0,
    start: 0,
    end: 0.14,
    is360: false,
    eyebrow: 'The Taj Mahal Palace · Mumbai · Est. 1903',
    title: 'The Taj Mahal Palace',
    subtitle:
      'Commissioned by Jamsetji Tata in 1903, standing proudly where Indo-Saracenic domes meet the Arabian Sea.',
    align: 'center',
  },
  {
    id: 'apollo-360',
    label: '360° Exterior',
    anchor: 0.21,
    start: 0.14,
    end: 0.32,
    is360: true,
    panoId: 'exterior360',
    panoLabel: 'Palace Seafront · Live 360° View',
    eyebrow: 'Interactive 360° Waterfront Panorama',
    title: 'The Seafront Palace, 1903',
    subtitle:
      'Drag anywhere to explore a full 360° view of the terracotta domes, arched seafront bays, and Arabian Sea horizon.',
    align: 'left',
  },
  {
    id: 'entrance',
    label: 'Entrance',
    anchor: 0.38,
    start: 0.32,
    end: 0.44,
    is360: false,
    eyebrow: 'Since 1903 · Grand Arrival',
    title: 'Welcome to a World of Luxury',
    subtitle:
      'Step beneath the original brass crest and carved royal steeds into Mumbai’s timeless harbour palace.',
    align: 'center',
  },
  {
    id: 'staircase-360',
    label: '360° Palace',
    anchor: 0.54,
    start: 0.44,
    end: 0.66,
    is360: true,
    panoId: 'staircase360',
    panoLabel: 'Grand Staircase & Dome Atrium · Live 360° View',
    eyebrow: 'Inside The Taj Mahal Palace · 360° Tour',
    title: 'The Grand Staircase',
    subtitle:
      'Stand before Jamsetji Tata’s bronze bust and drag upward to gaze into the soaring 1903 central dome skylight.',
    align: 'left',
  },
  {
    id: 'suites',
    label: 'Suites',
    anchor: 0.72,
    start: 0.66,
    end: 0.78,
    is360: false,
    eyebrow: 'Palace Wing Residences',
    title: 'Discover Your Private Retreat',
    subtitle:
      'Carved jharokha balconies, Burmese teak parlours, Belgian chandeliers, and uninterrupted Arabian Sea vistas.',
    align: 'right',
    infoType: 'room',
    ctaLabel: 'Explore Rooms & Suites',
  },
  {
    id: 'dining',
    label: 'Dining',
    anchor: 0.84,
    start: 0.78,
    end: 0.89,
    is360: false,
    eyebrow: 'Legendary Gastronomy & Courtyard',
    title: 'An Extraordinary Dining Experience',
    subtitle:
      'From candlelit poolside courtyard evenings to Sea Lounge high tea, Wasabi by Morimoto, and Harbour Bar (1933).',
    align: 'left',
    infoType: 'dining',
    ctaLabel: 'Explore Fine Dining',
  },
  {
    id: 'finale',
    label: 'Reserve',
    anchor: 0.97,
    start: 0.89,
    end: 1.0,
    is360: false,
    isFinale: true,
    eyebrow: 'The Taj Mahal Palace · Mumbai',
    title: 'Your Sanctuary Awaits',
    subtitle:
      'Experience over a century of timeless Indian hospitality overlooking the Arabian Sea.',
    align: 'center',
    infoType: 'booking',
    ctaLabel: 'Check Availability',
    secondaryInfoType: 'facilities',
    secondaryCtaLabel: 'Pool & Heritage',
  },
];

export const PANO_HOTSPOTS: Record<'exterior360' | 'staircase360', PanoHotspot[]> = {
  exterior360: [
    {
      id: 'palace-wing',
      u: 0.342,
      v: 0.585,
      title: 'The 1903 Palace Wing',
      detail:
        'Commissioned by Jamsetji N. Tata and opened in December 1903, this landmark wing blends Indo-Saracenic scalloped arches, basalt masonry, and its iconic 240-foot Florentine terracotta ribbed dome overlooking the Arabian Sea.',
      actionLabel: 'Enter the Palace',
      targetProgress: 0.38,
    },
    {
      id: 'taj-tower',
      u: 0.452,
      v: 0.595,
      title: 'The Taj Mahal Tower',
      detail:
        'Rising cleanly alongside the historic 1903 Palace Wing with signature scalloped-arch balconies, this harbourfront wing pairs contemporary luxury suites and private club lounges with sweeping views of Mumbai Harbour.',
      actionLabel: 'Explore Suites',
      targetProgress: 0.72,
    },
    {
      id: 'harbour-promenade',
      u: 0.042,
      v: 0.615,
      title: 'Arabian Sea Promenade',
      detail:
        'Historically welcoming grand ocean-liner travellers arriving at Apollo Bunder since 1903, this open seafront promenade frames sunrise silhouettes, salty harbour breezes, and unobstructed views of the eastern facade.',
      actionLabel: 'Focus on Palace',
      lookAtUv: { u: 0.37, v: 0.55 },
    },
  ],
  staircase360: [
    {
      id: 'founder-bust',
      u: 0.5,
      v: 0.505,
      title: 'Jamsetji N. Tata (1839–1904)',
      detail:
        'Honouring the visionary industrialist who conceived The Taj Mahal Palace as an emblem of Indian excellence, opening its doors on 16 December 1903 with electric lighting, imported lifts, and world-class hospitality.',
      actionLabel: 'Look Up at Dome',
      lookAtUv: { u: 0.5, v: 0.86 },
    },
    {
      id: 'dome-skylight',
      u: 0.5,
      v: 0.905,
      title: 'Central Dome Skylight',
      detail:
        'Engineered without interior columns beneath the soaring six-storey cantilevered stairwell, this vaulted atrium draws daylight down through azure coffers and gilded ribs to illuminate the marble landings below.',
      actionLabel: 'Return to Bust',
      lookAtUv: { u: 0.5, v: 0.51 },
    },
    {
      id: 'crystal-chandelier',
      u: 0.725,
      v: 0.445,
      title: 'Heritage Chandeliers & Ironwork',
      detail:
        'Hand-forged Belgian cast-iron balustrades, turned brass stair rods, and tiered Bohemian crystal chandeliers cascade alongside teakwood bannisters crafted over a century ago.',
      actionLabel: 'View Palace Suites',
      targetProgress: 0.72,
    },
    {
      id: 'upper-gallery',
      u: 0.185,
      v: 0.575,
      title: 'Palace Art & Galleries',
      detail:
        'Surrounding the atrium landings are salon galleries housing museum-grade Indian modern canvases, rare archival prints, carved rosewood chests, and royal memorabilia from more than a century of guests.',
      actionLabel: 'Pool & Heritage',
      modalType: 'facilities',
    },
  ],
};

export interface SuiteCatalogItem {
  id: string;
  name: string;
  meta: string;
  photo: string;
  caption: string;
  desc: string;
  rate: string;
}

export const SUITES_COLLECTION: SuiteCatalogItem[] = [
  {
    id: 'tata',
    name: 'The Tata Suite',
    meta: 'Palace Wing · 5,000 sq ft · Arabian Sea Panorama',
    photo: ASSETS.nightJharokha,
    caption: 'Illuminated Palace Wing jharokha bays & Sea Lounge facade',
    desc: 'Presidential heritage suite featuring vaulted Burmese teak parlours, antique chandeliers, marble soaking bath, and 24-hour Palace Butler service.',
    rate: '₹2,40,000 / night',
  },
  {
    id: 'rajput',
    name: 'The Rajput Suite',
    meta: 'Palace Wing · 1,900 sq ft · Carved Jharokha Balcony',
    photo: ASSETS.facadeArches,
    caption: '1903 basalt and sandstone arched elevation of the Palace Wing',
    desc: 'Rajasthani-inspired royal suite with carved stone corbels, heritage furnishings, deep marble bath, and Arabian Sea vistas.',
    rate: '₹1,65,000 / night',
  },
  {
    id: 'seaview',
    name: 'Luxury Grande Sea View Room',
    meta: 'Palace Wing · 580 sq ft · Harbourfront Arches',
    photo: ASSETS.waterfrontPanorama,
    caption: 'Harbourfront orientation overlooking the Arabian Sea',
    desc: 'Classic 1903 heritage proportions with tall arched bay windows opening directly over the Arabian Sea.',
    rate: '₹68,000 / night',
  },
];

export const DINING_COLLECTION = [
  {
    name: 'Aquarius & Shamiana Courtyard',
    tag: 'Poolside & All-Day Fine Dining',
    photo: ASSETS.gardenDining,
    hours: '07:00 – 23:30',
    desc: 'Al-fresco candlelit courtyard dining beneath tropical palms and illuminated heritage arches.',
  },
  {
    name: 'Sea Lounge & Palace Salon',
    tag: 'Iconic High Tea · Arabian Sea Views',
    photo: ASSETS.lobbyLounge,
    hours: '15:30 – 19:00',
    desc: 'Mumbai’s legendary afternoon tea salon overlooking the harbour with live piano.',
  },
  {
    name: 'Wasabi by Morimoto · Masala Kraft · Golden Dragon',
    tag: 'Signature Fine Dining Institutions',
    photo: ASSETS.nightFacade,
    hours: '12:30 – 23:45',
    desc: 'Contemporary Japanese omakase, royal Indian gastronomy, Sichuan classics, and Harbour Bar (1933).',
  },
];

export const FACILITIES_COLLECTION = [
  {
    name: 'The Palace Courtyard Pool',
    tag: 'Landscaped Oasis Beneath the 1903 Red Dome',
    photo: ASSETS.poolCourtyard,
    desc: 'Sun-drenched resort pool cradled inside the private Palace courtyard, framed by royal palms and heritage colonnades.',
  },
  {
    name: 'Palace Fine Art Gallery & Corridors',
    tag: 'Curated Indian Heritage & Modern Masters',
    photo: ASSETS.artGallery,
    desc: 'Marble-arched galleries housing museum-grade Indian artworks, antique Belgian chandeliers, and heritage sculptures.',
  },
  {
    name: 'J Wellness Circle & Palace Walkways',
    tag: 'Ayurvedic Therapies · Private Marble Corridors',
    photo: ASSETS.lobbyCorridor,
    desc: 'Time-honoured Indian royal wellness rituals, steam & hydrotherapy suites, and private Palace butler wings.',
  },
  {
    name: 'Private Harbourfront & Yacht Experience',
    tag: 'Direct Waterfront Promenade',
    photo: ASSETS.seaWaterfront,
    desc: 'Unmatched harbourfront setting steps from private sunset yacht charters along the Arabian Sea.',
  },
];

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function uvToWorld(u: number, v: number, radius = 46): [number, number, number] {
  const phi = u * Math.PI * 2;
  const theta = (1 - v) * Math.PI;
  return [
    radius * Math.cos(phi) * Math.sin(theta),
    radius * Math.cos(theta),
    radius * Math.sin(phi) * Math.sin(theta),
  ];
}

export function uvToLookAngles(u: number, v: number): { yaw: number; pitch: number } {
  return {
    yaw: u * Math.PI * 2,
    pitch: (v - 0.5) * Math.PI,
  };
}

export function shortestAngleDelta(from: number, to: number): number {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function evaluateSceneAtProgress(progress: number): SceneEvalState {
  const t = Math.max(0, Math.min(1, progress));

  const heroOp = 1 - smoothstep(0.165, 0.18, t);
  const ext360Op = smoothstep(0.115, 0.165, t) * (1 - smoothstep(0.295, 0.345, t));
  const entranceOp = smoothstep(0.285, 0.305, t) * (1 - smoothstep(0.47, 0.485, t));
  const stair360Op = smoothstep(0.42, 0.47, t) * (1 - smoothstep(0.635, 0.685, t));
  const lobbyOp = smoothstep(0.625, 0.645, t) * (1 - smoothstep(0.71, 0.718, t));
  const jharokhaOp = smoothstep(0.682, 0.71, t) * (1 - smoothstep(0.815, 0.83, t));
  const diningOp = smoothstep(0.775, 0.815, t) * (1 - smoothstep(0.92, 0.935, t));
  const nightOp = smoothstep(0.88, 0.92, t);

  const uHero = smoothstep(0, 0.16, t);
  const uEnt = smoothstep(0.3, 0.46, t);
  const uLob = smoothstep(0.64, 0.718, t);
  const uJha = smoothstep(0.71, 0.81, t);
  const uDin = smoothstep(0.775, 0.915, t);
  const uNig = smoothstep(0.88, 1.0, t);

  const photos: PhotoFrameState[] = [
    {
      id: 'heroExterior',
      opacity: heroOp,
      zoom: lerp(1.0, 1.12, uHero),
      panX: lerp(0, 0.01, uHero),
      panY: lerp(0, -0.008, uHero),
    },
    {
      id: 'entranceHorses',
      opacity: entranceOp,
      zoom: lerp(1.0, 1.04, uEnt),
      panX: lerp(-0.005, 0.005, uEnt),
      panY: lerp(0.004, -0.004, uEnt),
    },
    {
      id: 'lobbyLounge',
      opacity: lobbyOp,
      zoom: lerp(1.03, 1.12, uLob),
      panX: lerp(0.015, -0.01, uLob),
      panY: 0,
    },
    {
      id: 'nightJharokha',
      opacity: jharokhaOp,
      zoom: lerp(1.0, 1.04, uJha),
      panX: lerp(-0.005, 0.005, uJha),
      panY: lerp(-0.003, 0.003, uJha),
    },
    {
      id: 'gardenDining',
      opacity: diningOp,
      zoom: lerp(1.0, 1.04, uDin),
      panX: lerp(0.005, -0.005, uDin),
      panY: lerp(0.003, -0.003, uDin),
    },
    {
      id: 'nightFacade',
      opacity: nightOp,
      zoom: lerp(1.04, 1.0, uNig),
      panX: 0,
      panY: lerp(-0.004, 0.002, uNig),
    },
  ];

  let activePano: 'exterior360' | 'staircase360' | null = null;
  let u = 0.37;
  let v = 0.55;
  let fov = 56;

  if (ext360Op >= stair360Op && ext360Op > 0.02) {
    activePano = 'exterior360';
    const local = Math.max(0, Math.min(1, (t - 0.14) / 0.18));
    if (local < 0.45) {
      const k = smoothstep(0, 0.45, local);
      u = lerp(0.39, 0.34, k);
      v = lerp(0.555, 0.57, k);
      fov = lerp(52, 58, k);
    } else if (local < 0.78) {
      const k = smoothstep(0.45, 0.78, local);
      u = lerp(0.34, 0.18, k);
      v = lerp(0.57, 0.575, k);
      fov = lerp(58, 64, k);
    } else {
      const k = smoothstep(0.78, 1, local);
      u = lerp(0.18, 0.355, k);
      v = lerp(0.575, 0.545, k);
      fov = lerp(64, 48, k);
    }
  } else if (stair360Op > 0.02) {
    activePano = 'staircase360';
    const local = Math.max(0, Math.min(1, (t - 0.44) / 0.22));
    if (local < 0.3) {
      const k = smoothstep(0, 0.3, local);
      u = lerp(0.5, 0.44, k);
      v = lerp(0.505, 0.54, k);
      fov = lerp(64, 68, k);
    } else if (local < 0.68) {
      const k = smoothstep(0.3, 0.68, local);
      u = lerp(0.44, 0.56, k);
      v = lerp(0.54, 0.78, k);
      fov = lerp(68, 74, k);
    } else {
      const k = smoothstep(0.68, 1, local);
      u = lerp(0.56, 0.69, k);
      v = lerp(0.78, 0.52, k);
      fov = lerp(74, 62, k);
    }
  }

  const angles = uvToLookAngles(u, v);

  return {
    photos,
    exterior360Opacity: ext360Op,
    staircase360Opacity: stair360Op,
    activePano,
    baseYaw: angles.yaw,
    basePitch: angles.pitch,
    baseFov: fov,
    isInteractive360: ext360Op > 0.35 || stair360Op > 0.35,
  };
}

export function getActiveScene(progress: number): TourScene {
  const t = Math.max(0, Math.min(1, progress));
  for (let i = TOUR_SCENES.length - 1; i >= 0; --i) {
    if (t >= TOUR_SCENES[i].start - 0.001) {
      return TOUR_SCENES[i];
    }
  }
  return TOUR_SCENES[0];
}

export function scrollToProgress(targetProgress: number, duration = 2.0): void {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const clamped = Math.max(0, Math.min(1, targetProgress));
  gsap.killTweensOf(window);
  gsap.to(window, {
    scrollTo: { y: clamped * maxScroll, autoKill: true },
    duration,
    ease: 'power3.inOut',
  });
}
