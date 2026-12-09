/**
 * Team Dropdown Options Configuration
 *
 * You can also override these via the `VITE_TEAMS` environment variable
 * (comma-separated) in `.env` or Vercel.
 */
export const CONFIGURED_TEAMS: readonly string[] = [
  'Sales',
  'Marketing',
  'Pre-sales',
  'Product',
  'Design',
];

function parseEnvTeams(): string[] {
  const raw = import.meta.env.VITE_TEAMS;
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return [];
  }

  return raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function getTeamOptions(): string[] {
  const fromEnv = parseEnvTeams();
  if (fromEnv.length > 0) {
    return fromEnv;
  }
  return [...CONFIGURED_TEAMS];
}
