/* What the front page needs to play and search the designs. Only what the drawing uses: the explanations stay in the articles. */
import type { APIRoute } from 'astro';
import { getCatalog } from '../data/catalog';

export const GET: APIRoute = async () => {
  const out: Record<string, unknown> = {};
  for (const { slug, title, tags, summary, design } of (await getCatalog()).flatMap((c) => c.items)) {
    out[slug] = {
      title, tags, summary,
      ...(design && {
        one: design.one, numbers: design.numbers ?? [],
        design: {
          nodes: Object.fromEntries(Object.entries(design.nodes).map(([id, { what, spare, ...n }]) => [id, spare ? { ...n, spare: 1 } : n])),
          links: design.links,
          flows: design.flows.map((f) => ({ name: f.name, share: f.share, steps: f.steps.map(([a, b, , o]: any[]) => (o ? [a, b, '', o] : [a, b])) })),
        },
      }),
    };
  }
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
