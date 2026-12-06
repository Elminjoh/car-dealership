import { NextResponse, type NextRequest } from "next/server";
import { PREVIEW_COOKIE, hasPreviewAccess, previewEnabled } from "@/lib/preview";

/**
 * Only used for preview mode (PREVIEW_PASSWORD set). Everything else - customer
 * and staff auth, permissions - is checked inside each page and server action.
 */
export function proxy(request: NextRequest) {
  if (!previewEnabled()) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  let response: NextResponse;

  if (pathname === "/preview-access" || hasPreviewAccess(request.cookies.get(PREVIEW_COOKIE)?.value)) {
    response = NextResponse.next();
  } else if (request.method === "GET" || request.method === "HEAD") {
    const url = new URL("/preview-access", request.url);
    if (pathname !== "/") url.searchParams.set("next", pathname + search);
    response = NextResponse.redirect(url);
  } else {
    response = new NextResponse("Preview access required", { status: 401 });
  }

  // Keep the preview out of Google even if the link gets passed around.
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
