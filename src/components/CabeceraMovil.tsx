'use client';

import { Search, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useCarrito } from './Carrito';
import VistaBusqueda from './VistaBusqueda';

/** Extremo derecho: buscar y carrito, juntos; cada uno con su lado exterior redondeado y el lado que los une recto. */
export function AccionesMovil() {
  const ruta = usePathname();
  const { cantidadTotal, listo } = useCarrito();
  const [buscando, setBuscando] = useState(false);
  // Al ir a otra página (por ejemplo al abrir un producto) la vista se cierra.
  useEffect(() => setBuscando(false), [ruta]);

  return (
    <>
      <div className="solo-movil cab-grupo" role="group" aria-label="Buscar y carrito">
        <button type="button" className="cab-boton cab-izq" aria-label="Buscar" onClick={() => setBuscando(true)}>
          <Search size={20} aria-hidden />
        </button>
        <Link href="/carrito" className="cab-boton cab-der" aria-label={`Carrito, ${cantidadTotal} artículos`}>
          <ShoppingBag size={20} aria-hidden />
          {listo && cantidadTotal > 0 ? <b className="insignia">{cantidadTotal}</b> : null}
        </Link>
      </div>
      {buscando ? <VistaBusqueda alCerrar={() => setBuscando(false)} /> : null}
    </>
  );
}
