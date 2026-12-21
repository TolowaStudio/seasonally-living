export const usePathname = () => (globalThis as { __testPathname?: string }).__testPathname ?? "/";
export function notFound(): never { throw new Error('notFound'); }
