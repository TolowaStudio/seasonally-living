export const state: { settings: Record<string, unknown> } = { settings: {} };
export async function getSettings() { return state.settings; }
