import type { BackupDocument } from '@/schemas/backup-document';
import { INSTAGRAM_LIMIT_ID, VIDEO_CATEGORY_LIMIT_ID, YOUTUBE_LIMIT_ID } from './visual-ids';

type Configuration = Pick<
  BackupDocument,
  'monitoringRules' | 'categories' | 'settings' | 'limits' | 'excludedHostnames'
>;

/** The sites of the visual seed, in the order the interval generator spreads them over the day. */
export const MONITORED_HOSTNAMES = [
  'facebook.com',
  'instagram.com',
  'youtube.com',
  'x.com',
  'reddit.com',
  'github.com',
] as const;

const CATEGORY_BY_HOSTNAME: Record<(typeof MONITORED_HOSTNAMES)[number], string> = {
  'facebook.com': 'category-social',
  'instagram.com': 'category-social',
  'x.com': 'category-social',
  'youtube.com': 'category-video',
  'reddit.com': 'category-news',
  'github.com': 'category-work',
};

const DISPLAY_NAME_BY_HOSTNAME: Record<(typeof MONITORED_HOSTNAMES)[number], string> = {
  'facebook.com': 'Facebook',
  'instagram.com': 'Instagram',
  'youtube.com': 'YouTube',
  'x.com': 'X',
  'reddit.com': 'Reddit',
  'github.com': 'GitHub',
};

function buildMonitoringRules(): Configuration['monitoringRules'] {
  return MONITORED_HOSTNAMES.map((hostname) => ({
    id: `rule-${hostname}`,
    hostnamePattern: hostname,
    displayName: DISPLAY_NAME_BY_HOSTNAME[hostname],
    enabled: true,
    categoryId: CATEGORY_BY_HOSTNAME[hostname],
  }));
}

function buildCategories(): Configuration['categories'] {
  return [
    { id: 'category-social', name: 'Redes sociais', color: '#ed4f8c' },
    { id: 'category-video', name: 'Vídeo', color: '#d67606' },
    { id: 'category-news', name: 'Notícias', color: '#4fb6f0' },
    { id: 'category-work', name: 'Trabalho', color: '#16724e' },
  ];
}

// Instagram is past its allowance today (block page), YouTube is near it (inside the 5-minute warning).
function buildLimits(): Configuration['limits'] {
  return [
    limit(INSTAGRAM_LIMIT_ID, 'rule', 'rule-instagram.com', 20, 'soft'),
    limit(YOUTUBE_LIMIT_ID, 'rule', 'rule-youtube.com', 40, 'hard'),
    limit(VIDEO_CATEGORY_LIMIT_ID, 'category', 'category-video', 90, 'soft'),
  ];
}

function limit(
  id: string,
  kind: 'rule' | 'category',
  targetId: string,
  allowanceMinutes: number,
  mode: 'soft' | 'hard',
): Configuration['limits'][number] {
  return {
    id,
    target: { kind, id: targetId },
    allowanceMinutes,
    mode,
    extraMinutes: 5,
    // The prototype's "Aviso antes" value; YouTube (4 minutes left) is inside it.
    warningMinutes: 5,
    enabled: true,
  };
}

/** Rules, categories, settings, limits and exclusions of the seed (no recorded time). */
export function buildVisualConfiguration(): Configuration {
  return {
    monitoringRules: buildMonitoringRules(),
    categories: buildCategories(),
    settings: {
      idleThresholdSeconds: 120,
      language: 'pt_BR',
      theme: 'system',
      trackIncognito: false,
      monitoringMode: 'all',
      fullscreenBehavior: 'normal',
      observedRetentionDays: 90,
    },
    limits: buildLimits(),
    excludedHostnames: ['bank.example.com'],
  };
}
