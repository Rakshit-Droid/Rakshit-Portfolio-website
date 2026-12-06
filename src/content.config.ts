import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './src/content/projects' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    summary: z.string(),
    type: z.string(),
    date: z.string(),
    kinds: z.array(z.enum(['ai', 'automation', 'api', 'app'])).min(1),
    tools: z.array(z.string()),
    part: z.string(),
    steps: z.array(z.object({ name: z.string(), text: z.string() })),
    links: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
    // Set when the code can't be shared, so visitors aren't left looking for it.
    privateCode: z.boolean().default(false),
    privateCodeNote: z.string().default('The code is private because this is a live product. Happy to walk through how it works.'),
    shots: z.array(z.object({ image: image(), alt: z.string(), caption: z.string() })).default([]),
    // The headline results, shown large near the top: a before and after, and what it measures.
    highlights: z.array(z.object({ from: z.string().optional(), to: z.string(), label: z.string() })).default([]),
    proves: z.array(z.string()),
    crystal: z.enum(['tablet', 'spire', 'diamond', 'orb', 'kite', 'pyramid', 'prism', 'shield']),
    order: z.number(),
    draft: z.boolean().default(true),
    draftReason: z.string().optional(),
  }),
});

export const collections = { projects };
