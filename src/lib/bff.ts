// Ayudas para las rutas /api/* de este sitio (el BFF): reenvían la IP real del cliente para que el límite de
// solicitudes del backend cuente por persona y no por el servidor de Vercel, y traducen los errores.
import { NextResponse } from 'next/server';
import { ErrorBackend } from './backend';

export function ipCliente(req: Request): string | undefined {
  const xff = req.headers.get('x-forwarded-for');
  return xff?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || undefined;
}

export function cabecerasCliente(req: Request): Record<string, string | undefined> {
  const ip = ipCliente(req);
  return { 'X-Forwarded-For': ip, 'X-Real-IP': ip, 'User-Agent': req.headers.get('user-agent') ?? undefined };
}

export function respuestaError(e: unknown): NextResponse {
  if (e instanceof ErrorBackend) {
    const res = NextResponse.json({ error: mensajeAmigable(e) }, { status: e.estado });
    if (e.retryAfter) res.headers.set('Retry-After', e.retryAfter);
    return res;
  }
  return NextResponse.json({ error: 'No se pudo conectar con la tienda. Inténtalo en unos minutos.' }, { status: 502 });
}

function mensajeAmigable(e: ErrorBackend): string {
  if (e.estado === 429) return 'Demasiados intentos. Espera un momento y vuelve a probar.';
  if (e.estado === 409) return e.message || 'No hay stock suficiente de alguno de los productos.';
  if (e.estado === 403) return 'La tienda no puede atender esta solicitud ahora.';
  if (e.estado >= 500) return 'La tienda tuvo un problema. Inténtalo en unos minutos.';
  return e.message;
}
