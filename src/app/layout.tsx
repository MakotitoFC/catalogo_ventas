import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ProveedorCarrito } from '@/components/Carrito';
import { ProveedorAvisos } from '@/components/Avisos';
import BotonCarrito from '@/components/BotonCarrito';
import { AccionesMovil } from '@/components/CabeceraMovil';
import { obtenerTienda } from '@/lib/backend';
import type { Tienda } from '@/lib/tipos';
import './globals.css';

export const dynamic = 'force-dynamic';

async function tienda(): Promise<Tienda | null> {
  try {
    return await obtenerTienda();
  } catch {
    return null;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await tienda();
  const nombre = t?.nombre_publico ?? 'Catálogo';
  return {
    metadataBase: process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined,
    title: { default: nombre, template: `%s · ${nombre}` },
    description: `Catálogo en línea de ${nombre}`,
    icons: { icon: '/icon.png', apple: '/apple-icon.png' },
    openGraph: { siteName: nombre, type: 'website', images: t?.logo_url ? [t.logo_url] : undefined },
  };
}

const HEX = /^#[0-9a-fA-F]{6}$/;

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#207E85' };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const t = await tienda();
  const color = t?.tema_jsonb?.color_primario;
  const estilo = typeof color === 'string' && HEX.test(color) ? ({ ['--primario' as string]: color } as React.CSSProperties) : undefined;
  return (
    <html lang="es">
      <body style={estilo}>
        <ProveedorCarrito>
         <ProveedorAvisos>
          <header className="cabecera">
            <Link href="/" className="marca" aria-label={`${t?.nombre_publico ?? 'AGASHOP'} · inicio`}>
              {t?.logo_url ? (
                <img src={t.logo_url} alt={t.nombre_publico ?? 'Logo de la tienda'} height={36} />
              ) : (
                <img className="logo-base" src="/agashop-logo.png" alt="AGASHOP" height={36} />
              )}
            </Link>
            <BotonCarrito />
            <AccionesMovil />
          </header>
          <main className="contenedor">
            {t ? children : <p className="error">La tienda no está disponible por ahora. Vuelve a intentarlo en unos minutos.</p>}
          </main>
          <footer className="pie">
            <small>
              © {new Date().getFullYear()} KumoSystem. Todos los derechos reservados.
            </small>
          </footer>
         </ProveedorAvisos>
        </ProveedorCarrito>
      </body>
    </html>
  );
}
