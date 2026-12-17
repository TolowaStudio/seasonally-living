import React from "react";
export default function Image({ src, alt }: { src: unknown; alt?: string }) { return React.createElement("img", { src: String(src), alt }); }
export function getImageProps(p: { src: unknown; alt?: string }) { return { props: { src: String(p.src), alt: p.alt, srcSet: String(p.src), style: {} } }; }
