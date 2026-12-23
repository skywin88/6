import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getBackendBase(): string {
  return (
    process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080"
  );
}

/**
 * Proxy cong khai tra ma tran quyen nguoi xem 3 cot (khong cache) cho player ap cong chat luong.
 */
export async function GET() {
  try {
    const response = await fetch(`${getBackendBase()}/api/v1/streaming/viewer-permissions`, {
      cache: "no-store",
    });
    const responseType = response.headers.get("content-type") ?? "application/json; charset=utf-8";
    return new NextResponse(response.body, {
      status: response.status,
      headers: {
        "content-type": responseType,
        "cache-control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, status: 502, code: "UPSTREAM_ERROR", message: "Không kết nối được tới API." },
      { status: 502, headers: { "cache-control": "no-store" } },
    );
  }
}
