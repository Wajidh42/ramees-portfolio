export interface SiteProfile {
  name: string;
  tagline: string;
  bio: readonly string[];
  whatsappHref: string;
  email: string;
  instagramHref: string;
  behanceHref: string;
}

export const site: SiteProfile = {
  name: 'Ramees AK',
  tagline: 'Videographer & Video Editor, [City]',
  bio: [
    'Videographer and editor based in [City], shaping events, fashion, and brand films.',
    'Booking shoots and edits — message directly and I will get back to you.',
  ],
  whatsappHref:
    'https://wa.me/910000000000?text=Hi%20Ramees%2C%20I%27d%20like%20to%20talk%20about%20a%20project.',
  email: 'hello@rameesak.com',
  instagramHref: 'https://instagram.com/',
  behanceHref: 'https://www.behance.net/rameesak03',
};
