import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    type: z.string(),
    date: z.string(),
    kinds: z.array(z.enum(['ai', 'automation', 'api', 'app'])).min(1),
    tools: z.array(z.string()),
    part: z.string(),
    steps: z.array(z.object({ name: z.string(), text: z.string() })),
    links: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
    proves: z.array(z.string()),
    seed: z.number(),
    order: z.number(),
    draft: z.boolean().default(true),
    draftReason: z.string().optional(),
  }),
});

export const collections = { projects };
