'use client';

import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useCarrito } from './Carrito';

export default function BotonCarrito() {
  const { cantidadTotal, listo } = useCarrito();
  return (
    <Link href="/carrito" className="boton-carrito" aria-label={`Carrito, ${cantidadTotal} artículos`}>
      <ShoppingBag size={20} aria-hidden />
      <span className="texto-carrito">Carrito</span>
      {listo && cantidadTotal > 0 ? <b className="insignia">{cantidadTotal}</b> : null}
    </Link>
  );
}
