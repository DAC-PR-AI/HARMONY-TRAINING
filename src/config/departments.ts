/**
 * Department Dropdown Options Configuration
 *
 * Official DAC Developers department options.
 * You can also override these via the `VITE_DEPARTMENTS` environment variable
 * (comma-separated) in `.env` or Vercel.
 */
export const CONFIGURED_DEPARTMENTS: readonly string[] = [
  'SALES',
  'PRE SALES',
  'NRI SALES',
  'CP SALES',
  'MARKETING',
  'DESIGN',
  'LEAD AUDIT',
  'PRODUCT',
];

function parseEnvDepartments(): string[] {
  const raw = import.meta.env.VITE_DEPARTMENTS;
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return [];
  }

  return raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function getDepartmentOptions(): string[] {
  const fromEnv = parseEnvDepartments();
  if (fromEnv.length > 0) {
    return fromEnv;
  }
  return [...CONFIGURED_DEPARTMENTS];
}
