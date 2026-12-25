export interface ToastmasterContact {
	name: string;
	phone: string;
	phoneLabel: string;
}

const DANISH_PHONE = /^\+45(\d{2})(\d{2})(\d{2})(\d{2})$/;

/**
 * The toastmaster's contact details, for signed-in guests only.
 *
 * They are personal data and this repository is public, so they come from the
 * environment. Without a name and a Danish number in the form +4512345678
 * there is nothing to show, and the page leaves the contact line out.
 */
export function toastmasterContact(
	name: string | undefined,
	phone: string | undefined
): ToastmasterContact | null {
	const fullName = name?.trim();
	const number = phone?.replace(/\s/g, '') ?? '';
	const digits = DANISH_PHONE.exec(number);
	if (!fullName || !digits) return null;
	return { name: fullName, phone: number, phoneLabel: digits.slice(1).join(' ') };
}
