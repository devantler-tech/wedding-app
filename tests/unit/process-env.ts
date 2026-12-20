// Resolve each key when read so a fixture can change process.env after importing a module.
export const env = new Proxy({} as Record<string, string | undefined>, {
	get(_target, prop: string) {
		return process.env[prop];
	}
});
