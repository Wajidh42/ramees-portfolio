import { site, type SiteProfile } from '../data/site';
import {
  aspectRatio,
  categoryIds,
  showreelMedia,
  toneFor,
  works,
  type Aspect,
  type CategoryId,
  type PhotoFrame,
  type Role,
  type ShowreelMedia,
  type WorkItem,
} from '../data/work';
import { isPlaybackId, muxPoster } from './playback';
import { sanityClient } from './sanity';

const aspects = Object.keys(aspectRatio) as Aspect[];

const roleLabels: Record<string, Role> = {
  shot: 'Shot',
  edited: 'Edited',
  both: 'Both',
};

interface SanityPhoto {
  alt?: string | null;
  url?: string | null;
  width?: number | null;
  height?: number | null;
}

interface SanityProject {
  _id: string;
  title?: string | null;
  mediaType?: 'video' | 'photos' | null;
  category?: string | null;
  secondCategory?: string | null;
  featured?: boolean | null;
  aspect?: string | null;
  client?: string | null;
  year?: number | null;
  role?: string | null;
  previewStart?: number | null;
  orderRank?: string | null;
  playbackId?: string | null;
  videoAspect?: string | null;
  videoWidth?: number | null;
  videoHeight?: number | null;
  duration?: number | null;
  thumbTime?: number | null;
  photos?: SanityPhoto[] | null;
  coverUrl?: string | null;
}

interface SanitySettings {
  name?: string | null;
  tagline?: string | null;
  bio?: string[] | null;
  whatsapp?: string | null;
  email?: string | null;
  instagram?: string | null;
  behance?: string | null;
  heroImageUrl?: string | null;
  showreelPlaybackId?: string | null;
  showreelStatus?: string | null;
  heroLoopDesktopId?: string | null;
  heroLoopMobileId?: string | null;
}

export interface PortfolioContent {
  source: 'sanity' | 'mock';
  site: SiteProfile & {
    heroImage?: string;
    heroLoopDesktopId?: string;
    heroLoopMobileId?: string;
  };
  works: WorkItem[];
  showreel: ShowreelMedia;
}

const PROJECTS_QUERY = `*[
  _type == "project" &&
  !(_id in path("drafts.**")) &&
  defined(title) &&
  defined(category) &&
  (
    (mediaType == "photos" && count(photos) > 0) ||
    (mediaType == "video" && video.asset->status == "ready" && defined(video.asset->playbackId))
  )
] | order(orderRank asc) {
  _id,
  title,
  mediaType,
  category,
  secondCategory,
  featured,
  aspect,
  client,
  year,
  role,
  previewStart,
  orderRank,
  "playbackId": video.asset->playbackId,
  "videoAspect": video.asset->data.aspect_ratio,
  "videoWidth": video.asset->data.tracks[type == "video"][0].max_width,
  "videoHeight": video.asset->data.tracks[type == "video"][0].max_height,
  "duration": video.asset->data.duration,
  "thumbTime": video.asset->thumbTime,
  photos[]{
    alt,
    "url": asset->url,
    "width": asset->metadata.dimensions.width,
    "height": asset->metadata.dimensions.height
  },
  "coverUrl": coverImage.asset->url
}`;

const SETTINGS_QUERY = `*[_type == "siteSettings" && _id == "siteSettings" && !(_id in path("drafts.**"))][0]{
  name,
  tagline,
  bio,
  whatsapp,
  email,
  instagram,
  behance,
  "heroImageUrl": heroImage.asset->url,
  "showreelPlaybackId": showreel.asset->playbackId,
  "showreelStatus": showreel.asset->status,
  "heroLoopDesktopId": heroLoopDesktop.asset->playbackId,
  "heroLoopMobileId": heroLoopMobile.asset->playbackId
}`;

function isCategory(value: string | null | undefined): value is CategoryId {
  return Boolean(value && categoryIds.includes(value as CategoryId));
}

function isAspect(value: string | null | undefined): value is Aspect {
  return Boolean(value && value in aspectRatio);
}

function nearestAspect(width: number, height: number): Aspect {
  const ratio = width / height;
  return aspects.reduce((best, aspect) =>
    Math.abs(aspectRatio[aspect] - ratio) < Math.abs(aspectRatio[best] - ratio) ? aspect : best,
  );
}

function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const remain = total % 60;
  return `${minutes}:${remain.toString().padStart(2, '0')}`;
}

function whatsappHref(raw: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const digits = trimmed.replace(/[^\d]/g, '');
  if (!digits) return site.whatsappHref;
  const text = encodeURIComponent("Hi Ramees, I'd like to talk about a project.");
  return `https://wa.me/${digits}?text=${text}`;
}

function textOr(value: string | null | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

function imageUrl(url: string | null | undefined, width = 1280): string | undefined {
  const trimmed = url?.trim();
  if (!trimmed) return undefined;
  if (!trimmed.includes('cdn.sanity.io')) return trimmed;
  const base = trimmed.split('?')[0] ?? trimmed;
  return `${base}?auto=format&q=80&fit=max&w=${width}`;
}

function mapPhotos(photos: SanityPhoto[] | null | undefined): PhotoFrame[] {
  return (photos ?? [])
    .filter((photo): photo is SanityPhoto & { url: string } => Boolean(photo.url))
    .slice(0, 30)
    .map((photo) => ({
      src: photo.url,
      alt: photo.alt?.trim() || undefined,
      width: photo.width ?? undefined,
      height: photo.height ?? undefined,
    }));
}

function mapProject(doc: SanityProject): WorkItem | null {
  if (!doc.title?.trim() || !isCategory(doc.category)) return null;
  const mediaType = doc.mediaType === 'photos' ? 'photos' : 'video';
  const photos = mapPhotos(doc.photos);
  const playbackId = isPlaybackId(doc.playbackId ?? undefined) ? doc.playbackId!.trim() : undefined;
  if (mediaType === 'photos' && photos.length === 0) return null;
  if (mediaType === 'video' && !playbackId) return null;

  const first = photos[0];
  let aspect: Aspect = '16:9';
  if (isAspect(doc.aspect)) aspect = doc.aspect;
  else if (isAspect(doc.videoAspect)) aspect = doc.videoAspect;
  else if (doc.videoWidth && doc.videoHeight) aspect = nearestAspect(doc.videoWidth, doc.videoHeight);
  else if (first?.width && first.height) aspect = nearestAspect(first.width, first.height);
  else if (doc.category === 'reels') aspect = '9:16';

  const secondCategory =
    isCategory(doc.secondCategory) && doc.secondCategory !== doc.category ? doc.secondCategory : undefined;
  const previewAt = typeof doc.previewStart === 'number' ? doc.previewStart : doc.thumbTime ?? 1;
  const cover = imageUrl(doc.coverUrl);
  const frame = playbackId ? muxPoster(playbackId, previewAt) ?? undefined : undefined;
  const poster = cover ?? frame ?? imageUrl(first?.src);

  return {
    id: doc._id.replace(/^drafts\./, ''),
    title: doc.title.trim(),
    category: doc.category,
    secondCategory,
    mediaType,
    aspect,
    featured: Boolean(doc.featured),
    client: doc.client?.trim() || '',
    year: typeof doc.year === 'number' ? doc.year : new Date().getFullYear(),
    detail: mediaType === 'photos' ? `${photos.length} stills` : doc.duration ? formatDuration(doc.duration) : 'Video',
    tone: toneFor(doc._id),
    role: doc.role ? roleLabels[doc.role] : undefined,
    playbackId,
    poster: poster ?? undefined,
    photos: mediaType === 'photos' ? photos : undefined,
  };
}

function mapSettings(doc: SanitySettings | null): PortfolioContent['site'] {
  const bio = (doc?.bio ?? []).map((line) => line.trim()).filter(Boolean).slice(0, 2);
  return {
    name: textOr(doc?.name, site.name),
    tagline: textOr(doc?.tagline, site.tagline),
    bio: bio.length > 0 ? bio : site.bio,
    whatsappHref: doc?.whatsapp?.trim() ? whatsappHref(doc.whatsapp) : site.whatsappHref,
    email: textOr(doc?.email, site.email),
    instagramHref: textOr(doc?.instagram, site.instagramHref),
    behanceHref: textOr(doc?.behance, site.behanceHref),
    heroImage: doc?.heroImageUrl || undefined,
    heroLoopDesktopId: isPlaybackId(doc?.heroLoopDesktopId ?? undefined) ? doc?.heroLoopDesktopId?.trim() : undefined,
    heroLoopMobileId: isPlaybackId(doc?.heroLoopMobileId ?? undefined) ? doc?.heroLoopMobileId?.trim() : undefined,
  };
}

function mapShowreel(doc: SanitySettings | null): ShowreelMedia {
  if (doc?.showreelStatus === 'ready' && isPlaybackId(doc.showreelPlaybackId ?? undefined)) {
    const playbackId = doc.showreelPlaybackId!.trim();
    return {
      title: 'Showreel',
      playbackId,
      poster: muxPoster(playbackId, 1) ?? undefined,
    };
  }
  return showreelMedia;
}

function mockContent(): PortfolioContent {
  return {
    source: 'mock',
    site: { ...site },
    works,
    showreel: showreelMedia,
  };
}

export async function loadPortfolio(): Promise<PortfolioContent> {
  const client = sanityClient();
  if (!client) return mockContent();

  try {
    const [projects, settings] = await Promise.all([
      client.fetch<SanityProject[]>(PROJECTS_QUERY),
      client.fetch<SanitySettings | null>(SETTINGS_QUERY),
    ]);
    const published = projects.map(mapProject).filter((item): item is WorkItem => item !== null);
    const profile = mapSettings(settings);
    const showreel = mapShowreel(settings);
    if (published.length === 0) {
      return { source: 'mock', site: profile, works, showreel };
    }
    return { source: 'sanity', site: profile, works: published, showreel };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.warn(`Sanity content unavailable (${message}). Using mock portfolio.`);
    return mockContent();
  }
}
