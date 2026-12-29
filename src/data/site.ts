export const navLinks = [
  { label: 'Writing', href: '/writings/' },
  { label: 'Books', href: '/books/' },
  { label: 'Contact', href: '#contact' },
];
export const footerLinks = [
  { label: 'Email', href: 'mailto:clacerda27@gsb.columbia.edu' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/clementelacerda' },
  { label: 'Strava', href: 'https://www.strava.com/athletes/7759885' },
  { label: 'X', href: 'https://x.com/cnmlml' },
  { label: 'RSS', href: '/rss.xml' },
];
export const intro = [
  'Brazilian. Based in New York.',
  'Finishing my second year at Columbia Business School. Building AI projects on the side.',
];
/** The stops on the train line outside the window. */
export const places = [
  { id: 'rio', name: 'Rio de Janeiro', note: 'BA Economics, IBMEC' },
  { id: 'saopaulo', name: 'São Paulo', note: 'Riza, Vectis and Stark Infra' },
  { id: 'singapore', name: 'Singapore', note: 'MSc Finance, NUS' },
  { id: 'newyork', name: 'New York', note: 'Columbia Business School, now' },
  {
    id: 'paris',
    name: 'Paris',
    note: 'A week that became an essay',
    href: '/writings/paris/',
  },
];
/** What is kept in the room. In 3D each can be picked up; without it they are a list. */
export const keepsakes = [
  {
    id: 'trophy',
    name: 'El Cruce, first place',
    text: 'Men 30 to 34. Three days of trail running around Bariloche, Argentina, in December 2026.',
    note: '88 km and 3,900 m of climbing, by my watch.',
  },
  {
    id: 'cruce',
    name: 'El Cruce, finisher',
    text: 'The 24th edition. The sky in the medal is cut away, so the room shows through.',
  },
  {
    id: 'rio',
    name: 'Maratona do Rio, 42K',
    text: 'Rio de Janeiro, 22 June 2025.',
    note: '3:05, by my watch.',
  },
  {
    id: 'poster',
    name: 'Intensity and consistency',
    text: 'Top 1% on Strava in hours logged and in days active, four years running. In 2026 that was 684 hours over 333 days.',
    note: 'Every ridge is a month of 2026, as high as its hours.',
  },
];
export const companies = [
  {
    name: 'DJ FleetworX',
    description: 'Truck upfitting.',
    href: 'https://djfleetworx.com/',
    linkName: 'DJ FleetworX',
  },
  {
    name: 'Riza',
    description: 'Asset management.',
    href: 'https://rizaasset.com/home',
    linkName: 'Riza',
  },
  {
    name: 'Stark Infra',
    description: 'Financial infrastructure.',
    href: 'https://starkinfra.com/en',
    linkName: 'Stark Infra',
  },
  {
    name: '486 Capital',
    description: 'Venture capital.',
    href: 'https://vectiscs.com.br/',
    linkName: 'Vectis',
  },
];
export const themes = {
  markets: { name: 'Markets', ink: '#8b3d4b' },
  people: { name: 'Work and people', ink: '#286861' },
  making: { name: 'Making and places', ink: '#76571c' },
} as const;
export type Theme = keyof typeof themes;
export const writingInks = [
  '#8b3d4b',
  '#99552d',
  '#704466',
  '#286861',
  '#4f6684',
  '#62623c',
  '#805b70',
  '#85652b',
  '#45596a',
  '#795140',
];
export function writingInk(id: string) {
  const known = [
    'legibility-at-scale',
    'does-the-right-tail-require-a-different-lens',
    'holding-two-ideas-in-tension',
    'drawing-and-the-art-of-letting-go',
    'everyone-needs-a-johnny',
    'questions',
    'costco-and-framing',
    'ramp-developing-the-ess-business-model',
    'hello-world',
    'paris',
  ];
  const index = known.indexOf(id);
  const hash = Array.from(id).reduce(
    (n, c) => (n * 31 + c.charCodeAt(0)) >>> 0,
    0,
  );
  return writingInks[(index < 0 ? hash : index) % writingInks.length];
}
