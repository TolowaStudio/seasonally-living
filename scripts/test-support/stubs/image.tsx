import React from "react";
export default function Image({ src, alt }: { src: unknown; alt?: string }) { return React.createElement("img", { src: String(src), alt }); }
// PageHero builds its <picture> from getImageProps; the stub hands back a plain src/srcSet so it can render on the server.
export function getImageProps({ src, alt, loader }: { src: string; alt?: string; loader?: (p: { src: string; width: number }) => string }) {
  const url = loader ? loader({ src, width: 1290 }) : String(src);
  return { props: { src: url, srcSet: `${url} 1290w`, alt, style: {} } };
}
