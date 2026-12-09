import { NextResponse } from 'next/server';
import { llamar } from '@/lib/backend';
import { cabecerasCliente, respuestaError } from '@/lib/bff';
import { exigirMismoOrigen, leerJson, limitar } from '@/lib/limite';
import type { DatosCliente } from '@/lib/tipos';

/** Largo válido de cada tipo: DNI 8 dígitos, RUC 11 dígitos, carnet de extranjería 9 a 12 caracteres. */
function documentoValido(tipo: string, numero: string): boolean {
  if (tipo === '1') return /^\d{8}$/.test(numero);
  if (tipo === '6') return /^\d{11}$/.test(numero);
  if (tipo === '4') return /^[A-Za-z0-9]{9,12}$/.test(numero);
  return false;
}

export async function POST(req: Request) {
  const origen = exigirMismoOrigen(req);
  if (origen) return origen;
  // Esta consulta puede costar dinero (APISUNAT) y expone datos de personas: límite estricto por IP.
  const bloqueo = limitar(req, [
    { nombre: 'consulta', max: 6, ventanaMs: 60_000 },
    { nombre: 'consulta-hora', max: 40, ventanaMs: 3_600_000 },
  ]);
  if (bloqueo) return bloqueo;

  const b = (await leerJson(req, 1_000)) as { tipo_documento?: unknown; numero_documento?: unknown; turnstile_token?: unknown } | null;
  const tipo = typeof b?.tipo_documento === 'string' ? b.tipo_documento : '';
  const numero = typeof b?.numero_documento === 'string' ? b.numero_documento.trim() : '';
  if (!documentoValido(tipo, numero)) {
    return NextResponse.json({ error: 'Escribe un documento válido.' }, { status: 400 });
  }
  try {
    const r = await llamar<DatosCliente>('/consulta-documento', {
      metodo: 'POST',
      cuerpo: { tipo_documento: tipo, numero_documento: numero },
      cabeceras: { ...cabecerasCliente(req), 'X-Turnstile-Token': typeof b?.turnstile_token === 'string' ? b.turnstile_token : undefined },
    });
    return NextResponse.json(r);
  } catch (e) {
    return respuestaError(e);
  }
}
