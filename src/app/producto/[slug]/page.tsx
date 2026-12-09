import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Ficha from '@/components/Ficha';
import { ErrorBackend, obtenerProducto } from '@/lib/backend';
import type { DetalleProducto } from '@/lib/tipos';

type Params = Promise<{ slug: string }>;

async function cargar(slug: string): Promise<DetalleProducto> {
  try {
    return await obtenerProducto(slug);
  } catch (e) {
    if (e instanceof ErrorBackend && e.estado === 404) notFound();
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
  const producto = await cargar(slug);
  return (
    <>
      <p className="migas"><Link href="/">← Volver al catálogo</Link></p>
      <Ficha producto={producto} />
    </>
  );
}
