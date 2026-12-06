/**
 * simplytk.com/track: the "Add to tracker" link in an alert email. It names the opening by
 * its id (`job`), or by firm and dedupe key (`company` and `key`), and `applied` marks it
 * applied rather than saved.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type TrackTarget =
  | { kind: 'job'; jobId: string; applied: boolean }
  | { kind: 'key'; companyId: string; key: string; applied: boolean }
  | null;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function trackTarget(params: {
  job?: string | string[];
  company?: string | string[];
  key?: string | string[];
  applied?: string | string[];
}): TrackTarget {
  const applied = first(params.applied) === 'true';
  const job = first(params.job);
  if (job && UUID.test(job)) return { kind: 'job', jobId: job.toLowerCase(), applied };
  const company = first(params.company);
  const key = first(params.key);
  if (company && UUID.test(company) && key) return { kind: 'key', companyId: company.toLowerCase(), key, applied };
  return null;
}
