"use client";

// next/image loader: every image is a Cloudinary public ID in the tolowa-studio cloud
// (e.g. "seasonally-living/brand/calspas/swim-pro-garden"). Cloudinary handles format,
// quality and resizing, so Cloud Run never spends CPU on images.
import { heroDeliveryUrl } from "./hero-src";

export default function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (/^https?:\/\//.test(src)) return src;
  const q = quality ? `q_${quality}` : "q_auto";
  if (q === "q_auto") return heroDeliveryUrl(src, width);
  const id = src.replace(/^\//, "");
  return heroDeliveryUrl(src, width).replace("q_auto", q);
}