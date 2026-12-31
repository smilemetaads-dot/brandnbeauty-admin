import {previewGate,applyPreviewCookie} from "@/lib/commerce-preview-gate";
import { type NextRequest, NextResponse } from "next/server";

const ADMIN_TOKEN_COOKIE = "brandnbeauty_admin_token";

function isPublicAsset(pathname: string) {
  return (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/api/") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    /\.(?:css|js|map|png|jpg|jpeg|gif|webp|svg|ico|woff|woff2|ttf|otf)$/i.test(
      pathname,
    )
  );
}

function existingAdminMiddleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isPublicAsset(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get(ADMIN_TOKEN_COOKIE)?.value;
  const isLoginRoute = pathname === "/login";

  if (!token && !isLoginRoute) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);

    return NextResponse.redirect(loginUrl);
  }

  if (token && isLoginRoute) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/dashboard";
    dashboardUrl.search = "";

    return NextResponse.redirect(dashboardUrl);
  }

  return NextResponse.next();
}


export async function middleware(request:NextRequest){const gate=await previewGate(request);if(gate.deny)return gate.deny;const path=request.nextUrl.pathname;if(path.startsWith("/legacy-workspaces")||path.startsWith("/api/")&&!path.startsWith("/api/commerce-stage/php/"))return new NextResponse("Not available in commerce QA",{status:404});return applyPreviewCookie(existingAdminMiddleware(request),gate.issue);}
export const config={matcher:["/:path*"]};
