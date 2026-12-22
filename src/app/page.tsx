import Link from 'next/link';
import ListaProductos from '@/components/ListaProductos';
import TarjetaPack from '@/components/TarjetaPack';
import { obtenerFiltros, obtenerPacks, obtenerProductos, obtenerPromociones } from '@/lib/backend';
import type { Filtros, OpcionFiltro, Pack, PaginaProductos, Promocion } from '@/lib/tipos';
import CategoriasFila from '@/components/CategoriasFila';

type Params = Promise<Record<string, string | string[] | undefined>>;

/** Enlace a una categoría conservando la búsqueda y los demás filtros. */
function enlaceCategoria(sp: Record<string, string | string[] | undefined>, id?: string) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    const x = uno(v);
    if (x && k !== 'categoria_id') q.set(k, x);
  }
  if (id) q.set('categoria_id', id);
  const t = q.toString();
  return t ? `/?${t}` : '/';
}

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

export default async function Inicio({ searchParams }: { searchParams: Params }) {
  const sp = await searchParams;
  const q = uno(sp.q);
  const consulta: Record<string, string> = {};
  if (q) consulta.q = q;
  if (uno(sp.ofertas) === '1') consulta.solo_ofertas = 'true';
  for (const campo of ['categoria_id', 'marca_id', 'talla_id', 'color_id']) {
    const v = uno(sp[campo]);
    if (v) consulta[campo] = v;
  }
  const filtrado = Object.keys(consulta).length > 0;

  let pagina: PaginaProductos = { items: [] };
  let promos: Promocion[] = [];
  let packs: Pack[] = [];
  let filtros: Filtros = { categorias: [], marcas: [], tallas: [], colores: [] };
  let fallo = false;
  try {
    const [p, pr, pk, fl] = await Promise.all([
      obtenerProductos(consulta),
      filtrado ? Promise.resolve([] as Promocion[]) : obtenerPromociones().catch(() => [] as Promocion[]),
      filtrado ? Promise.resolve([] as Pack[]) : obtenerPacks().catch(() => [] as Pack[]),
      obtenerFiltros().catch(() => filtros),
    ]);
    pagina = p;
    promos = pr;
    packs = pk;
    filtros = fl;
  } catch {
    fallo = true;
  }

  return (
    <>
      {promos.length > 0 ? (
        <section className="promos" aria-label="Promociones">
          {promos.slice(0, 3).map((p) => (
            <div key={p.id} className="promo">
              {p.banner_url ? <img src={p.banner_url} alt="" /> : null}
              <div className="promo-texto">
                <strong>{p.nombre}</strong>
                {p.descripcion ? <p>{p.descripcion}</p> : null}
              </div>
            </div>
          ))}
        </section>
      ) : null}

      <div className="hoja-inicio">
      {filtros.categorias.length > 0 ? (
        <section id="categorias" aria-label="Categorías">
          <h2>Categorías</h2>
          <CategoriasFila
            items={filtros.categorias.map((c) => ({ id: c.id, label: c.label, href: enlaceCategoria(sp, c.id) }))}
            activo={consulta.categoria_id}
            hrefTodas={enlaceCategoria(sp, undefined)}
          />
        </section>
      ) : null}

      {packs.length > 0 ? (
        <section id="packs" className="packs-vista" aria-label="Packs">
          <div className="carrusel">
            {packs.map((p) => (
              <TarjetaPack key={p.id} pack={p} />
            ))}
          </div>
        </section>
      ) : null}

      <div className="titulo-seccion">
        <h2>Productos</h2>
        {filtrado ? <Link href="/">Ver todo</Link> : null}
      </div>
      {fallo ? <p className="error">No pudimos cargar los productos. Inténtalo de nuevo en unos minutos.</p> : <ListaProductos key={JSON.stringify(consulta)} inicial={pagina} consulta={consulta} />}
      </div>
    </>
  );
}
