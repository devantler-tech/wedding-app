/**
 * RSVP deadline handling.
 *
 * The cutoff is configured via the optional `RSVP_DEADLINE` environment
 * variable (an ISO 8601 timestamp with an offset, e.g. `2027-01-01T23:59:59+01:00`).
 * A bare date such as `2027-01-01` means midnight UTC at the start of that day,
 * which is 01:00 of that day in Denmark in winter, not the end of it. RSVP stays **open**
 * whenever the deadline is unset, empty, or unparseable, so a missing or
 * misconfigured value never silently locks guests out — closing is an explicit,
 * intentional act.
 */
export function isRsvpClosed(
	deadline: string | undefined | null,
	now: Date = new Date()
): boolean {
	if (!deadline) return false;
	const cutoff = new Date(deadline);
	if (Number.isNaN(cutoff.getTime())) return false;
	return now.getTime() > cutoff.getTime();
}
