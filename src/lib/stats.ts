import type { ProofNumbers } from "@/lib/i18n/dictionary";

interface SharedStats {
  projects?: number | null;
  yearsExperience?: number | null;
  clients?: number | null;
}

/**
 * The three shared numbers the proof line and `StatRow` show, from
 * `siteSettings.stats` (spec 0009, AC-13). Home and the footer both build
 * them here, so they can never differ. `null` unless all three are set.
 */
export function buildStats(
  stats: SharedStats | null | undefined,
): ProofNumbers | null {
  if (
    stats?.projects == null ||
    stats.yearsExperience == null ||
    stats.clients == null
  ) {
    return null;
  }
  return {
    projects: stats.projects,
    years: stats.yearsExperience,
    clients: stats.clients,
  };
}
