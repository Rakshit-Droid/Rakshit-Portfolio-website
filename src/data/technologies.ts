/**
 * Technologies shown on the About page.
 *
 * To add one, put its name in quotes inside a group, followed by a comma.
 * To add a group, copy a whole line and change the name. Empty groups are hidden.
 * A name that matches a published project's "tools" links to that project by itself.
 */
export const technologies: Record<string, string[]> = {
  'Languages': ['TypeScript'],
  'Websites and apps': ['React', 'Next.js', 'Astro', 'React Native', 'Expo', 'Tailwind CSS', 'Vite', 'TanStack Query', 'Recharts', 'Web Workers'],
  '3D and graphics': ['Three.js', 'WebGL'],
  'Servers and data': ['Node.js', 'Fastify', 'PostgreSQL', 'SQLite', 'Firebase', 'Zod'],
  'Automation': ['n8n'],
  'Hosting and tools': ['Google Cloud Console', 'Vercel', 'Cloudflare Workers', 'Railway', 'Git', 'GitHub'],
};
