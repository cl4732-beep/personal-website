import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const writings = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/data/writings' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).optional(),
    draft: z.boolean().default(false),
    theme: z.enum(['markets', 'people', 'making']).optional(),
    /** The first words of the essay, exactly as written, for the typewriter. */
    opening: z.string().optional(),
    /** Where the train outside the window goes when this essay is played. */
    place: z
      .enum(['rio', 'saopaulo', 'singapore', 'newyork', 'paris'])
      .optional(),
    /** An unlisted essay keeps its address but is left out of the Writing page. */
    listed: z.boolean().default(true),
  }),
});

export const collections = { writings };
