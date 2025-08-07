import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const token = request.cookies.get("sb-access-token");
  const isProtectedRoute = request.nextUrl.pathname.startsWith("/sistema");

  if (isProtectedRoute && !token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

// Para proteger outras rotas, adicione mais condições em isProtectedRoute.
