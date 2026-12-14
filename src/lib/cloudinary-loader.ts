"use client";

// next/image loader: every image is a Cloudinary public ID in the tolowa-studio cloud
// (e.g. "seasonally-living/brand/calspas/swim-pro-garden"). Cloudinary handles format,
// quality and resizing, so Cloud Run never spends CPU on images.
import { CLOUDINARY_BASE } from "./cloudinary";
import { heroSrc, isLocalHero } from "./hero-src";
import { isGenericPreOwnedTub, preOwnedImageUrl } from "./pre-owned-imagery";

export default function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (/^https?:\/\//.test(src)) return src;
  if (isLocalHero(src)) return heroSrc(src, width);
  const q = quality ? `q_${quality}` : "q_auto";
  const id = src.replace(/^\//, "");
  if (isGenericPreOwnedTub(id)) return preOwnedImageUrl(id, width, quality ?? "auto");
  return `${CLOUDINARY_BASE}/f_auto,${q},c_limit,w_${width}/${id}`;
}