export function buildPostmanCollection(baseUrl: string) {
  const reqItem = (
    name: string,
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    pathParts: string[],
    options?: {
      body?: unknown;
      query?: Array<{ key: string; value: string }>;
      variables?: Array<{ key: string; value: string; description?: string }>;
      authHeaders?: boolean;
    }
  ) => {
    const rawQuery = options?.query?.length
      ? `?${options.query.map((q) => `${q.key}=${q.value}`).join('&')}`
      : '';
    const header: Array<{ key: string; value: string }> = [];
    if (options?.body !== undefined) {
      header.push({ key: 'Content-Type', value: 'application/json' });
    }
    if (options?.authHeaders) {
      header.push({ key: 'Authorization', value: 'Bearer {{bearerToken}}' });
    }

    return {
      name,
      request: {
        method,
        header,
        url: {
          raw: `{{baseUrl}}/${pathParts.join('/')}${rawQuery}`,
          host: ['{{baseUrl}}'],
          path: pathParts,
          ...(options?.query ? { query: options.query } : {}),
          ...(options?.variables ? { variable: options.variables } : {}),
        },
        ...(options?.body !== undefined
          ? {
              body: {
                mode: 'raw',
                raw: JSON.stringify(options.body, null, 2),
              },
            }
          : {}),
      },
    };
  };

  return {
    info: {
      name: 'JSSP Control — Backend REST API (Supabase PostgreSQL)',
      description:
        'Colección completa para probar todos los endpoints del backend Node.js + Express basado en estructura.sql (Asistencia QR, Actas Art. 33, Metas de Venta, Comisiones Art. 22, Reportes PDF y Emails). En los endpoints con :id o :codigo puedes editar el valor en la pestaña Params → Path Variables de Postman.',
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    },
    variable: [
      { key: 'baseUrl', value: baseUrl },
      { key: 'bearerToken', value: '' },
      { key: 'apiKey', value: '' },
    ],
    item: [
      {
        name: '01. Sistema & Realtime',
        item: [
          reqItem('Healthcheck & Estado DB', 'GET', ['api', 'health']),
          reqItem('Catálogo de Endpoints', 'GET', ['api']),
          reqItem('Script Complementario Supabase SQL', 'GET', ['api', 'supabase', 'complement-sql']),
          reqItem('Descargar Colección Postman', 'GET', ['api', 'postman-collection']),
        ],
      },
      {
        name: '02. Autenticación Supabase',
        item: [
          reqItem('Login (Email + Password Supabase Auth)', 'POST', ['api', 'auth', 'login'], {
            body: { email: 'admin@empresa-jssp.cl', password: 'PasswordSeguro123!' },
          }),
          reqItem('Perfil Usuario Autenticado', 'GET', ['api', 'auth', 'me'], { authHeaders: true }),
        ],
      },
      {
        name: '03. Sucursales (Ferretería y Bodega)',
        item: [
          reqItem('Listar Sucursales', 'GET', ['api', 'sucursales']),
          reqItem('Obtener Sucursal por ID', 'GET', ['api', 'sucursales', ':id'], {
            variables: [{ key: 'id', value: '1', description: 'ID numérico de la sucursal' }],
          }),
          reqItem('Resumen de Personal por Sucursal', 'GET', ['api', 'sucursales', ':id', 'resumen'], {
            variables: [{ key: 'id', value: '1', description: 'ID numérico de la sucursal' }],
          }),
          reqItem('Crear Sucursal (Bodega / Tienda)', 'POST', ['api', 'sucursales'], {
            body: {
              nombre_sucursal: 'Bodega Logística Norte',
              tipo_sucursal: 'Bodega',
              dirección_sucursal: 'Ruta 5 Sur Km 254, Talca',
            },
          }),
          reqItem('Actualizar Sucursal por ID', 'PUT', ['api', 'sucursales', ':id'], {
            variables: [{ key: 'id', value: '1', description: 'ID numérico de la sucursal a editar' }],
            body: { tipo_sucursal: 'Ferretería / Tienda' },
          }),
          reqItem('Eliminar Sucursal por ID', 'DELETE', ['api', 'sucursales', ':id'], {
            variables: [{ key: 'id', value: '2', description: 'ID numérico de la sucursal a eliminar' }],
          }),
        ],
      },
      {
        name: '04. Trabajadores (Presenciales y Art. 22)',
        item: [
          reqItem('Listar Todos los Trabajadores', 'GET', ['api', 'trabajadores']),
          reqItem('Filtrar Trabajadores Presenciales', 'GET', ['api', 'trabajadores'], {
            query: [{ key: 'modalidad', value: 'PRESENCIAL' }],
          }),
          reqItem('Obtener Trabajador por ID', 'GET', ['api', 'trabajadores', ':id'], {
            variables: [{ key: 'id', value: 'TRAB001', description: 'ID del trabajador (ej: TRAB001, VEND001)' }],
          }),
          reqItem('Crear Encargado de Bodega / Tienda (Presencial)', 'POST', ['api', 'trabajadores'], {
            body: {
              id_trabajador: 'TRAB002',
              rut: '19.876.543-2',
              nombre_trabajador: 'Javiera',
              apellido_trabajador: 'Muñoz',
              email_trabajador: 'javiera.munoz@ferreteria-jssp.cl',
              sueldo_base_trabajador: 920000,
              id_sucursal: 2,
              modalidad: 'PRESENCIAL',
              rol: 'Encargado de Bodega',
              turno_asignado: '08:00 - 17:00',
            },
          }),
          reqItem('Crear Vendedor Terreno Art. 22', 'POST', ['api', 'trabajadores'], {
            body: {
              id_trabajador: 'VEND002',
              rut: '17.445.882-K',
              nombre_trabajador: 'Rodrigo',
              apellido_trabajador: 'Paredes',
              email_trabajador: 'rodrigo.paredes@ferreteria-jssp.cl',
              sueldo_base_trabajador: 1100000,
              id_sucursal: 1,
              modalidad: 'ART22',
              es_articulo22: true,
              zona_cobertura: 'Zona Terreno Sur',
            },
          }),
          reqItem('Actualizar Trabajador por ID', 'PUT', ['api', 'trabajadores', ':id'], {
            variables: [{ key: 'id', value: 'TRAB002', description: 'ID del trabajador a actualizar' }],
            body: {
              sueldo_base_trabajador: 980000,
              turno_asignado: '08:30 - 17:30',
            },
          }),
          reqItem('Eliminar Trabajador por ID', 'DELETE', ['api', 'trabajadores', ':id'], {
            variables: [{ key: 'id', value: 'TRAB002', description: 'ID del trabajador a eliminar' }],
          }),
        ],
      },
      {
        name: '05. Asistencia QR, Inasistencias y Actas',
        item: [
          reqItem('Generar Credencial QR (JSON + DataURL)', 'GET', ['api', 'asistencia', 'qr', ':id'], {
            variables: [{ key: 'id', value: 'TRAB001', description: 'ID del trabajador presencial' }],
            query: [{ key: 'format', value: 'json' }],
          }),
          reqItem('Descargar Credencial QR (PNG Binario)', 'GET', ['api', 'asistencia', 'qr', ':id'], {
            variables: [{ key: 'id', value: 'TRAB001', description: 'ID del trabajador presencial' }],
          }),
          reqItem('Registrar Marca ENTRADA (QR)', 'POST', ['api', 'asistencia', 'marcar'], {
            body: {
              id_trabajador: 'TRAB001',
              tipo_marca: 'ENTRADA',
              metodo_biometrico: 'QR',
            },
          }),
          reqItem('Registrar Marca SALIDA (QR)', 'POST', ['api', 'asistencia', 'marcar'], {
            body: {
              id_trabajador: 'TRAB001',
              tipo_marca: 'SALIDA',
              metodo_biometrico: 'QR',
            },
          }),
          reqItem('Listar Marcas de Asistencia', 'GET', ['api', 'asistencia', 'marcas']),
          reqItem('Reporte Puntualidad + Días Asistidos y Faltados', 'GET', ['api', 'asistencia', 'puntualidad'], {
            query: [{ key: 'tolerancia', value: '5' }],
          }),
          reqItem('Acta Mensual Consolidada Admin (RPC + Inasistencias)', 'GET', ['api', 'actas', 'admin']),
          reqItem('Firmar Acta Mensual', 'PATCH', ['api', 'actas', ':idActa', 'firmar'], {
            variables: [{ key: 'idActa', value: 'ACTA-2026-12-TRAB001', description: 'ID del acta mensual' }],
            body: { estado_firma: 'FIRMADA' },
          }),
        ],
      },
      {
        name: '06. Productos, Metas, Ventas y Comisiones Art. 22',
        item: [
          reqItem('Listar Productos', 'GET', ['api', 'productos']),
          reqItem('Obtener Producto por Código', 'GET', ['api', 'productos', ':codigo'], {
            variables: [{ key: 'codigo', value: '1001', description: 'Código numérico del producto' }],
          }),
          reqItem('Crear Producto con Comisión Propia', 'POST', ['api', 'productos'], {
            body: {
              nombre_producto: 'Esmeril Angular 4-1/2 Industrial',
              categoria_producto: 'Herramientas Eléctricas',
              porcentaje_comision_producto: 7.5,
            },
          }),
          reqItem('Actualizar Producto por Código', 'PUT', ['api', 'productos', ':codigo'], {
            variables: [{ key: 'codigo', value: '1001', description: 'Código numérico del producto a editar' }],
            body: {
              porcentaje_comision_producto: 6.0,
            },
          }),
          reqItem('Eliminar Producto por Código', 'DELETE', ['api', 'productos', ':codigo'], {
            variables: [{ key: 'codigo', value: '1001', description: 'Código numérico del producto a eliminar' }],
          }),
          reqItem('Listar Metas de Venta', 'GET', ['api', 'metas']),
          reqItem('Obtener Meta de Venta por ID', 'GET', ['api', 'metas', ':id'], {
            variables: [{ key: 'id', value: '1', description: 'ID numérico de la meta' }],
          }),
          reqItem('Crear Meta de Venta', 'POST', ['api', 'metas'], {
            body: {
              fecha_inicio: '2026-12-01',
              fecha_fin: '2026-12-31',
              monto_objetivo: 10000000,
            },
          }),
          reqItem('Actualizar Meta de Venta por ID', 'PUT', ['api', 'metas', ':id'], {
            variables: [{ key: 'id', value: '1', description: 'ID numérico de la meta a editar' }],
            body: {
              monto_objetivo: 12000000,
              estado: 'ACTIVA',
            },
          }),
          reqItem('Listar Ventas Registradas', 'GET', ['api', 'ventas']),
          reqItem('Obtener Venta por Código', 'GET', ['api', 'ventas', ':codigo'], {
            variables: [{ key: 'codigo', value: '1', description: 'Código numérico de la venta' }],
          }),
          reqItem('Registrar Venta (Recalcula Meta y Comisión)', 'POST', ['api', 'ventas'], {
            body: {
              id_vendedor: 'VEND001',
              id_meta: 1,
              items: [
                { codigo_producto: 1001, cantidad: 2, precio_unitario: 145000 },
                { codigo_producto: 1002, cantidad: 5, precio_unitario: 50000 },
              ],
            },
          }),
          reqItem('Actualizar Venta por Código (Recalcula Meta y Comisión)', 'PUT', ['api', 'ventas', ':codigo'], {
            variables: [{ key: 'codigo', value: '1', description: 'Código numérico de la venta a modificar' }],
            body: {
              id_vendedor: 'VEND001',
              id_meta: 1,
              items: [
                { codigo_producto: 1001, cantidad: 3, precio_unitario: 145000 },
              ],
            },
          }),
          reqItem('Eliminar Venta por Código (Recalcula Meta)', 'DELETE', ['api', 'ventas', ':codigo'], {
            variables: [{ key: 'codigo', value: '1', description: 'Código numérico de la venta a eliminar' }],
          }),
          reqItem('Liquidación Global Comisiones Art. 22', 'GET', ['api', 'comisiones', 'art22']),
          reqItem('Tracking Metas y Comisiones por Vendedor Art. 22', 'GET', ['api', 'comisiones', 'art22', ':id'], {
            variables: [{ key: 'id', value: 'VEND001', description: 'ID del vendedor Art. 22' }],
          }),
        ],
      },
      {
        name: '07. Reportes PDF, Programación y Correos',
        item: [
          reqItem('Descargar PDF Puntualidad e Inasistencias', 'GET', ['api', 'reportes', 'puntualidad', 'pdf']),
          reqItem('Descargar PDF Comisiones Art. 22 por Producto', 'GET', ['api', 'reportes', 'comisiones-art22', 'pdf']),
          reqItem('Enviar Reporte Puntualidad por Email', 'POST', ['api', 'reportes', 'puntualidad', 'enviar'], {
            body: { email_admin: 'rrhh-admin@ferreteria-jssp.cl', tolerancia: 5 },
          }),
          reqItem('Ver Programación Envío Automático', 'GET', ['api', 'reportes', 'programacion']),
          reqItem('Actualizar Programación Envío Automático', 'PUT', ['api', 'reportes', 'programacion'], {
            body: {
              activo: true,
              frecuencia: 'DIARIO',
              horaEjecucion: '18:30',
              emailAdmin: 'rrhh-admin@ferreteria-jssp.cl',
              toleranciaMinutos: 5,
            },
          }),
          reqItem('Logs de Correos de Respaldo', 'GET', ['api', 'correos', 'logs']),
          reqItem('Reenviar Comprobante por ID de Marca', 'POST', ['api', 'correos', 'reenviar', ':idMarca'], {
            variables: [{ key: 'idMarca', value: '1', description: 'ID numérico de la marca' }],
          }),
        ],
      },
    ],
  };
}
