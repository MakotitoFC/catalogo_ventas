import { ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { soles } from '@/lib/formato';
import type { TarjetaProducto as Tarjeta } from '@/lib/tipos';

export default function TarjetaProducto({ p }: { p: Tarjeta }) {
  return (
    <Link href={`/producto/${encodeURIComponent(p.slug || p.producto_id)}`} className={`tarjeta${p.en_stock ? '' : ' agotado'}`}>
      <div className="foto">
        {p.thumb_url ? <img src={p.thumb_url} alt={p.nombre} loading="lazy" /> : <span className="sin-foto">Sin foto</span>}
        {p.badge ? <span className="etiqueta">{p.badge}</span> : p.tiene_oferta ? <span className="etiqueta">Oferta</span> : null}
        {!p.en_stock ? <span className="etiqueta gris">Agotado</span> : null}
        <span className="esquina" aria-hidden><ShoppingBag size={16} /></span>
      </div>
      <div className="info">
        <div className="info-texto">
          <h3>{p.nombre}</h3>
          {p.categoria_nombre ? <small>{p.categoria_nombre}</small> : null}
          <p className="precio">
            <strong>{soles(p.precio_final)}</strong>
            {p.tiene_oferta && p.precio_regular > p.precio_final ? <s>{soles(p.precio_regular)}</s> : null}
          </p>
        </div>
      </div>
    </Link>
  );
}
