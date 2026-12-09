// Formas de respuesta del catálogo público (backend_ventas/openapi/catalogo.yaml).

export type Imagen = { id: string; url_thumb: string; url_medium: string; url_full: string; es_principal: boolean };

export type Tienda = {
  slug: string;
  nombre_publico: string;
  logo_url?: string | null;
  whatsapp_contacto?: string | null;
  acepta_delivery: boolean;
  acepta_recojo: boolean;
  mostrar_sin_stock?: boolean;
  tema_jsonb?: { color_primario?: string; [k: string]: unknown } | null;
};

export type TarjetaProducto = {
  producto_id: string;
  slug: string;
  nombre: string;
  categoria_nombre?: string | null;
  thumb_url?: string | null;
  precio_regular: number;
  precio_final: number;
  tiene_oferta: boolean;
  badge?: string | null;
  en_stock: boolean;
  tallas?: string[];
  colores?: string[];
};

export type PaginaProductos = { items: TarjetaProducto[]; next_cursor?: string | null; has_more?: boolean };

export type Variante = {
  variante_id: string;
  sku_variante: string;
  marca?: string | null;
  talla?: string | null;
  color?: string | null;
  precio_regular: number;
  precio_final: number;
  tiene_oferta: boolean;
  stock: number;
  en_stock: boolean;
};

export type DetalleProducto = {
  producto_id: string;
  slug: string;
  nombre: string;
  descripcion?: string | null;
  imagenes: Imagen[];
  variantes: Variante[];
};

export type OpcionFiltro = { id: string; label: string };
export type Filtros = { categorias: OpcionFiltro[]; marcas: OpcionFiltro[]; tallas: OpcionFiltro[]; colores: OpcionFiltro[] };

export type ComponentePack = { producto_variante_id: string; producto_nombre: string; talla?: string | null; color?: string | null; cantidad: number; stock_disponible: number };

export type Pack = {
  id: string;
  nombre: string;
  slug: string;
  descripcion?: string | null;
  destacado?: boolean;
  precio_regular: number;
  precio_final: number;
  imagenes: Imagen[];
  componentes: ComponentePack[];
};

export type Promocion = { id: string; nombre: string; descripcion?: string | null; banner_url?: string | null };

export type DatosCliente = {
  cliente_recurrente?: boolean;
  fuente?: string;
  tipo_documento?: string;
  numero_documento?: string;
  nombres_completo?: string;
  direccion?: string;
  telefono?: string;
  email?: string;
};

export type PedidoCreado = { pedido: { id: string; codigo_pedido: string; estado: string; modalidad_entrega: string; total_final: number | string } };
