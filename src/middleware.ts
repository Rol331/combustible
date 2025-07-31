import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Configurar las rutas que deben ser protegidas
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - assets (public assets)
     * - manifest.webmanifest (PWA manifest)
     * - sw.js (Service Worker)
     */
    "/((?!api|_next/static|_next/image|favicon.ico|assets|screenshots|icons|manifest.webmanifest|sw.js).*)",
  ],
};

export function middleware(request: NextRequest) {
  // Si es una solicitud para el Service Worker, servir directamente
  if (request.nextUrl.pathname === "/sw.js") {
    return NextResponse.next({
      headers: {
        "Content-Type": "application/javascript",
        "Service-Worker-Allowed": "/",
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  }

  // Verificar si el usuario está autenticado
  const token = request.cookies.get("auth_token")?.value;
  const isAuthPage = request.nextUrl.pathname === "/login";
  const isPublicPage = request.nextUrl.pathname.startsWith("/public");
  const isHomePage = request.nextUrl.pathname === "/home";
  const isSelectRolePage = request.nextUrl.pathname === "/select-role";

  // Verificar si la ruta es una de las rutas offline
  // "/panel",
  const isOfflinePage = [
    "/",
    "/panel",
    "/listareporte",
    "/chat",
    "/reporte",
    "/debug",
  ].includes(request.nextUrl.pathname);

  // Permitir acceso a páginas públicas y offline sin autenticación
  if (isPublicPage || isOfflinePage) {
    return NextResponse.next();
  }

  // Si el usuario no está autenticado y no está en la página de login, redirigir a login
  if (!token && !isAuthPage) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Si el usuario está autenticado y está en la página de login, redirigir al panel
  if (token && isAuthPage) {
    return NextResponse.redirect(new URL("/panel", request.url));
  }

  // Si el usuario está en select-role y está autenticado, permitir el acceso
  if (token && isSelectRolePage) {
    return NextResponse.next();
  }

  // Si el usuario está en home y está autenticado, permitir el acceso
  if (token && isHomePage) {
    return NextResponse.next();
  }

  return NextResponse.next();
}
