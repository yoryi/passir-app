import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const PUBLIC = ["/login", "/api/auth/login"];

function secret() {
  return new TextEncoder().encode(process.env.AUTH_SECRET || "");
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/icon") ||
    pathname.startsWith("/apple-icon") ||
    pathname.startsWith("/manifest") ||
    pathname.startsWith("/icons") ||
    pathname === "/passir-logo.png" ||
    pathname === "/sw.js"
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get("passir_session")?.value;
  let role: string | null = null;
  if (token) {
    try {
      const { payload } = await jwtVerify(token, secret());
      role = String(payload.role);
    } catch {
      role = null;
    }
  }

  if (PUBLIC.includes(pathname)) {
    if (role && pathname === "/login") {
      const home = role === "ADMIN" ? "/admin" : role === "PSICOLOGO" ? "/psicologo" : "/digitador";
      return NextResponse.redirect(new URL(home, request.url));
    }
    return NextResponse.next();
  }

  if (!role) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  if (pathname.startsWith("/admin") && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/", request.url));
  }
  if (pathname.startsWith("/digitador") && role !== "DIGITADOR") {
    return NextResponse.redirect(new URL("/", request.url));
  }
  if (pathname.startsWith("/psicologo") && role !== "PSICOLOGO") {
    return NextResponse.redirect(new URL("/", request.url));
  }
  if (pathname.startsWith("/api/admin") && role !== "ADMIN") {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }
  if (pathname.startsWith("/api/digitador") && role !== "DIGITADOR") {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }
  if (pathname.startsWith("/api/psicologo") && role !== "PSICOLOGO") {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
