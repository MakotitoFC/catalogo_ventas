'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { soles } from '@/lib/formato';
import type { DetalleProducto } from '@/lib/tipos';
import { useCarrito } from './Carrito';

export default function Ficha({ producto }: { producto: DetalleProducto }) {
  const { agregar } = useCarrito();
  const imagenes = producto.imagenes ?? [];
  const principal = useMemo(() => imagenes.findIndex((i) => i.es_principal), [imagenes]);
  const [foto, setFoto] = useState(Math.max(0, principal));
  const variantes = producto.variantes ?? [];
  const [varianteId, setVarianteId] = useState(variantes.find((v) => v.en_stock)?.variante_id ?? variantes[0]?.variante_id ?? '');
  const [cantidad, setCantidad] = useState(1);
  const [agregado, setAgregado] = useState(false);
  const v = variantes.find((x) => x.variante_id === varianteId);
  const maxima = v ? Math.max(1, Math.min(v.stock, 99)) : 1;

  function etiqueta(x: (typeof variantes)[number]) {
    const partes = [x.talla, x.color].filter(Boolean);
    return (partes.length ? partes.join(' · ') : x.sku_variante) + (x.en_stock ? '' : ' (agotado)');
  }

  function añadir() {
    if (!v || !v.en_stock) return;
    agregar(
      {
        id: v.variante_id,
        tipo: 'VARIANTE',
        slug: producto.slug || producto.producto_id,
        nombre: producto.nombre,
        detalle: [v.talla, v.color].filter(Boolean).join(' · '),
        precio: Number(v.precio_final),
        imagen: imagenes[Math.max(0, principal)]?.url_thumb ?? imagenes[0]?.url_thumb ?? null,
      },
      Math.min(cantidad, maxima),
    );
    setAgregado(true);
  }

  const actual = imagenes[foto];
  return (
    <div className="ficha">
      <div className="galeria">
        <div className="foto grande">{actual ? <img src={actual.url_medium || actual.url_full} alt={producto.nombre} /> : <span className="sin-foto">Sin foto</span>}</div>
        {imagenes.length > 1 ? (
          <div className="miniaturas">
            {imagenes.map((i, n) => (
              <button key={i.id} className={n === foto ? 'activa' : ''} onClick={() => setFoto(n)} aria-label={`Ver foto ${n + 1}`}>
                <img src={i.url_thumb} alt="" />
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div className="datos">
        <h1>{producto.nombre}</h1>
        {v ? (
          <p className="precio grande">
            <strong>{soles(v.precio_final)}</strong>
            {v.tiene_oferta && v.precio_regular > v.precio_final ? <s>{soles(v.precio_regular)}</s> : null}
          </p>
        ) : null}
        {producto.descripcion ? <p className="descripcion">{producto.descripcion}</p> : null}
        {variantes.length > 1 ? (
          <label className="campo">
            Talla y color
            <select value={varianteId} onChange={(e) => { setVarianteId(e.target.value); setCantidad(1); setAgregado(false); }}>
              {variantes.map((x) => (
                <option key={x.variante_id} value={x.variante_id} disabled={!x.en_stock}>
                  {etiqueta(x)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className="campo corto">
          Cantidad
          <input type="number" min={1} max={maxima} value={cantidad} onChange={(e) => setCantidad(Math.max(1, Math.min(maxima, Number(e.target.value) || 1)))} />
        </label>
        <button className="boton" onClick={añadir} disabled={!v || !v.en_stock}>
          {v && !v.en_stock ? 'Agotado' : 'Agregar al carrito'}
        </button>
        {agregado ? (
          <p className="ok" role="status">
            Agregado. <Link href="/carrito">Ver carrito</Link>
          </p>
        ) : null}
      </div>
    </div>
  );
}
