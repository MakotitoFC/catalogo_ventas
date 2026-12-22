'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { soles } from '@/lib/formato';
import type { DetalleProducto } from '@/lib/tipos';
import { useCarrito } from './Carrito';
import { ChevronLeft } from 'lucide-react';
import { useAvisos } from './Avisos';
import { Cantidad } from './ui';
import { colorCss } from '@/lib/colores';

export default function Ficha({ producto }: { producto: DetalleProducto }) {
  const { agregar } = useCarrito();
  const imagenes = producto.imagenes ?? [];
  const principal = useMemo(() => imagenes.findIndex((i) => i.es_principal), [imagenes]);
  const [foto, setFoto] = useState(Math.max(0, principal));
  const variantes = producto.variantes ?? [];
  const [varianteId, setVarianteId] = useState(variantes.find((v) => v.en_stock)?.variante_id ?? variantes[0]?.variante_id ?? '');
  const tallas = [...new Set(variantes.map((x) => x.talla).filter((t): t is string => !!t))];
  const colores = [...new Set(variantes.map((x) => x.color).filter((c): c is string => !!c))];
  const [cantidad, setCantidad] = useState(1);
  const { avisar } = useAvisos();
  const v = variantes.find((x) => x.variante_id === varianteId);
  const maxima = v ? Math.max(1, Math.min(v.stock, 99)) : 1;

  /** Elige la variante que corresponde a lo tocado: misma talla/color que la actual si existe; si no, la primera con lo tocado (mejor si hay stock). */
  function elegir(campo: 'talla' | 'color', valor: string) {
    const otro = campo === 'talla' ? 'color' : 'talla';
    const conValor = variantes.filter((x) => x[campo] === valor);
    const elegida =
      conValor.find((x) => x[otro] === v?.[otro] && x.en_stock) ??
      conValor.find((x) => x[otro] === v?.[otro]) ??
      conValor.find((x) => x.en_stock) ??
      conValor[0];
    if (elegida) { setVarianteId(elegida.variante_id); setCantidad(1); }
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
    avisar('Agregado al carrito.', { texto: 'Ver carrito', href: '/carrito' });
  }

  const actual = imagenes[foto];
  const descuento = v && v.tiene_oferta && v.precio_regular > v.precio_final ? Math.round((1 - v.precio_final / v.precio_regular) * 100) : 0;
  return (
    <div className="ficha">
      <div className="galeria">
        <Link href="/" className="redondo atras" aria-label="Volver"><ChevronLeft size={22} aria-hidden /></Link>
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
      <div className="datos hoja">
        <h1>{producto.nombre}</h1>
        {producto.descripcion ? <p className="descripcion">{producto.descripcion}</p> : null}
        {tallas.length > 1 ? (
          <div className="grupo-variante">
            <span className="grupo-titulo">Talla</span>
            <div className="chips" role="radiogroup" aria-label="Talla">
              {tallas.map((t) => (
                <button key={t} type="button" role="radio" aria-checked={v?.talla === t} className={`chip talla${v?.talla === t ? ' activo' : ''}`} disabled={!variantes.some((x) => x.talla === t && x.en_stock)} onClick={() => elegir('talla', t)}>
                  {t}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {colores.length > 1 ? (
          <div className="grupo-variante">
            <span className="grupo-titulo">Color{v?.color ? <b>{v.color}</b> : null}</span>
            <div className="chips" role="radiogroup" aria-label="Color">
              {colores.map((c) => {
                const css = colorCss(c);
                return (
                  <button key={c} type="button" role="radio" aria-checked={v?.color === c} aria-label={c} title={c} className={`muestra${v?.color === c ? ' activa' : ''}${css ? '' : ' sin-color'}`} disabled={!variantes.some((x) => x.color === c && x.en_stock)} onClick={() => elegir('color', c)}>
                    <span className="muestra-color" style={css ? { background: css } : undefined}>{css ? null : c.slice(0, 1).toUpperCase()}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
        <div className="fila-cantidad">
          <span className="grupo-titulo">Cantidad</span>
          <Cantidad etiqueta="Cantidad" valor={cantidad} max={maxima} onChange={setCantidad} />
        </div>
        <hr className="separador" />
        <div className="fila-compra">
          <div className="precio-hoja">
            <div className="precio-linea">
              {v ? <strong>{soles(v.precio_final * cantidad)}</strong> : null}
              {descuento > 0 ? <span className="descuento">-{descuento}%</span> : null}
            </div>
            {v && descuento > 0 ? <s>{soles(v.precio_regular * cantidad)}</s> : null}
          </div>
          <button className="boton" onClick={añadir} disabled={!v || !v.en_stock}>
            {v && !v.en_stock ? 'Agotado' : 'Agregar al carrito'}
          </button>
        </div>
      </div>
    </div>
  );
}
