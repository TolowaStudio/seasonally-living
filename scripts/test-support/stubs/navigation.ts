export const usePathname = () => (globalThis as { __testPathname?: string }).__testPathname ?? "/";
