import { NextResponse } from 'next/server';
import { obtenerFiltros } from '@/lib/backend';
import { respuestaError } from '@/lib/bff';
import { limitar } from '@/lib/limite';

export async function GET(req: Request) {
  const bloqueo = limitar(req, [{ nombre: 'filtros', max: 30, ventanaMs: 60_000 }]);
  if (bloqueo) return bloqueo;
  try {
    return NextResponse.json(await obtenerFiltros());
  } catch (e) {
    return respuestaError(e);
  }
}
