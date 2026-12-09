// Límite de solicitudes y comprobaciones de las rutas /api/* (el BFF) para que nadie pueda usarlas como
// puerta abierta al backend. El backend tiene su propio límite; este es la primera barrera.
//
// OJO: en Vercel cada instancia serverless tiene su propia memoria, así que este contador es "de mejor esfuerzo"
// (frena ráfagas desde una IP, no un ataque distribuido). Para algo más fuerte, activar Vercel Firewall (Rate Limiting)
// o un contador compartido (Upstash/Redis). Ver README.
import { NextResponse } from 'next/server';
import { ipCliente } from './bff';

const registros = new Map<string, number[]>();
let ultimaLimpieza = 0;

function limpiar(ahora: number) {
  if (ahora - ultimaLimpieza < 60_000) return;
  ultimaLimpieza = ahora;
  for (const [k, v] of registros) {
    if (v.length === 0 || ahora - v[v.length - 1] > 3_600_000) registros.delete(k);
  }
  // Tope de memoria: si hay demasiadas claves distintas, se vacía todo.
  if (registros.size > 20_000) registros.clear();
}

export type Regla = { nombre: string; max: number; ventanaMs: number };

/** `null` si puede pasar; una respuesta 429 si superó alguna regla. */
export function limitar(req: Request, reglas: Regla[]): NextResponse | null {
  const ahora = Date.now();
  limpiar(ahora);
  const ip = ipCliente(req) ?? 'sin-ip';
  let esperar = 0;
  for (const r of reglas) {
    const clave = `${r.nombre}|${r.ventanaMs}|${ip}`;
    const marcas = (registros.get(clave) ?? []).filter((t) => ahora - t < r.ventanaMs);
    if (marcas.length >= r.max) {
      esperar = Math.max(esperar, Math.ceil((r.ventanaMs - (ahora - marcas[0])) / 1000));
      registros.set(clave, marcas);
    } else {
      marcas.push(ahora);
      registros.set(clave, marcas);
    }
  }
  if (esperar > 0) {
    const res = NextResponse.json({ error: 'Demasiados intentos. Espera un momento y vuelve a probar.' }, { status: 429 });
    res.headers.set('Retry-After', String(esperar));
    return res;
  }
  return null;
}

/** Solo acepta POST que vienen de una página de este mismo sitio (no de otro dominio ni de un script suelto). */
export function exigirMismoOrigen(req: Request): NextResponse | null {
  const permitidos = new Set<string>();
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (host) permitidos.add(host);
  try {
    if (process.env.SITE_URL) permitidos.add(new URL(process.env.SITE_URL).host);
  } catch {
    /* SITE_URL mal escrita: se usa solo el host de la solicitud */
  }
  const origen = req.headers.get('origin');
  let ok = false;
  if (origen) {
    try {
      ok = permitidos.has(new URL(origen).host);
    } catch {
      ok = false;
    }
  }
  const sitio = req.headers.get('sec-fetch-site');
  if (!ok || (sitio && sitio !== 'same-origin' && sitio !== 'same-site')) {
    return NextResponse.json({ error: 'Solicitud no permitida.' }, { status: 403 });
  }
  return null;
}

/** Cuerpo JSON con tope de tamaño (para que no manden megas a un endpoint que espera pocos campos). */
export async function leerJson(req: Request, maxBytes = 8_000): Promise<unknown | null> {
  const largo = Number(req.headers.get('content-length') ?? 0);
  if (largo > maxBytes) return null;
  const texto = await req.text().catch(() => '');
  if (texto.length > maxBytes) return null;
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

export const esUuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
