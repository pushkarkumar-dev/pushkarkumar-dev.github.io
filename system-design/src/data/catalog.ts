/* All designs in the order of the front page, joined with their running diagram (src/live/designs/<slug>.json). */
import { getCollection } from 'astro:content';
import { KINDS } from '../live/sim.js';

/* AI first, commerce last; long and short columns take turns, so the list has no hole in the middle */
export const CATEGORIES: [slug: string, label: string][] = [
  ['ai', 'AI Systems'], ['storage', 'Storage'], ['foundations', 'Foundations'], ['realtime', 'Real-time'], ['infra', 'Infra'],
  ['search-maps', 'Search & Maps'], ['social', 'Social'], ['media', 'Media'], ['commerce', 'Commerce'],
];
export const LEVELS: [slug: string, label: string][] = [['mid', 'Mid'], ['senior', 'Senior'], ['staff', 'Staff']];

/* names that are too long for a column; the full title stays in the link's label */
const SHORT: Record<string, string> = {
  'llm-serving': 'LLM Serving', 'ml-inference-pipeline': 'ML Model Serving', 'fraud-detection': 'Fraud Detection', 'content-moderation': 'Content Moderation', 'ab-testing-platform': 'A/B Testing', 'search-ranking': 'Search Ranking', 'recommendation-engine': 'Recommendations',
  'distributed-rate-limiter': 'Rate Limiter', 'distributed-unique-id-generator': 'Unique ID Generator', 'consistent-hashing': 'Consistent Hashing', 'notification-system': 'Notifications', 'top-k-trending': 'Top-K / Trending', 'distributed-kv-store': 'KV Store', 'distributed-locking-service': 'Locking Service',
  'api-gateway': 'API Gateway', 'cicd-pipeline': 'CI/CD Pipeline', 'distributed-job-scheduler': 'Job Scheduler', 'distributed-logging-system': 'Logging System', 'metrics-monitoring': 'Metrics & Monitoring', 'stream-processing': 'Stream Processing',
  'dropbox-google-drive': 'Dropbox / Drive', 'photo-storage-haystack': 'Photo Storage', 'hdfs-distributed-file-system': 'HDFS File System', 's3-object-storage': 'S3 Object Storage',
  'live-sports-scores': 'Live Sports Scores', 'multiplayer-game-backend': 'Multiplayer Game', 'collaborative-editor': 'Collaborative Editor', 'stock-trading-exchange': 'Stock Exchange',
  'typeahead-autocomplete': 'Typeahead', 'yelp-nearby-places': 'Yelp / Nearby', 'google-maps': 'Google Maps',
  'facebook-news-feed': 'Facebook Feed', 'linkedin-connections': 'LinkedIn', 'twitter-timeline': 'Twitter Timeline', 'whatsapp-messenger': 'WhatsApp', 'zoom-video-conferencing': 'Zoom',
  'twitch-live-streaming': 'Twitch', 'tiktok-reels': 'TikTok / Reels',
  'online-auction': 'Online Auction', 'amazon-product-catalog': 'Amazon Catalog', 'uber-ride-matching': 'Uber', 'stripe-payment-gateway': 'Stripe Payments',
};
/* the AI column in the order it should play; every other column goes from mid to staff */
const AI = ['llm-serving', 'ml-inference-pipeline', 'vector-database', 'recommendation-engine', 'fraud-detection', 'feature-store', 'search-ranking', 'content-moderation', 'ab-testing-platform'];

type Design = { one: string; numbers?: [string, string][]; nodes: Record<string, any>; links: any[]; flows: any[] };
const files = import.meta.glob<{ default: Design }>('../live/designs/*.json', { eager: true });
const designs = new Map(Object.entries(files).map(([path, file]) => [path.split('/').pop()!.replace('.json', ''), file.default]));

export async function getCatalog() {
  const all = (await getCollection('system-design')).map(({ id, data }) => {
    const design = designs.get(id) ?? null, plain = data.title.replace(/^Design (an? )?/, '');
    return {
      slug: id, title: data.title, plain, name: SHORT[id] ?? plain, category: data.category as string, level: data.difficulty as string,
      tags: data.tags, summary: data.summary, design, kinds: design ? [...new Set(Object.values(design.nodes).map((n) => n.k as string))] : [],
    };
  });
  const rank = (d: { level: string }) => LEVELS.findIndex(([l]) => l === d.level);
  return CATEGORIES.map(([slug, label]) => ({
    slug, label,
    items: all.filter((d) => d.category === slug).sort((a, b) => (slug === 'ai' ? AI.indexOf(a.slug) - AI.indexOf(b.slug) : rank(a) - rank(b) || a.name.localeCompare(b.name))),
  }));
}

/* the parts these systems are made of, most useful first; people and plain services are left out, because nearly every design has them */
const PARTS = ['brain', 'cache', 'queue', 'db', 'door', 'worker', 'edge', 'files', 'clock', 'outside'];
export const partName = (kind: string) => String((KINDS as Record<string, unknown[]>)[kind][0]);
export const partsOf = (items: { kinds: string[] }[]) => PARTS.map((kind) => ({ kind, name: partName(kind), n: items.filter((d) => d.kinds.includes(kind)).length })).filter((p) => p.n);
