export const artworks = {
  postcard: {
    title: 'A boat between the pages',
    description:
      'An old cream postcard with a small cobalt drawing of a sailboat.',
    width: 708,
    height: 407,
  },
  'autumn-leaf': {
    title: 'An autumn keepsake',
    description:
      'A curled ochre leaf, its delicate veins catching the afternoon light.',
    width: 664,
    height: 322,
  },
  mountains: {
    title: 'A line of mountains',
    description: 'A small mountain range drawn in cobalt ink.',
    width: 680,
    height: 240,
  },
  'first-draft': {
    title: 'A first draft',
    description:
      'An old cobalt typewriter, a sheet of ivory paper, and an idea becoming a page.',
    width: 1254,
    height: 1254,
  },
  branch: {
    title: 'Leaves in the margins',
    description: 'A finely drawn leafy branch, in cobalt ink.',
    width: 1536,
    height: 1024,
  },
  village: {
    title: 'A village on the hillside',
    description:
      'An imagined hilltop village, its towers, paths, and cypress trees.',
    width: 1774,
    height: 887,
  },
  vase: {
    title: 'Porcelain and dried flowers',
    description: 'A blue-and-white ceramic vase with delicate dried stems.',
    width: 1024,
    height: 1536,
  },
  rio: {
    title: 'Rio de Janeiro',
    description: 'Sugarloaf Mountain, Urca, and Guanabara Bay.',
    width: 1774,
    height: 887,
  },
  'sao-paulo': {
    title: 'São Paulo',
    description: 'MASP and its suspended galleries above Avenida Paulista.',
    width: 1536,
    height: 1024,
  },
  singapore: {
    title: 'Singapore',
    description: 'Marina Bay Sands and the ArtScience Museum across the water.',
    width: 1536,
    height: 1024,
  },
  'new-york': {
    title: 'New York',
    description:
      'Central Park from above, with the Manhattan buildings surrounding it.',
    width: 1024,
    height: 1536,
  },
  paris: {
    title: 'Paris',
    description:
      'The Seine, a stone bridge, and the Eiffel Tower beyond the riverbank.',
    width: 1536,
    height: 1024,
  },
  notebook: {
    title: 'A place for words',
    description: 'A clothbound notebook, a ribbon, and a fountain pen.',
    width: 1536,
    height: 1024,
  },
} as const;
export type ArtworkKey = keyof typeof artworks;
