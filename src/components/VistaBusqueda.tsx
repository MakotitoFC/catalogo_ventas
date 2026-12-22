'use client';

import { ChevronLeft, Search, SlidersHorizontal, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import TarjetaProducto from './TarjetaProducto';
import { Casilla, Desplegable } from './ui';
import type { Filtros, OpcionFiltro, PaginaProductos, TarjetaProducto as Tarjeta } from '@/lib/tipos';

// Lo ya pedido se guarda mientras la página siga abierta, para no repetir llamadas al volver a abrir la vista.
let filtrosCache: Filtros | null = null;
const productosCache = new Map<string, Tarjeta[]>();

async function pedirProductos(params: Record<string, string>): Promise<Tarjeta[]> {
  const r = await fetch(`/api/productos?${new URLSearchParams(params)}`);
  if (!r.ok) throw new Error('No se pudo cargar.');
  return ((await r.json()) as PaginaProductos).items;
}

/** Vista de búsqueda a pantalla completa: arriba "<" y el buscador ocupando la fila; abajo, cada categoría con sus productos. */
export default function VistaBusqueda({ alCerrar }: { alCerrar: () => void }) {
  const [q, setQ] = useState('');
  const [catalogo, setCatalogo] = useState<Filtros | null>(filtrosCache);
  const categorias = catalogo?.categorias ?? null;
  const [panel, setPanel] = useState(false);
  const [sel, setSel] = useState<Record<string, string>>({});
  const [ofertas, setOfertas] = useState(false);
  const [fallo, setFallo] = useState(false);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    campo.current?.focus();
    const previo = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!filtrosCache) {
      fetch('/api/filtros')
        .then((r) => (r.ok ? (r.json() as Promise<Filtros>) : Promise.reject()))
        .then((f) => {
          filtrosCache = f;
          setCatalogo(f);
        })
        .catch(() => setFallo(true));
    }
    return () => {
      document.body.style.overflow = previo;
    };
  }, []);

  const filtrosActivos = { ...Object.fromEntries(Object.entries(sel).filter(([, v]) => v)), ...(ofertas ? { solo_ofertas: 'true' } : {}) } as Record<string, string>;
  const hayFiltros = Object.keys(filtrosActivos).length > 0;
  const buscando = q.trim().length > 0 || hayFiltros;
  return (
    <div className="vista-busqueda" role="dialog" aria-label="Buscar">
      <div className="vista-fila">
        <button type="button" className="cab-boton vista-atras" aria-label="Volver" onClick={alCerrar}>
          <ChevronLeft size={22} aria-hidden />
        </button>
        <div className="vista-campo">
          <Search size={18} aria-hidden />
          <input ref={campo} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar productos" aria-label="Buscar" enterKeyHint="search" />
          {q ? (
            <button type="button" className="limpiar-vista" aria-label="Borrar búsqueda" onClick={() => { setQ(''); campo.current?.focus(); }}>
              <X size={16} aria-hidden />
            </button>
          ) : null}
          <button type="button" className={`icono-filtro${panel || hayFiltros ? ' activo' : ''}`} aria-label="Filtros" aria-expanded={panel} onClick={() => setPanel(!panel)}>
            <SlidersHorizontal size={20} aria-hidden />
            {hayFiltros ? <i className="punto" /> : null}
          </button>
        </div>
      </div>
      {panel && catalogo ? (
        <div className="vista-filtros">
          <div className="filtros-fila">
            {([['marca_id', 'Marca', catalogo.marcas], ['talla_id', 'Talla', catalogo.tallas], ['color_id', 'Color', catalogo.colores]] as const).map(([campo, titulo, opciones]) =>
              opciones.length === 0 ? null : (
                <Desplegable key={campo} compacto titulo={titulo} valor={sel[campo] ?? ''} opciones={opciones} onChange={(v) => setSel({ ...sel, [campo]: v })} />
              ),
            )}
          </div>
          <div className="acciones-filtro">
            <Casilla checked={ofertas} onChange={(e) => setOfertas(e.target.checked)}>Solo ofertas</Casilla>
            {hayFiltros ? <button type="button" className="boton secundario" onClick={() => { setSel({}); setOfertas(false); }}>Quitar filtros</button> : null}
          </div>
        </div>
      ) : null}
      <div className="vista-cuerpo">
        {buscando ? (
          <Resultados q={q.trim()} filtros={filtrosActivos} />
        ) : fallo ? (
          <p className="error">No pudimos cargar las categorías. Inténtalo de nuevo en unos minutos.</p>
        ) : !categorias ? (
          <p className="vacio">Cargando…</p>
        ) : (
          categorias.map((c) => <SeccionCategoria key={c.id} categoria={c} alElegir={alCerrar} />)
        )}
      </div>
    </div>
  );
}

function Resultados({ q, filtros }: { q: string; filtros: Record<string, string> }) {
  const clave = JSON.stringify(filtros);
  const [items, setItems] = useState<Tarjeta[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    setItems(null);
    setError(false);
    const t = setTimeout(() => {
      pedirProductos({ ...(q ? { q } : {}), ...(JSON.parse(clave) as Record<string, string>) }).then(setItems).catch(() => setError(true));
    }, 300);
    return () => clearTimeout(t);
  }, [q, clave]);
  if (error) return <p className="error">No pudimos buscar. Inténtalo de nuevo.</p>;
  if (!items) return <p className="vacio">Buscando…</p>;
  if (items.length === 0) return <p className="vacio">No encontramos productos con esa búsqueda.</p>;
  return (
    <>
      <h2 className="vista-titulo">Resultados</h2>
      <div className="rejilla">
        {items.map((p) => (
          <TarjetaProducto key={p.producto_id} p={p} />
        ))}
      </div>
    </>
  );
}

/** Una categoría: su título y sus productos; los pide cuando la sección se acerca a la pantalla. */
function SeccionCategoria({ categoria, alElegir }: { categoria: OpcionFiltro; alElegir: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const [items, setItems] = useState<Tarjeta[] | null>(productosCache.get(categoria.id) ?? null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (items) return;
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entradas) => {
        if (!entradas.some((e) => e.isIntersecting)) return;
        obs.disconnect();
        pedirProductos({ categoria_id: categoria.id })
          .then((lista) => {
            productosCache.set(categoria.id, lista);
            setItems(lista);
          })
          .catch(() => setError(true));
      },
      { rootMargin: '200px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [categoria.id, items]);

  // Una categoría sin productos no se muestra.
  if (items && items.length === 0) return null;
  return (
    <section ref={ref} className="vista-seccion">
      <div className="titulo-seccion">
        <h2 className="vista-titulo">{categoria.label}</h2>
        <Link href={`/?categoria_id=${categoria.id}`} onClick={alElegir}>Ver todos</Link>
      </div>
      {error ? (
        <p className="error">No se pudo cargar.</p>
      ) : !items ? (
        <p className="vacio">Cargando…</p>
      ) : (
        <div className="fila-productos">
          {items.slice(0, 10).map((p) => (
            <TarjetaProducto key={p.producto_id} p={p} />
          ))}
        </div>
      )}
    </section>
  );
}
