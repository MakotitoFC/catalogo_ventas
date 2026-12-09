import { NextResponse } from 'next/server';
import { obtenerProductos } from '@/lib/backend';
import { respuestaError } from '@/lib/bff';
import { esUuid, limitar } from '@/lib/limite';

const IDS = ['categoria_id', 'marca_id', 'talla_id', 'color_id'];

export async function GET(req: Request) {
  const bloqueo = limitar(req, [{ nombre: 'productos', max: 60, ventanaMs: 60_000 }]);
  if (bloqueo) return bloqueo;

  const entrada = new URL(req.url).searchParams;
  const consulta: Record<string, string | undefined> = {};
  for (const k of IDS) {
    const v = entrada.get(k);
    if (v) {
      if (!esUuid(v)) return NextResponse.json({ error: 'Filtro no válido.' }, { status: 400 });
      consulta[k] = v;
    }
  }
  const q = entrada.get('q')?.trim();
  if (q) consulta.q = q.slice(0, 80);
  if (entrada.get('solo_ofertas') === 'true') consulta.solo_ofertas = 'true';
  const cursor = entrada.get('cursor');
  if (cursor) {
    if (cursor.length > 200) return NextResponse.json({ error: 'Cursor no válido.' }, { status: 400 });
    consulta.cursor = cursor;
  }
  // El tamaño de página lo decide este sitio, no el navegador.
  consulta.limit = '24';
  try {
    return NextResponse.json(await obtenerProductos(consulta));
  } catch (e) {
    return respuestaError(e);
  }
}
