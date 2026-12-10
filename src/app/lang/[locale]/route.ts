import { NextResponse, type NextRequest } from "next/server";
import { isLocale, siteConfig } from "@/config/site";
import { safeNextPath } from "@/i18n/safe-next";

// GET /lang/ms?next=/how-it-works sets the language cookie and returns to the page. Works without JavaScript.
// The Location header stays relative so the redirect is correct behind the reverse proxy.
export async function GET(request: NextRequest, context: { params: Promise<{ locale: string }> }) {
  const { locale } = await context.params;
  const next = safeNextPath(request.nextUrl.searchParams.get("next"));
  const response = new NextResponse(null, { status: 303, headers: { Location: next, "Cache-Control": "no-store" } });
  if (isLocale(locale)) {
    response.cookies.set(siteConfig.localeCookie, locale, {
      path: "/",
      sameSite: "lax",
      maxAge: siteConfig.localeCookieMaxAgeDays * 24 * 60 * 60,
    });
  }
  return response;
}
