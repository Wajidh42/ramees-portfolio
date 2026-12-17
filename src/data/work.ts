export type CategoryId =
  | 'reels'
  | 'events'
  | 'scripted-ads'
  | 'bts'
  | 'fashion'
  | 'real-estate'
  | 'photos'
  | 'videos';

export type TabId = 'selected' | CategoryId;

export type Aspect = '9:16' | '16:9' | '4:5' | '3:4' | '1:1' | '3:2' | '4:3' | '2:3';

export type LayoutMode = 'justified' | 'reels' | 'cinema';

export type PhoneMode = 'solo-pairs' | 'pairs' | 'grid';

export type Role = 'Shot' | 'Edited' | 'Both';

export interface PhotoFrame {
  src: string;
  alt?: string;
  width?: number;
  height?: number;
}

export interface WorkItem {
  id: string;
  title: string;
  category: CategoryId;
  secondCategory?: CategoryId;
  mediaType: 'video' | 'photos';
  aspect: Aspect;
  featured?: boolean;
  client: string;
  year: number;
  detail: string;
  tone: number;
  role?: Role;
  /** Direct file URL. Mock items leave this empty and use the stand-in files. */
  fileSrc?: string;
  /** Mux public playback id. The viewer requests the stream only after the item opens. */
  playbackId?: string;
  poster?: string;
  photos?: PhotoFrame[];
}

export interface WorkTab {
  id: TabId;
  label: string;
  href: string;
  layout: LayoutMode;
  phone: PhoneMode;
}

export const categoryLabels: Record<CategoryId, string> = {
  reels: 'Reels',
  events: 'Events',
  'scripted-ads': 'Scripted Ads',
  bts: 'BTS',
  fashion: 'Fashion',
  'real-estate': 'Real Estate',
  photos: 'Photos',
  videos: 'Videos',
};

export const tabs: WorkTab[] = [
  { id: 'selected', label: 'Selected', href: '/', layout: 'justified', phone: 'solo-pairs' },
  { id: 'reels', label: 'Reels', href: '/work/reels', layout: 'reels', phone: 'grid' },
  { id: 'events', label: 'Events', href: '/work/events', layout: 'cinema', phone: 'grid' },
  {
    id: 'scripted-ads',
    label: 'Scripted Ads',
    href: '/work/scripted-ads',
    layout: 'cinema',
    phone: 'grid',
  },
  { id: 'bts', label: 'BTS', href: '/work/bts', layout: 'justified', phone: 'pairs' },
  { id: 'fashion', label: 'Fashion', href: '/work/fashion', layout: 'justified', phone: 'pairs' },
  {
    id: 'real-estate',
    label: 'Real Estate',
    href: '/work/real-estate',
    layout: 'cinema',
    phone: 'grid',
  },
  { id: 'photos', label: 'Photos', href: '/work/photos', layout: 'justified', phone: 'pairs' },
  { id: 'videos', label: 'Videos', href: '/work/videos', layout: 'cinema', phone: 'grid' },
];

export const categoryIds = tabs.filter((tab) => tab.id !== 'selected').map((tab) => tab.id as CategoryId);

/** Width / height. Used by the justified row packer. */
export const aspectRatio: Record<Aspect, number> = {
  '9:16': 9 / 16,
  '16:9': 16 / 9,
  '4:5': 4 / 5,
  '3:4': 3 / 4,
  '1:1': 1,
  '3:2': 3 / 2,
  '4:3': 4 / 3,
  '2:3': 2 / 3,
};

export const tones = [
  'linear-gradient(155deg, #1a140f 0%, #5c3b22 46%, #100e0c 100%)',
  'linear-gradient(168deg, #121418 0%, #2a3944 52%, #0c0c0c 100%)',
  'linear-gradient(185deg, #1a1216 0%, #4a2c38 48%, #0e0c0d 100%)',
  'linear-gradient(148deg, #14160f 0%, #3a4628 44%, #10110e 100%)',
  'linear-gradient(200deg, #161410 0%, #7a5c36 40%, #1a120c 74%, #0c0c0c 100%)',
  'linear-gradient(162deg, #101216 0%, #243044 48%, #14110e 100%)',
  'linear-gradient(175deg, #161311 0%, #3f342c 42%, #0d0c0b 100%)',
  'linear-gradient(150deg, #12110f 0%, #4e4632 50%, #0e0d0b 100%)',
];

/**
 * Stand-in pieces so the grids can be judged before real exports arrive.
 * Reels stay 9:16. Events, Scripted Ads, Real Estate, and Videos stay 16:9.
 * Selected, BTS, Fashion, and Photos mix ratios.
 */
export const works: WorkItem[] = [
  {
    id: 'afterglow',
    title: 'Afterglow',
    category: 'reels',
    secondCategory: 'fashion',
    mediaType: 'video',
    aspect: '9:16',
    featured: true,
    client: 'Sample Atelier',
    year: 2026,
    detail: '0:18',
    tone: 0,
  },
  {
    id: 'ballroom-late',
    title: 'Ballroom, Late',
    category: 'events',
    mediaType: 'video',
    aspect: '16:9',
    featured: true,
    client: 'Sample Hall',
    year: 2025,
    detail: '1:12',
    tone: 4,
  },
  {
    id: 'studio-line',
    title: 'Studio Line 04',
    category: 'fashion',
    secondCategory: 'photos',
    mediaType: 'photos',
    aspect: '4:5',
    featured: true,
    client: 'Sample Atelier',
    year: 2026,
    detail: '14 stills',
    tone: 2,
  },
  {
    id: 'northlight',
    title: 'Northlight House',
    category: 'real-estate',
    mediaType: 'video',
    aspect: '16:9',
    featured: true,
    client: 'Sample Estates',
    year: 2026,
    detail: '0:46',
    tone: 1,
  },
  {
    id: 'copper-pour',
    title: 'Copper Pour',
    category: 'scripted-ads',
    mediaType: 'video',
    aspect: '16:9',
    featured: true,
    client: 'Sample Goods',
    year: 2025,
    detail: '0:30',
    tone: 7,
  },
  {
    id: 'on-the-rail',
    title: 'On the Rail',
    category: 'bts',
    mediaType: 'video',
    aspect: '3:2',
    featured: true,
    client: 'Sample Atelier',
    year: 2026,
    detail: '0:22',
    tone: 6,
  },
  {
    id: 'hands-brass',
    title: 'Hands, Brass',
    category: 'photos',
    mediaType: 'photos',
    aspect: '1:1',
    featured: true,
    client: 'Sample Goods',
    year: 2025,
    detail: '9 stills',
    tone: 5,
  },
  {
    id: 'night-market',
    title: 'Night Market',
    category: 'reels',
    secondCategory: 'bts',
    mediaType: 'video',
    aspect: '9:16',
    featured: true,
    client: 'Sample Co.',
    year: 2026,
    detail: '0:15',
    tone: 3,
  },
  {
    id: 'look-12',
    title: 'Look 12',
    category: 'fashion',
    mediaType: 'video',
    aspect: '3:4',
    featured: true,
    client: 'Sample Atelier',
    year: 2026,
    detail: '0:27',
    tone: 2,
  },
  {
    id: 'glasshouse',
    title: 'Glasshouse Cut',
    category: 'videos',
    mediaType: 'video',
    aspect: '16:9',
    featured: true,
    client: 'Sample Co.',
    year: 2024,
    detail: '1:04',
    tone: 1,
  },
  {
    id: 'reel-tide',
    title: 'Tide Line',
    category: 'reels',
    mediaType: 'video',
    aspect: '9:16',
    client: 'Sample Co.',
    year: 2026,
    detail: '0:12',
    tone: 1,
  },
  {
    id: 'reel-aisle',
    title: 'Aisle Walk',
    category: 'reels',
    mediaType: 'video',
    aspect: '9:16',
    client: 'Sample Hall',
    year: 2025,
    detail: '0:21',
    tone: 4,
  },
  {
    id: 'reel-linen',
    title: 'Linen Test',
    category: 'reels',
    secondCategory: 'fashion',
    mediaType: 'video',
    aspect: '9:16',
    client: 'Sample Atelier',
    year: 2026,
    detail: '0:09',
    tone: 7,
  },
  {
    id: 'reel-courtyard',
    title: 'Courtyard',
    category: 'reels',
    mediaType: 'video',
    aspect: '9:16',
    client: 'Sample Estates',
    year: 2025,
    detail: '0:16',
    tone: 5,
  },
  {
    id: 'reel-steam',
    title: 'Steam',
    category: 'reels',
    mediaType: 'video',
    aspect: '9:16',
    client: 'Sample Goods',
    year: 2026,
    detail: '0:11',
    tone: 0,
  },
  {
    id: 'reel-last-light',
    title: 'Last Light',
    category: 'reels',
    mediaType: 'video',
    aspect: '9:16',
    client: 'Sample Co.',
    year: 2024,
    detail: '0:19',
    tone: 6,
  },
  {
    id: 'event-vows',
    title: 'Vows at Dusk',
    category: 'events',
    secondCategory: 'videos',
    mediaType: 'video',
    aspect: '16:9',
    client: 'Sample Hall',
    year: 2025,
    detail: '2:10',
    tone: 5,
  },
  {
    id: 'event-sangeet',
    title: 'Sangeet Floor',
    category: 'events',
    mediaType: 'video',
    aspect: '16:9',
    client: 'Sample Hall',
    year: 2026,
    detail: '1:28',
    tone: 2,
  },
  {
    id: 'event-rooftop',
    title: 'Rooftop Toast',
    category: 'events',
    mediaType: 'video',
    aspect: '16:9',
    client: 'Sample Co.',
    year: 2024,
    detail: '0:54',
    tone: 1,
  },
  {
    id: 'event-garland',
    title: 'Garland Hour',
    category: 'events',
    mediaType: 'video',
    aspect: '16:9',
    client: 'Sample Hall',
    year: 2025,
    detail: '1:05',
    tone: 7,
  },
  {
    id: 'event-procession',
    title: 'Procession',
    category: 'events',
    mediaType: 'video',
    aspect: '16:9',
    client: 'Sample Hall',
    year: 2026,
    detail: '0:48',
    tone: 3,
  },
  {
    id: 'ad-ink',
    title: 'Ink Bottle',
    category: 'scripted-ads',
    mediaType: 'video',
    aspect: '16:9',
    client: 'Sample Goods',
    year: 2025,
    detail: '0:15',
    tone: 6,
  },
  {
    id: 'ad-thread',
    title: 'Single Thread',
    category: 'scripted-ads',
    mediaType: 'video',
    aspect: '16:9',
    client: 'Sample Atelier',
    year: 2026,
    detail: '0:20',
    tone: 2,
  },
  {
    id: 'ad-citrus',
    title: 'Citrus Cut',
    category: 'scripted-ads',
    mediaType: 'video',
    aspect: '16:9',
    client: 'Sample Goods',
    year: 2024,
    detail: '0:30',
    tone: 3,
  },
  {
    id: 'ad-mirror',
    title: 'Mirror Test',
    category: 'scripted-ads',
    mediaType: 'video',
    aspect: '16:9',
    client: 'Sample Co.',
    year: 2026,
    detail: '0:45',
    tone: 1,
  },
  {
    id: 'bts-call',
    title: 'First Call',
    category: 'bts',
    mediaType: 'photos',
    aspect: '4:5',
    client: 'Sample Atelier',
    year: 2026,
    detail: '6 stills',
    tone: 2,
  },
  {
    id: 'bts-slate',
    title: 'Slate and Tape',
    category: 'bts',
    mediaType: 'photos',
    aspect: '2:3',
    client: 'Sample Goods',
    year: 2025,
    detail: '11 stills',
    tone: 0,
  },
  {
    id: 'bts-monitor',
    title: 'Monitor Glow',
    category: 'bts',
    mediaType: 'video',
    aspect: '1:1',
    client: 'Sample Co.',
    year: 2026,
    detail: '0:14',
    tone: 5,
  },
  {
    id: 'bts-rig',
    title: 'Rig at Noon',
    category: 'bts',
    mediaType: 'photos',
    aspect: '3:2',
    client: 'Sample Estates',
    year: 2025,
    detail: '8 stills',
    tone: 7,
  },
  {
    id: 'fashion-walk',
    title: 'Back Corridor',
    category: 'fashion',
    mediaType: 'video',
    aspect: '9:16',
    client: 'Sample Atelier',
    year: 2026,
    detail: '0:24',
    tone: 2,
  },
  {
    id: 'fashion-cloth',
    title: 'Cloth Study',
    category: 'fashion',
    secondCategory: 'photos',
    mediaType: 'photos',
    aspect: '3:2',
    client: 'Sample Atelier',
    year: 2025,
    detail: '16 stills',
    tone: 7,
  },
  {
    id: 'fashion-earring',
    title: 'Earring',
    category: 'fashion',
    mediaType: 'photos',
    aspect: '4:5',
    client: 'Sample Goods',
    year: 2026,
    detail: '5 stills',
    tone: 4,
  },
  {
    id: 'house-stair',
    title: 'Stair Light',
    category: 'real-estate',
    mediaType: 'video',
    aspect: '16:9',
    client: 'Sample Estates',
    year: 2025,
    detail: '0:38',
    tone: 5,
  },
  {
    id: 'house-pool',
    title: 'Pool Edge',
    category: 'real-estate',
    mediaType: 'video',
    aspect: '16:9',
    client: 'Sample Estates',
    year: 2026,
    detail: '0:41',
    tone: 1,
  },
  {
    id: 'house-kitchen',
    title: 'Kitchen Axis',
    category: 'real-estate',
    mediaType: 'video',
    aspect: '16:9',
    client: 'Sample Estates',
    year: 2024,
    detail: '0:33',
    tone: 6,
  },
  {
    id: 'house-terrace',
    title: 'Terrace Hour',
    category: 'real-estate',
    mediaType: 'video',
    aspect: '16:9',
    client: 'Sample Estates',
    year: 2026,
    detail: '0:52',
    tone: 3,
  },
  {
    id: 'photo-window',
    title: 'Window Seat',
    category: 'photos',
    mediaType: 'photos',
    aspect: '3:2',
    client: 'Sample Estates',
    year: 2025,
    detail: '7 stills',
    tone: 1,
  },
  {
    id: 'photo-portrait',
    title: 'Quiet Portrait',
    category: 'photos',
    mediaType: 'photos',
    aspect: '2:3',
    client: 'Sample Atelier',
    year: 2026,
    detail: '4 stills',
    tone: 2,
  },
  {
    id: 'photo-table',
    title: 'Table Set',
    category: 'photos',
    mediaType: 'photos',
    aspect: '4:5',
    client: 'Sample Hall',
    year: 2025,
    detail: '10 stills',
    tone: 4,
  },
  {
    id: 'photo-arch',
    title: 'Archway',
    category: 'photos',
    mediaType: 'photos',
    aspect: '3:2',
    client: 'Sample Estates',
    year: 2024,
    detail: '6 stills',
    tone: 5,
  },
  {
    id: 'photo-ring',
    title: 'Ring Detail',
    category: 'photos',
    mediaType: 'photos',
    aspect: '1:1',
    client: 'Sample Hall',
    year: 2026,
    detail: '8 stills',
    tone: 7,
  },
  {
    id: 'photo-field',
    title: 'Open Field',
    category: 'photos',
    mediaType: 'photos',
    aspect: '4:3',
    client: 'Sample Co.',
    year: 2025,
    detail: '12 stills',
    tone: 3,
  },
  {
    id: 'video-harbour',
    title: 'Harbour Note',
    category: 'videos',
    mediaType: 'video',
    aspect: '16:9',
    client: 'Sample Co.',
    year: 2025,
    detail: '1:16',
    tone: 1,
  },
  {
    id: 'video-workshop',
    title: 'Workshop Day',
    category: 'videos',
    mediaType: 'video',
    aspect: '16:9',
    client: 'Sample Goods',
    year: 2024,
    detail: '0:58',
    tone: 6,
  },
  {
    id: 'video-drive',
    title: 'Coast Drive',
    category: 'videos',
    mediaType: 'video',
    aspect: '16:9',
    client: 'Sample Co.',
    year: 2026,
    detail: '1:22',
    tone: 5,
  },
];

export function itemsFor(tab: TabId, source: WorkItem[] = works): WorkItem[] {
  if (tab === 'selected') return source.filter((item) => item.featured);
  return source.filter((item) => item.category === tab || item.secondCategory === tab);
}

const uniformAspect: Partial<Record<TabId, Aspect>> = {
  reels: '9:16',
  events: '16:9',
  'scripted-ads': '16:9',
  'real-estate': '16:9',
  videos: '16:9',
};

/** Mixed shapes on a uniform tab fall back to justified rows. */
export function layoutFor(tab: WorkTab, items: WorkItem[]): LayoutMode {
  const expected = uniformAspect[tab.id];
  if (!expected) return tab.layout;
  const mixed = items.some((item) => item.aspect !== expected);
  return mixed ? 'justified' : tab.layout;
}

export function visibleTabs(source: WorkItem[] = works): WorkTab[] {
  return tabs.filter((tab) => itemsFor(tab.id, source).length > 0);
}

export function tabFromPath(pathname: string): TabId {
  const match = pathname.match(/^\/work\/([a-z0-9-]+)\/?$/);
  if (!match) return 'selected';
  const found = tabs.find((tab) => tab.id === match[1]);
  return found ? found.id : 'selected';
}

export function isTabPath(pathname: string): boolean {
  if (pathname === '/') return true;
  return tabs.some((tab) => tab.href === pathname);
}

/** Stand-in files so the viewer can play before final exports are delivered. */
const mockVideos = [
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  'https://www.w3schools.com/html/mov_bbb.mp4',
  'https://filesamples.com/samples/video/mp4/sample_640x360.mp4',
];

export interface ShowreelMedia {
  title: string;
  src?: string;
  playbackId?: string;
  poster?: string;
}

export interface ViewerCatalog {
  items: WorkItem[];
  showreel: ShowreelMedia;
}

export const showreelMedia: ShowreelMedia = {
  title: 'Showreel',
  src: mockVideos[1],
};

function hashId(id: string): number {
  let hash = 0;
  for (const char of id) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  return hash;
}

export function toneFor(id: string): number {
  return hashId(id) % tones.length;
}

export function isReel(item: WorkItem): boolean {
  return item.category === 'reels';
}

export function videoSrc(item: WorkItem): string {
  if (item.fileSrc) return item.fileSrc;
  return mockVideos[hashId(item.id) % mockVideos.length] ?? mockVideos[0];
}

export function stillCount(item: WorkItem): number {
  if (item.mediaType !== 'photos') return 0;
  if (item.photos && item.photos.length > 0) return Math.min(item.photos.length, 30);
  const match = /^(\d+)/.exec(item.detail.trim());
  const count = match ? Number(match[1]) : 1;
  return Number.isFinite(count) && count > 0 ? count : 1;
}

function sizedPhoto(src: string, width: number): string {
  if (!src.includes('cdn.sanity.io')) return src;
  const capped = Math.min(3000, Math.max(400, Math.round(width)));
  const base = src.split('?')[0] ?? src;
  return `${base}?auto=format&q=80&fit=max&w=${capped}`;
}

export function photoSrc(item: WorkItem, frame: number, width = 1800): string {
  const photo = item.photos?.[frame];
  if (photo?.src) return sizedPhoto(photo.src, width);
  const ratio = aspectRatio[item.aspect];
  const requestWidth = 1800;
  const height = Math.max(1, Math.round(requestWidth / ratio));
  return `https://picsum.photos/seed/${encodeURIComponent(item.id)}-${frame}/${requestWidth}/${height}`;
}

const fallbackStops = ['#5c3b22', '#2a3944', '#4a2c38', '#3a4628', '#7a5c36', '#243044', '#3f342c', '#4e4632'];

export function photoFallback(item: WorkItem, frame: number): string {
  const ratio = aspectRatio[item.aspect];
  const width = 1800;
  const height = Math.max(1, Math.round(width / ratio));
  const stop = fallbackStops[item.tone % fallbackStops.length];
  const label = item.title.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#141210"/><stop offset="1" stop-color="${stop}"/></linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <text x="72" y="140" fill="#f4f1ea" font-family="sans-serif" font-size="56">${label}</text>
    <text x="72" y="210" fill="#f4f1ea" fill-opacity="0.72" font-family="sans-serif" font-size="32">${frame + 1}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
