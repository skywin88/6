import type { NextRequest } from "next/server";

import { verifyViewerCookie, VIEWER_COOKIE_NAME } from "@/lib/viewer-auth";

export const INTERNAL_API_BASE =
  process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

/** Trich xuat dia chi IP that cua nguoi dung tu header proxy. */
export function resolveClientAddress(request: NextRequest): string | null {
  const cfConnectingIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfConnectingIp) return cfConnectingIp;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim() || null;
  return request.headers.get("x-real-ip")?.trim() || null;
}

/** Kiem tra request goc co dung HTTPS (qua x-forwarded-proto hoac protocol truc tiep) hay khong. */
export function isHttpsRequest(request: NextRequest): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const firstHop = forwardedProto ? forwardedProto.split(",")[0].trim().toLowerCase() : "";
  return firstHop === "https" || request.nextUrl.protocol === "https:";
}

const MULTI_PART_PUBLIC_SUFFIXES = new Set([
  "com.vn",
  "net.vn",
  "org.vn",
  "edu.vn",
  "gov.vn",
  "co.uk",
  "org.uk",
  "ac.uk",
  "co.jp",
  "com.au",
  "net.au",
  "org.au",
]);

const SHARED_HOST_SUFFIXES = [
  "pages.dev",
  "workers.dev",
  "vercel.app",
  "trycloudflare.com",
];

/**
 * Xac dinh thuoc tinh domain cua cookie theo host hien tai de dung chung giua apex va www/subdomain.
 * Tra ve undefined voi localhost, IP, hoac domain public suffix dung chung.
 */
export function resolveCookieDomain(request: Request | NextRequest): string | undefined {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const headerHost = forwardedHost || request.headers.get("host")?.trim() || "";
  const rawHost =
    headerHost || ("nextUrl" in request && request.nextUrl?.hostname ? request.nextUrl.hostname : "");

  if (!rawHost || rawHost.startsWith("[")) return undefined;
  const colonCount = (rawHost.match(/:/g) ?? []).length;
  if (colonCount > 1) return undefined;

  let host = rawHost.split(":")[0].trim().toLowerCase().replace(/\.+$/, "");
  if (!host) return undefined;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(host)
  ) {
    return undefined;
  }

  host = host.replace(/^www\./, "");
  if (SHARED_HOST_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`))) {
    return undefined;
  }

  const labels = host.split(".");
  if (labels.length < 2 || labels.some((label) => !label)) return undefined;

  const lastTwo = labels.slice(-2).join(".");
  if (MULTI_PART_PUBLIC_SUFFIXES.has(lastTwo)) {
    if (labels.length < 3) return undefined;
    return `.${labels.slice(-3).join(".")}`;
  }

  return `.${lastTwo}`;
}

/**
 * Tao tap header chuan de chuyen tiep toi backend:
 * gom x-viewer-token (tu cookie da ky neu da dang nhap), x-forwarded-for, user-agent va cf-ipcountry.
 */
export async function buildViewerForwardHeaders(
  request: NextRequest,
  extraHeaders: Record<string, string> = {},
): Promise<Record<string, string>> {
  const headers: Record<string, string> = { ...extraHeaders };

  const session = await verifyViewerCookie(request.cookies.get(VIEWER_COOKIE_NAME)?.value);
  if (session?.mode === "user" && session.backendToken) {
    headers["x-viewer-token"] = session.backendToken;
  }

  const address = resolveClientAddress(request);
  const agent = request.headers.get("user-agent");
  const country = request.headers.get("cf-ipcountry");

  if (address) headers["x-forwarded-for"] = address;
  if (agent) headers["user-agent"] = agent;
  if (country) headers["cf-ipcountry"] = country;

  return headers;
}
