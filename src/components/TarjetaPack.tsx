'use client';

import Link from 'next/link';
import { soles } from '@/lib/formato';
import type { Pack } from '@/lib/tipos';
import { useCarrito } from './Carrito';
import { ShoppingBag } from 'lucide-react';
import { useAvisos } from './Avisos';

/** El pack se vende completo: hay stock si cada componente alcanza para su cantidad. */
export function packEnStock(p: Pack): boolean {
  return p.componentes.length > 0 && p.componentes.every((c) => c.stock_disponible >= c.cantidad);
}

export default function TarjetaPack({ pack }: { pack: Pack }) {
  const { agregar } = useCarrito();
  const { avisar } = useAvisos();
  const foto = pack.imagenes.find((i) => i.es_principal) ?? pack.imagenes[0];
  const hay = packEnStock(pack);
  const ahorro = pack.precio_regular > pack.precio_final;

  return (
    <article className={`pack-card${hay ? '' : ' agotado'}`}>
      {foto ? <img className="pack-fondo" src={foto.url_medium || foto.url_thumb} alt="" loading="lazy" /> : null}
      {!hay ? <span className="etiqueta gris">Agotado</span> : ahorro ? <span className="etiqueta">Oferta</span> : null}
      <div className="pack-contenido">
        <h3>{pack.nombre}</h3>
        <p className="pack-desc">{pack.descripcion || `${pack.componentes.length} productos`}</p>
        <div className="pack-pie">
          <p className="precio">
            <strong>{soles(pack.precio_final)}</strong>
            {ahorro ? <s>{soles(pack.precio_regular)}</s> : null}
          </p>
          <button
            className="boton"
            disabled={!hay}
            onClick={() => {
              agregar({ id: pack.id, tipo: 'PACK', slug: pack.slug, nombre: pack.nombre, detalle: 'Pack', precio: Number(pack.precio_final), imagen: foto?.url_thumb ?? null });
              avisar(`${pack.nombre} agregado al carrito.`, { texto: 'Ver carrito', href: '/carrito' });
            }}
          >
            <ShoppingBag size={16} aria-hidden />
            {hay ? 'Agregar' : 'Agotado'}
          </button>
        </div>
      </div>
    </article>
  );
}
