import { getCollection } from 'astro:content';

/** Drafts and "to be confirmed" notes appear in local preview only, never in the built site. */
export const PREVIEW = import.meta.env.DEV;

export const site = {
  name: 'Rakshit Raj',
  line: 'I turn messy problems into working products.',
  description: 'Rakshit Raj builds working products: data tools, integrations and apps.',
  place: 'Hyderabad, India',
  zone: 'Indian Standard Time (UTC+5:30)',
  github: 'https://github.com/Rakshit-Droid' as string | null,
  // Fill these in once confirmed. Empty ones are left off the built site.
  email: 'rakshitraj006@gmail.com' as string | null,
  linkedin: 'https://www.linkedin.com/in/rakshitraj27/' as string | null,
  resume: '/resume/' as string | null,
  availability: '24/7' as string | null,
};

export const kinds = { ai: 'AI', automation: 'Automation', api: 'API', app: 'Apps' } as const;

export async function getProjects() {
  const all = await getCollection('projects', ({ data }) => PREVIEW || !data.draft);
  const used = new Set(all.map((p) => p.data.crystal));
  if (used.size < all.length) throw new Error('Two projects share a crystal. Give each its own.');
  return all.sort((a, b) => a.data.order - b.data.order);
}
