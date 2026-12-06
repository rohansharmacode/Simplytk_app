/**
 * The alert settings form, as on simplytk.com/dashboard/alerts: the student's row in
 * `alert_subscriptions` (their own under row-level security) and the chip filters that edit it.
 * An empty list means "everything" to the website's alert sender.
 */

export type AlertSubscription = {
  sectors?: string[] | null;
  programme_types?: string[] | null;
  regions?: string[] | null;
  is_active?: boolean | null;
  opportunity_alerts?: boolean | null;
  opportunity_kinds?: string[] | null;
  weekly_digest?: boolean | null;
  streak_reminders?: boolean | null;
};

export type AlertForm = {
  sectors: string[];
  programmes: string[];
  regions: string[];
  isActive: boolean;
  opportunityAlerts: boolean;
  opportunityKinds: string[];
  weeklyDigest: boolean;
};

/** How many options a filter shows before the rest fold behind "more". */
export const VISIBLE_OPTIONS = 5;

/** The form for a saved row, or the website's defaults when there is none. */
export function formFrom(subscription: AlertSubscription | null): AlertForm {
  return {
    sectors: subscription?.sectors ?? [],
    programmes: subscription?.programme_types ?? [],
    regions: Array.isArray(subscription?.regions) && subscription.regions.length > 0 ? subscription.regions : ['uk'],
    isActive: subscription ? subscription.is_active !== false : true,
    opportunityAlerts: subscription?.opportunity_alerts === true,
    opportunityKinds: subscription?.opportunity_kinds ?? [],
    weeklyDigest: subscription?.weekly_digest !== false,
  };
}

/**
 * Pick or drop one option. Picking every option one by one collapses back to the empty
 * "everything" selection, so the two identical states never look different.
 */
export function toggleOption(selected: readonly string[], value: string, all: readonly string[]): string[] {
  const next = selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value];
  return next.length === all.length ? [] : next;
}

/** The options shown while folded: the first few, plus any that are picked. */
export function shownOptions(all: readonly string[], selected: readonly string[], expanded: boolean): string[] {
  return expanded ? [...all] : all.filter((value, index) => index < VISIBLE_OPTIONS || selected.includes(value));
}

/** How many options are folded away. */
export function hiddenCount(all: readonly string[], selected: readonly string[]): number {
  return all.filter((value, index) => index >= VISIBLE_OPTIONS && !selected.includes(value)).length;
}

function same(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && [...a].sort().join() === [...b].sort().join();
}

/** Whether the form differs from the saved row. With no row yet, saving is always offered. */
export function isDirty(form: AlertForm, subscription: AlertSubscription | null): boolean {
  if (!subscription) return true;
  const saved = formFrom(subscription);
  return (
    !same(form.sectors, saved.sectors) ||
    !same(form.programmes, saved.programmes) ||
    !same(form.regions, subscription.regions ?? ['uk']) ||
    form.isActive !== saved.isActive ||
    form.opportunityAlerts !== saved.opportunityAlerts ||
    !same(form.opportunityKinds, saved.opportunityKinds) ||
    form.weeklyDigest !== saved.weeklyDigest
  );
}

/** The row to save, as the website writes it. */
export function rowFrom(form: AlertForm, subscription: AlertSubscription | null): AlertSubscription {
  return {
    sectors: form.sectors,
    programme_types: form.programmes,
    regions: form.regions.length > 0 ? form.regions : ['uk'],
    is_active: form.isActive,
    opportunity_alerts: form.opportunityAlerts,
    // The column arrives with a migration; leaving it out while it is absent keeps saving working.
    ...(form.opportunityKinds.length > 0 || subscription?.opportunity_kinds !== undefined
      ? { opportunity_kinds: form.opportunityKinds }
      : {}),
    weekly_digest: form.weeklyDigest,
  };
}
