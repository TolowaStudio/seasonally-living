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