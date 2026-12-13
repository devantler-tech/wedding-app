/**
 * Minimal RFC 4180 CSV serialization helpers.
 *
 * Kept generic (no domain knowledge) so the logic that has to be exactly right —
 * field escaping and line assembly — can be unit-tested in isolation.
 */

/** A leading character that makes a spreadsheet application read the cell as a formula. */
const FORMULA_LEAD = /^[=+\-@\t\r]/;

/**
 * Escape a single field per RFC 4180: quote it when it contains `"`, `,`, CR or LF.
 *
 * A value that starts like a formula is prefixed with `'` first, so a spreadsheet opening the
 * export shows it as the text it is (OWASP's CSV guidance). The file goes to people outside
 * the app, and some fields are free text typed by guests.
 */
export function escapeCsvField(value: string): string {
	const text = FORMULA_LEAD.test(value) ? `'${value}` : value;
	if (/["\r\n,]/.test(text)) {
		return `"${text.replace(/"/g, '""')}"`;
	}
	return text;
}

/**
 * Serialize a header row plus data rows into an RFC 4180 CSV string.
 * Uses CRLF line endings (the standard) and terminates the final row with CRLF.
 */
export function toCsv(headers: readonly string[], rows: readonly (readonly string[])[]): string {
	const lines = [headers, ...rows].map((row) => row.map(escapeCsvField).join(','));
	return lines.join('\r\n') + '\r\n';
}
