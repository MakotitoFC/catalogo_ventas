import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';

/** Fila superior de las pantallas internas: botón redondo para volver, título centrado y un hueco simétrico. */
export default function BarraTitulo({ titulo, volver = '/', alVolver }: { titulo: string; volver?: string; alVolver?: () => void }) {
  return (
    <div className="barra-titulo">
      {alVolver ? (
        <button type="button" className="redondo" aria-label="Volver" onClick={alVolver}><ChevronLeft size={22} aria-hidden /></button>
      ) : (
        <Link href={volver} className="redondo" aria-label="Volver"><ChevronLeft size={22} aria-hidden /></Link>
      )}
      <h1>{titulo}</h1>
      <span className="redondo vacio" aria-hidden />
    </div>
  );
}
