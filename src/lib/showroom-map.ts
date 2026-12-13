/** Showroom map embed + directions URLs (SL-103). No imports — safe for check scripts. */

export const SHOWROOM_MAP_EMBED_QUERY =
  "Seasonally Living by Chim Chimney, 1407 Maiden Ln, Wenatchee, WA 98801";

export const showroomMapEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(SHOWROOM_MAP_EMBED_QUERY)}&output=embed`;

export const showroomDirectionsUrl =
  "https://www.google.com/maps/dir/?api=1&destination=Seasonally+Living+by+Chim+Chimney+1407+Maiden+Ln+Wenatchee+WA+98801";