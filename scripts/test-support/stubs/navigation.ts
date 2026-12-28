export const usePathname = () => (globalThis as { __testPathname?: string }).__testPathname ?? "/";
// Mirrors Next: notFound() throws an error whose digest marks an HTTP 404 fallback.
export function notFound(): never {
  throw Object.assign(new Error("NEXT_HTTP_ERROR_FALLBACK;404"), { digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
}
export const useSearchParams = () => new URLSearchParams();
