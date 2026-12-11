/** One-time WebGL capability probe (avoids creating a context on every React render). */
let cached: boolean | undefined;

export function probeWebglAvailable(): boolean {
  if (cached !== undefined) return cached;
  if (typeof window === "undefined") {
    cached = false;
    return cached;
  }
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl", { failIfMajorPerformanceCaveat: true }) ??
      canvas.getContext("experimental-webgl", { failIfMajorPerformanceCaveat: true })) as WebGLRenderingContext | null;
    if (gl) {
      const lose = gl.getExtension("WEBGL_lose_context");
      lose?.loseContext();
    }
    cached = !!gl;
  } catch {
    cached = false;
  }
  return cached;
}

let clientHydrated = false;
const clientHydratedListeners = new Set<() => void>();

/** After first client tick, flips true so WebGL UI does not use the SSR no-WebGL branch during hydration. */
export function subscribeClientHydrated(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  clientHydratedListeners.add(onStoreChange);
  queueMicrotask(() => {
    if (clientHydrated) return;
    clientHydrated = true;
    for (const listener of clientHydratedListeners) listener();
  });
  return () => clientHydratedListeners.delete(onStoreChange);
}

export function getClientHydratedSnapshot(): boolean {
  return clientHydrated;
}

export function getClientHydratedServerSnapshot(): boolean {
  return false;
}