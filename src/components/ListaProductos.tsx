'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import TarjetaProducto from './TarjetaProducto';
import type { PaginaProductos, TarjetaProducto as Tarjeta } from '@/lib/tipos';

/** Primera página renderizada en el servidor; "Ver más" pide la siguiente por cursor a /api/productos. */
export default function ListaProductos({ inicial, consulta }: { inicial: PaginaProductos; consulta: Record<string, string> }) {
  const [items, setItems] = useState<Tarjeta[]>(inicial.items);
  const [cursor, setCursor] = useState<string | null>(inicial.has_more === false ? null : (inicial.next_cursor ?? null));
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function verMas() {
    if (!cursor) return;
    setCargando(true);
    setError(null);
    try {
      const q = new URLSearchParams({ ...consulta, cursor });
      const r = await fetch(`/api/productos?${q}`);
      const j = (await r.json()) as PaginaProductos & { error?: string };
      if (!r.ok) throw new Error(j.error ?? 'No se pudo cargar más.');
      setItems((prev) => [...prev, ...j.items]);
      setCursor(j.has_more === false ? null : (j.next_cursor ?? null));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar más.');
    } finally {
      setCargando(false);
    }
  }

  if (items.length === 0) return <p className="vacio">No encontramos productos con esa búsqueda.</p>;
  return (
    <>
      <div className="rejilla">
        {items.map((p) => (
          <TarjetaProducto key={p.producto_id} p={p} />
        ))}
      </div>
      {error ? <p className="error" role="alert">{error}</p> : null}
      {cursor ? (
        <div className="centro">
          <button className="boton secundario" onClick={verMas} disabled={cargando}>
            {cargando ? <><Loader2 size={16} className="girar" aria-hidden /> Cargando…</> : 'Ver más'}
          </button>
        </div>
      ) : null}
    </>
  );
}
