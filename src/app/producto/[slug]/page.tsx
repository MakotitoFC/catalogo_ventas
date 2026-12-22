import type { Metadata } from 'next';
import BarraTitulo from '@/components/BarraTitulo';
import { notFound } from 'next/navigation';
import Ficha from '@/components/Ficha';
import { ErrorBackend, obtenerProducto } from '@/lib/backend';
import type { DetalleProducto } from '@/lib/tipos';

type Params = Promise<{ slug: string }>;

/** `null` si el producto no existe; lanza si el servidor falla. */
async function cargar(slug: string): Promise<DetalleProducto | null> {
  try {
    return await obtenerProducto(slug);
  } catch (e) {
    if (e instanceof ErrorBackend && e.estado === 404) return null;
    throw e;
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const p = await obtenerProducto(slug);
    const foto = p.imagenes?.find((i) => i.es_principal) ?? p.imagenes?.[0];
    return {
      title: p.nombre,
      description: p.descripcion ?? undefined,
      openGraph: { title: p.nombre, description: p.descripcion ?? undefined, images: foto ? [foto.url_medium || foto.url_full] : undefined },
    };
  } catch {
    return { title: 'Producto' };
  }
}

export default async function PaginaProducto({ params }: { params: Params }) {
  const { slug } = await params;
  let encontrado: DetalleProducto | null;
  try {
    encontrado = await cargar(slug);
  } catch {
    return (
      <>
        <BarraTitulo titulo="Producto" />
        <p className="error">No pudimos cargar el producto. Inténtalo de nuevo en unos minutos.</p>
      </>
    );
  }
  if (!encontrado) notFound();
  const producto = encontrado;
  return (
    <>
      <Ficha producto={producto} />
    </>
  );
}
