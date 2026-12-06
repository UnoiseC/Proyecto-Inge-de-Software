# Manual de Usuario — API REST JSSP Control

Este manual describe cómo operar el sistema de backend **JSSP Control** utilizando **Postman** (u otro cliente HTTP) para administrar sucursales, trabajadores presenciales, vendedores bajo Artículo 22, marcación por **código QR**, actas mensuales con respaldo de correo, metas de venta, comisiones diferenciadas por producto y reportes PDF.

---

## 1. Requisitos Previos para el Operador

1. Tener el backend en ejecución (por ejemplo, en `http://localhost:3000` o la URL del servidor Linux).
2. Tener instalado **Postman Desktop** *(si pruebas en `localhost`, asegúrate de usar Postman Desktop o el agente local, no el Cloud Agent web)*.
3. Importar la colección oficial descargándola desde:
   - `GET http://localhost:3000/api/postman-collection`
   - En Postman: **Import → seleccionar el archivo `JSSP_Control_API.postman_collection.json`**.

---

## 2. Verificación Inicial del Sistema

Antes de operar, verifica el estado de conexión con Supabase:
- **Método:** `GET`
- **URL:** `http://localhost:3000/api/health`
- **Respuesta esperada (`200 OK`):**
  ```json
  {
    "ok": true,
    "database_mode": "supabase",
    "db_connected": true,
    "chile_time": "26/11/2026 18:45:11"
  }
  ```
- Si `REQUIRE_AUTH=true` está activado en el servidor, inicia sesión primero con `POST /api/auth/login` enviando `email` y `password` para obtener tu `access_token`, e inclúyelo como cabecera `Authorization: Bearer <token>` (o usa `X-API-Key` para acceso administrativo). Con `REQUIRE_AUTH=true`, las rutas administrativas (`POST/PUT/DELETE` de catálogo, `/api/actas/admin`, `/api/reportes/*`, `/api/correos/*`) quedan restringidas a `ADMIN`, y un trabajador solo puede consultar o marcar su propia información.

---

## 3. Gestión de Sucursales y Trabajadores

### 3.1 Crear o consultar sucursales
- **Listar:** `GET /api/sucursales`
- **Resumen operativo por sucursal (dotación presencial vs. Art. 22):** `GET /api/sucursales/1/resumen`
- **Crear:** `POST /api/sucursales`
  ```json
  {
    "nombre_sucursal": "Sucursal Talca Centro",
    "tipo_sucursal": "Comercial",
    "dirección_sucursal": "1 Sur 1120, Talca"
  }
  ```

### 3.2 Registrar trabajadores
- **Endpoint:** `POST /api/trabajadores`
- **Trabajador Presencial** (control horario con QR y acta mensual):
  ```json
  {
    "id_trabajador": "TRAB002",
    "rut": "18.456.321-5",
    "nombre_trabajador": "Camila",
    "apellido_trabajador": "Rojas",
    "email_trabajador": "camila.rojas@empresa.cl",
    "sueldo_base_trabajador": 950000,
    "id_sucursal": 1,
    "modalidad": "PRESENCIAL",
    "rol": "Cajera",
    "turno_asignado": "09:00 - 18:00"
  }
  ```
- **Vendedor en Terreno — Artículo 22** (exento de control horario; habilitado para ventas y comisiones):
  ```json
  {
    "id_trabajador": "VEND002",
    "rut": "17.987.654-3",
    "nombre_trabajador": "Matías",
    "apellido_trabajador": "Fuentes",
    "email_trabajador": "matias.fuentes@empresa.cl",
    "sueldo_base_trabajador": 1100000,
    "id_sucursal": 1,
    "modalidad": "ART22",
    "es_articulo22": true,
    "zona_cobertura": "Zona Sur"
  }
  ```
- **Listar trabajadores:** `GET /api/trabajadores` *(filtros opcionales: `?modalidad=PRESENCIAL`, `?id_sucursal=1`, `?search=Camila`)*.

---

## 4. Control de Asistencia por QR y Actas Mensuales

### 4.1 Generar credencial QR
- **Imagen PNG directa:** `GET /api/asistencia/qr/TRAB001`
- **Payload firmado + DataURL JSON:** `GET /api/asistencia/qr/TRAB001?format=json`
  > Los vendedores registrados exclusivamente bajo Artículo 22 reciben rechazo (`400`) si intentan generar QR o marcar asistencia horaria.

### 4.2 Registrar Entrada y Salida por Código QR
- **Endpoint:** `POST /api/asistencia/marcar`
- **Método habilitado:** `QR` *(si se omite `metodo_biometrico`, toma `QR` por defecto; otros valores devuelven `400`)*.
- **Marcar ENTRADA:**
  ```json
  {
    "id_trabajador": "TRAB001",
    "tipo_marca": "ENTRADA",
    "metodo_biometrico": "QR"
  }
  ```
  *(También puede enviarse `"qr_payload"` con el JSON firmado leído desde la credencial QR; el servidor verifica la firma HMAC-SHA256).*
- **Marcar SALIDA:** enviar `"tipo_marca": "SALIDA"`.
- **Reglas de negocio validadas automáticamente:**
  - No permite dos `ENTRADA` consecutivas sin `SALIDA` intermedia (`409 Conflict`).
  - No permite registrar `SALIDA` si no existe una `ENTRADA` previa activa (`409 Conflict`).
  - Rechaza trabajadores bajo modalidad `ART22` (`400 Bad Request`).
  - Crea o actualiza automáticamente el acta mensual (`JSSP_ACTA_ASISTENCIA_MENSUAL`) y recalcula los días únicos trabajados en hora de Chile (`America/Santiago`).
  - Despacha comprobante por correo electrónico al trabajador y registra el estado en `respaldo_email`.

### 4.3 Revisar puntualidad, inasistencias por fecha y firmar actas
- **Análisis de puntualidad e inasistencias:** `GET /api/asistencia/puntualidad?mes=11&anio=2026&tolerancia=5` *(devuelve `dias_habiles_evaluados`, `dias_faltados`, `fechas_asistidas` y `fechas_inasistencia` justificadas por fecha)*.
- **Consolidado administrativo (RPC + detalle de inasistencias):** `GET /api/actas/admin?mes=11&anio=2026`
- **Firmar acta mensual:** `PATCH /api/actas/ACTA-2026-11-TRAB001/firmar`
  ```json
  { "estado_firma": "FIRMADA" }
  ```

---

## 5. Productos, Metas, Ventas y Comisiones Art. 22

1. **Productos (`GET /api/productos?categoria=&search=`, `GET /api/productos/:codigo`, `POST /api/productos`)**:
   ```json
   {
     "nombre_producto": "Lector Biométrico USB",
     "categoria_producto": "Hardware",
     "porcentaje_comision_producto": 6.5
   }
   ```
2. **Metas de Venta (`GET /api/metas`, `POST /api/metas`)**:
   ```json
   {
     "fecha_inicio": "2026-11-01",
     "fecha_fin": "2026-11-30",
     "monto_objetivo": 5000000
   }
   ```
3. **CRUD Completo de Ventas (`GET /api/ventas`, `GET /api/ventas/:codigo`, `POST /api/ventas`, `PUT /api/ventas/:codigo`, `DELETE /api/ventas/:codigo`)**:
   ```json
   {
     "id_vendedor": "TRAB001",
     "id_meta": 1,
     "items": [
       { "codigo_producto": 1001, "cantidad": 2, "precio_unitario": 45000 }
     ]
   }
   ```
   > Valida existencia de vendedor Art. 22, meta y producto, calcula `subtotal`, actualiza `monto_total` de la venta, devuelve `comision_generada` y recalcula el progreso (`monto_actual` y `estado`) de la meta asociada tanto al crear como al editar o eliminar una venta.
4. **Consultar Comisiones y Metas Art. 22 (`GET /api/comisiones/art22?mes=&anio=&id_trabajador=` y `GET /api/comisiones/art22/:id`)**: devuelve sueldo base, total vendido, desglose `detalle_productos` (porcentaje distinto por producto), metas activas y remuneración total estimada.

---

## 6. Reportes PDF, Programación y Correos

- **Descargar PDF de Puntualidad:** `GET /api/reportes/puntualidad/pdf?mes=11&anio=2026&tolerancia=5` *(en Postman usar **Send and Download**)*.
- **Descargar PDF de Comisiones Art. 22:** `GET /api/reportes/comisiones-art22/pdf`.
- **Enviar reporte por correo manualmente:** `POST /api/reportes/puntualidad/enviar` con `{ "email_admin": "rrhh@empresa.cl", "tolerancia": 5 }`.
- **Configurar envío automático (`GET` / `PUT /api/reportes/programacion`)**:
  ```json
  {
    "activo": true,
    "frecuencia": "DIARIO",
    "horaEjecucion": "18:30",
    "emailAdmin": "rrhh@empresa.cl",
    "toleranciaMinutos": 5
  }
  ```
- **Auditoría y reenvío de comprobantes:** `GET /api/correos/logs` y `POST /api/correos/reenviar/:idMarca`.
