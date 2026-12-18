/** Keep these values aligned with `CategoryId` in `src/data/work.ts`. */
export const categories = [
  { title: 'Reels', value: 'reels' },
  { title: 'Fashion', value: 'fashion' },
  { title: 'BTS', value: 'bts' },
  { title: 'Scripted Ads', value: 'scripted-ads' },
  { title: 'Real Estate', value: 'real-estate' },
  { title: 'Photos', value: 'photos' },
  { title: 'Events', value: 'events' },
  { title: 'Videos', value: 'videos' },
] as const;

export const aspectOptions = [
  { title: '9:16', value: '9:16' },
  { title: '2:3', value: '2:3' },
  { title: '3:4', value: '3:4' },
  { title: '4:5', value: '4:5' },
  { title: '1:1', value: '1:1' },
  { title: '4:3', value: '4:3' },
  { title: '3:2', value: '3:2' },
  { title: '16:9', value: '16:9' },
] as const;

export const roleOptions = [
  { title: 'Shot', value: 'shot' },
  { title: 'Edited', value: 'edited' },
  { title: 'Both', value: 'both' },
] as const;
