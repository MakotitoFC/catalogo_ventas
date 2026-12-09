'use client';

import Link from 'next/link';
import { useState } from 'react';
import { soles } from '@/lib/formato';
import type { Pack } from '@/lib/tipos';
import { useCarrito } from './Carrito';

/** El pack se vende completo: hay stock si cada componente alcanza para su cantidad. */
export function packEnStock(p: Pack): boolean {
  return p.componentes.length > 0 && p.componentes.every((c) => c.stock_disponible >= c.cantidad);
}

export default function TarjetaPack({ pack }: { pack: Pack }) {
  const { agregar } = useCarrito();
  const [agregado, setAgregado] = useState(false);
  const foto = pack.imagenes.find((i) => i.es_principal) ?? pack.imagenes[0];
  const hay = packEnStock(pack);
  const ahorro = pack.precio_regular > pack.precio_final;

  return (
    <article className={`tarjeta pack${hay ? '' : ' agotado'}`}>
      <div className="foto">
        {foto ? <img src={foto.url_medium || foto.url_thumb} alt={pack.nombre} loading="lazy" /> : <span className="sin-foto">Sin foto</span>}
        {ahorro ? <span className="etiqueta">Oferta</span> : null}
        {!hay ? <span className="etiqueta gris">Agotado</span> : null}
      </div>
      <div className="info">
        <h3>{pack.nombre}</h3>
        {pack.descripcion ? <small>{pack.descripcion}</small> : null}
        <ul className="componentes">
          {pack.componentes.map((c) => (
            <li key={c.producto_variante_id}>
              {c.cantidad} × {c.producto_nombre}
              {[c.talla, c.color].filter(Boolean).length ? ` (${[c.talla, c.color].filter(Boolean).join(' · ')})` : ''}
            </li>
          ))}
        </ul>
        <p className="precio">
          <strong>{soles(pack.precio_final)}</strong>
          {ahorro ? <s>{soles(pack.precio_regular)}</s> : null}
        </p>
        <button
          className="boton"
          disabled={!hay}
          onClick={() => {
            agregar({ id: pack.id, tipo: 'PACK', slug: pack.slug, nombre: pack.nombre, detalle: 'Pack', precio: Number(pack.precio_final), imagen: foto?.url_thumb ?? null });
            setAgregado(true);
          }}
        >
          {hay ? 'Agregar pack' : 'Agotado'}
        </button>
        {agregado ? (
          <p className="ok" role="status">
            Agregado. <Link href="/carrito">Ver carrito</Link>
          </p>
        ) : null}
      </div>
    </article>
  );
}
