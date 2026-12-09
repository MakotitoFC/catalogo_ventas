import Link from 'next/link';
import ListaProductos from '@/components/ListaProductos';
import TarjetaPack from '@/components/TarjetaPack';
import { obtenerFiltros, obtenerPacks, obtenerProductos, obtenerPromociones } from '@/lib/backend';
import type { Filtros, OpcionFiltro, Pack, PaginaProductos, Promocion } from '@/lib/tipos';

type Params = Promise<Record<string, string | string[] | undefined>>;

const FILTROS = [
  { campo: 'categoria_id', lista: 'categorias', titulo: 'Categoría' },
  { campo: 'marca_id', lista: 'marcas', titulo: 'Marca' },
  { campo: 'talla_id', lista: 'tallas', titulo: 'Talla' },
  { campo: 'color_id', lista: 'colores', titulo: 'Color' },
] as const;

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

function Selector({ campo, titulo, opciones, valor }: { campo: string; titulo: string; opciones: OpcionFiltro[]; valor?: string }) {
  if (opciones.length === 0) return null;
  return (
    <label className="campo filtro">
      {titulo}
      <select name={campo} defaultValue={valor ?? ''}>
        <option value="">Todas</option>
        {opciones.map((o) => (
          <option key={o.id} value={o.id}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}

export default async function Inicio({ searchParams }: { searchParams: Params }) {
  const sp = await searchParams;
  const q = uno(sp.q);
  const consulta: Record<string, string> = {};
  if (q) consulta.q = q;
  if (uno(sp.ofertas) === '1') consulta.solo_ofertas = 'true';
  for (const f of FILTROS) {
    const v = uno(sp[f.campo]);
    if (v) consulta[f.campo] = v;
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
              <div>
                <strong>{p.nombre}</strong>
                {p.descripcion ? <p>{p.descripcion}</p> : null}
              </div>
            </div>
          ))}
        </section>
      ) : null}

      <form className="buscador" action="/" method="get">
        <input type="search" name="q" defaultValue={q ?? ''} placeholder="Buscar prendas…" aria-label="Buscar" />
        {FILTROS.map((f) => (
          <Selector key={f.campo} campo={f.campo} titulo={f.titulo} opciones={filtros[f.lista]} valor={consulta[f.campo]} />
        ))}
        <label className="check">
          <input type="checkbox" name="ofertas" value="1" defaultChecked={consulta.solo_ofertas === 'true'} /> Solo ofertas
        </label>
        <button className="boton" type="submit">Filtrar</button>
        {filtrado ? <Link className="enlace" href="/">Quitar filtros</Link> : null}
      </form>

      {packs.length > 0 ? (
        <section id="packs" aria-label="Packs">
          <h2>Packs</h2>
          <div className="rejilla">
            {packs.map((p) => (
              <TarjetaPack key={p.id} pack={p} />
            ))}
          </div>
          <h2>Productos</h2>
        </section>
      ) : null}

      {fallo ? <p className="error">No pudimos cargar los productos. Inténtalo de nuevo en unos minutos.</p> : <ListaProductos key={JSON.stringify(consulta)} inicial={pagina} consulta={consulta} />}
    </>
  );
}
