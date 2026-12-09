import { NextResponse } from 'next/server';
import { llamar } from '@/lib/backend';
import { cabecerasCliente, respuestaError } from '@/lib/bff';
import { esUuid, exigirMismoOrigen, leerJson, limitar } from '@/lib/limite';
import type { PedidoCreado } from '@/lib/tipos';

type Item = { producto_variante_id?: unknown; producto_pack_id?: unknown; cantidad?: unknown };

// Texto permitido y su largo máximo. Todo lo demás se descarta: el precio nunca viaja desde el navegador.
const TEXTOS: Record<string, number> = {
  nombres_completo: 150,
  direccion: 250,
  referencia: 200,
  telefono: 20,
  email: 120,
  observacion_cliente: 300,
};

function error(mensaje: string) {
  return NextResponse.json({ error: mensaje }, { status: 400 });
}

export async function POST(req: Request) {
  const origen = exigirMismoOrigen(req);
  if (origen) return origen;
  const bloqueo = limitar(req, [
    { nombre: 'pedidos', max: 3, ventanaMs: 60_000 },
    { nombre: 'pedidos-hora', max: 12, ventanaMs: 3_600_000 },
  ]);
  if (bloqueo) return bloqueo;

  const b = (await leerJson(req, 10_000)) as Record<string, unknown> | null;
  if (!b) return error('Solicitud no válida.');
  const items = Array.isArray(b.items) ? (b.items as Item[]) : [];
  if (items.length === 0) return error('Tu carrito está vacío.');
  if (items.length > 30) return error('Hay demasiados productos en el pedido.');

  const limpios: Record<string, unknown>[] = [];
  for (const i of items) {
    const cantidad = Number(i.cantidad);
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 99) return error('Cantidad no válida.');
    if (esUuid(i.producto_pack_id)) limpios.push({ tipo_item: 'PACK', producto_pack_id: i.producto_pack_id, cantidad });
    else if (esUuid(i.producto_variante_id)) limpios.push({ tipo_item: 'VARIANTE', producto_variante_id: i.producto_variante_id, cantidad });
    else return error('Producto no válido.');
  }

  const tipo = typeof b.tipo_documento === 'string' ? b.tipo_documento : '';
  const numero = typeof b.numero_documento === 'string' ? b.numero_documento.trim() : '';
  const docOk = (tipo === '1' && /^\d{8}$/.test(numero)) || (tipo === '6' && /^\d{11}$/.test(numero)) || (tipo === '4' && /^[A-Za-z0-9]{9,12}$/.test(numero));
  if (!docOk) return error('Escribe un documento válido.');
  if (b.modalidad_entrega !== 'DELIVERY' && b.modalidad_entrega !== 'RECOJO_TIENDA') return error('Elige cómo recibirás tu pedido.');

  const cuerpo: Record<string, unknown> = { tipo_documento: tipo, numero_documento: numero, modalidad_entrega: b.modalidad_entrega, items: limpios };
  for (const [k, max] of Object.entries(TEXTOS)) {
    const v = b[k];
    if (typeof v === 'string' && v.trim()) cuerpo[k] = v.trim().slice(0, max);
  }
  if (typeof cuerpo.nombres_completo !== 'string') return error('Escribe tu nombre completo.');
  if (typeof cuerpo.telefono !== 'string' || (cuerpo.telefono as string).replace(/\D/g, '').length < 9) return error('Escribe un teléfono de 9 dígitos.');
  if (typeof cuerpo.email === 'string' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cuerpo.email)) return error('El correo no es válido.');
  const clave = req.headers.get('idempotency-key');

  try {
    const r = await llamar<PedidoCreado>('/pedidos', {
      metodo: 'POST',
      cuerpo,
      cabeceras: {
        ...cabecerasCliente(req),
        'Idempotency-Key': clave && /^[A-Za-z0-9-]{8,80}$/.test(clave) ? clave : undefined,
        'X-Turnstile-Token': typeof b.turnstile_token === 'string' ? b.turnstile_token : undefined,
      },
    });
    return NextResponse.json(r, { status: 201 });
  } catch (e) {
    return respuestaError(e);
  }
}
