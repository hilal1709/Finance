import { NextRequest, NextResponse } from "next/server";
import { backendRequest, sessionCookie } from "@/lib/backend";

const resources = new Set(["tasks", "assets", "equipment", "imports", "team", "analytics", "version"]);

async function forward(request: NextRequest, context: RouteContext<"/api/[...path]">) {
  const { path } = await context.params;
  const logout = path.join("/") === "auth/logout" && request.method === "POST";
  if ((!resources.has(path[0]) && !logout) || path.some((segment) => !/^[a-zA-Z0-9_-]+$/.test(segment))) {
    return NextResponse.json({ error: "Endpoint tidak ditemukan." }, { status: 404 });
  }

  if (request.method !== "GET") {
    const site = request.headers.get("sec-fetch-site");
    const origin = request.headers.get("origin");
    const host = request.headers.get("host") ?? request.nextUrl.host;
    if ((site && site !== "same-origin" && site !== "none") ||
      (origin && origin !== `https://${host}` && origin !== `http://${host}`)) {
      return NextResponse.json({ error: "Permintaan lintas situs ditolak." }, { status: 403 });
    }
  }

  const headers = new Headers({ Accept: "application/json" });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  const session = request.cookies.get(sessionCookie)?.value;
  if (session && /^[0-9a-f]{64}$/.test(session)) headers.set("Authorization", `Bearer ${session}`);

  const init: RequestInit & { duplex?: "half" } = { method: request.method, headers, signal: request.signal };
  if (request.body && request.method !== "GET") {
    init.body = request.body;
    init.duplex = "half";
  }

  try {
    const upstream = await backendRequest(`/api/${path.join("/")}${request.nextUrl.search}`, init);
    const response = new NextResponse(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
    if (logout && (upstream.ok || upstream.status === 401)) response.cookies.delete(sessionCookie);
    return response;
  } catch {
    return NextResponse.json({ error: "Backend sementara tidak tersedia." }, { status: 502 });
  }
}

export { forward as GET, forward as POST, forward as PATCH, forward as DELETE };
