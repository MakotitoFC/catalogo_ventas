// Acceso al backend SOLO desde el servidor de Next.js (BFF). La URL del backend y X-Catalog-Key
// no salen de aquí: el navegador habla únicamente con este sitio.
import type { DetalleProducto, Filtros, PaginaProductos, Pack, Promocion, Tienda } from './tipos';

function config() {
  const base = (process.env.BACKEND_URL ?? '').replace(/\/+$/, '');
  const slug = process.env.CATALOG_SLUG ?? '';
  if (!base || !slug) throw new Error('Faltan BACKEND_URL o CATALOG_SLUG en las variables de entorno.');
  return { base, slug, key: process.env.CATALOG_KEY ?? '', origen: process.env.SITE_URL ?? '' };
}

export class ErrorBackend extends Error {
  constructor(public estado: number, message: string, public retryAfter?: string | null) {
    super(message);
  }
}

export type OpcionesLlamada = {
  metodo?: 'GET' | 'POST';
  cuerpo?: unknown;
  consulta?: Record<string, string | undefined>;
  cabeceras?: Record<string, string | undefined>;
  /** Segundos de caché en el servidor; 0 = sin caché. */
  revalidar?: number;
};

export async function llamar<T>(ruta: string, o: OpcionesLlamada = {}): Promise<T> {
  const { base, slug, key, origen } = config();
  const url = new URL(`${base}/api/public/v1/catalogo/${encodeURIComponent(slug)}${ruta}`);
  for (const [k, v] of Object.entries(o.consulta ?? {})) if (v) url.searchParams.set(k, v);
  const cabeceras: Record<string, string> = { Accept: 'application/json' };
  if (key) cabeceras['X-Catalog-Key'] = key;
  if (origen) cabeceras['Origin'] = origen;
  if (o.cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json';
  for (const [k, v] of Object.entries(o.cabeceras ?? {})) if (v) cabeceras[k] = v;
  let res: Response;
  try {
    res = await fetch(url, {
      method: o.metodo ?? 'GET',
      headers: cabeceras,
      body: o.cuerpo === undefined ? undefined : JSON.stringify(o.cuerpo),
      ...(o.revalidar && o.revalidar > 0 ? { next: { revalidate: o.revalidar } } : { cache: 'no-store' as const }),
    });
  } catch {
    // El servidor no responde (apagado o sin red): se avisa con un error controlado, no con un "fetch failed" suelto.
    throw new ErrorBackend(503, 'No hay conexión con el servidor.');
  }
  if (!res.ok) {
    let mensaje = '';
    try {
      const j = await res.json();
      mensaje = typeof j?.error === 'string' ? j.error : typeof j?.message === 'string' ? j.message : '';
    } catch {
      /* sin cuerpo */
    }
    throw new ErrorBackend(res.status, mensaje || `El servidor respondió ${res.status}.`, res.headers.get('Retry-After'));
  }
  return (await res.json()) as T;
}

export const obtenerTienda = () => llamar<Tienda>('/info', { revalidar: 60 });

export function obtenerProductos(consulta: Record<string, string | undefined>) {
  return llamar<PaginaProductos>('/productos', { consulta, revalidar: 30 });
}

export const obtenerProducto = (idOSlug: string) => llamar<DetalleProducto>(`/productos/${encodeURIComponent(idOSlug)}`, { revalidar: 30 });

export async function obtenerFiltros(): Promise<Filtros> {
  const f = await llamar<Partial<Filtros>>('/filtros', { revalidar: 300 });
  return { categorias: f.categorias ?? [], marcas: f.marcas ?? [], tallas: f.tallas ?? [], colores: f.colores ?? [] };
}

export async function obtenerPacks(): Promise<Pack[]> {
  const r = await llamar<{ items?: Pack[] }>('/packs', { revalidar: 60 });
  return (r.items ?? []).map((p) => ({ ...p, imagenes: p.imagenes ?? [], componentes: p.componentes ?? [] }));
}

export async function obtenerPromociones(): Promise<Promocion[]> {
  const r = await llamar<{ items?: Promocion[] }>('/promociones', { revalidar: 60 });
  return r.items ?? [];
}
