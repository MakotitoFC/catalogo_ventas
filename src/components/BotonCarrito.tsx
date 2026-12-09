'use client';

import Link from 'next/link';
import { useCarrito } from './Carrito';

export default function BotonCarrito() {
  const { cantidadTotal, listo } = useCarrito();
  return (
    <Link href="/carrito" className="boton-carrito" aria-label={`Carrito, ${cantidadTotal} artículos`}>
      <span aria-hidden>🛍</span> Carrito{listo && cantidadTotal > 0 ? <b className="insignia">{cantidadTotal}</b> : null}
    </Link>
  );
}
