import { describe, expect, test } from 'vitest';

import { toastmasterContact } from '../../src/lib/server/toastmaster.js';

describe('toastmasterContact', () => {
	test('shows a Danish number without its country code, but dials it with one', () => {
		expect(toastmasterContact('Maja Eksempel', '+4512345678')).toEqual({
			name: 'Maja Eksempel',
			phone: '+4512345678',
			phoneLabel: '12 34 56 78'
		});
	});

	test('accepts surrounding and inner spaces', () => {
		expect(toastmasterContact(' Maja Eksempel ', ' +45 12 34 56 78\n')).toEqual({
			name: 'Maja Eksempel',
			phone: '+4512345678',
			phoneLabel: '12 34 56 78'
		});
	});

	test.each([
		[undefined, undefined],
		['Maja Eksempel', undefined],
		[undefined, '+4512345678'],
		['  ', '+4512345678'],
		['Maja Eksempel', '12345678'],
		['Maja Eksempel', '+45123456789'],
		['Maja Eksempel', '+45 12 34 56 7x']
	])('gives no contact details for name %j and phone %j', (name, phone) => {
		expect(toastmasterContact(name, phone)).toBeNull();
	});
});
