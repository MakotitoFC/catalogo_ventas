const moneda = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });

/** Importe en soles; el backend puede mandar número o texto decimal. */
export const soles = (v: number | string | null | undefined) => moneda.format(Number(v ?? 0));

/** Número de WhatsApp solo con dígitos (para wa.me). Si no trae código de país se asume Perú (51). */
export function telefonoWhatsapp(t: string | null | undefined): string | null {
  const d = (t ?? '').replace(/\D/g, '');
  if (d.length < 9) return null;
  return d.length === 9 ? `51${d}` : d;
}
