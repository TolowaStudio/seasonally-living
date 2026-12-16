import React from "react";
export default function Image({ src, alt }: { src: unknown; alt?: string }) { return React.createElement("img", { src: String(src), alt }); }
