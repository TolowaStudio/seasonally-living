import { NextResponse, type NextRequest } from "next/server";
import { hostDecision } from "@/lib/hosts";

// Host rules live in src/lib/hosts.ts (tested by scripts/check-hosts.ts).
export function proxy(request: NextRequest) {
  const d = hostDecision(request.headers.get("host") || "", request.nextUrl.pathname, request.nextUrl.search);
  if ("redirect" in d) return NextResponse.redirect(d.redirect, 301);
  if ("notFound" in d) {
    return new NextResponse("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex, nofollow" } });
  }
  const res = NextResponse.next();
  if (d.noindex) res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = {
  matcher: "/((?!_next/static|_next/image|favicon.ico).*)",
};
