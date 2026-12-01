# PROYECTO: AIKIR — Ecommerce de indumentaria deportiva

Quiero desarrollar un ecommerce profesional para AIKIR, una marca de indumentaria deportiva femenina y masculina/unisex.

El objetivo es construir una tienda online visualmente atractiva, moderna, comercial y completamente responsive, acompañada de un panel de administración que permita gestionar productos, fotografías, precios y stock desde un teléfono celular.

No necesitamos implementar pagos online en esta primera versión. El proceso de compra debe permitir seleccionar productos, completar los datos del comprador, armar un pedido y redirigir a WhatsApp con toda la información.

Quiero que te comportes como un equipo de desarrollo senior compuesto por:
- Arquitecto de software.
- Desarrollador Full Stack.
- Diseñador UI/UX especializado en ecommerce.
- Especialista en Cloudflare e infraestructura.
- Especialista en seguridad y buenas prácticas.

Tu responsabilidad es diseñar e implementar una solución funcional, no solamente una maqueta visual.

---

# 1. OBJETIVOS DEL PROYECTO

Construir dos módulos principales:

## A. Tienda pública

La tienda debe permitir:
- Navegar por el catálogo.
- Explorar categorías.
- Buscar productos.
- Filtrar por talle, color, categoría y precio.
- Consultar fotografías y detalles de cada producto.
- Seleccionar variantes.
- Agregar productos al carrito.
- Modificar cantidades.
- Consultar el total.
- Completar datos mínimos para realizar un pedido.
- Enviar el pedido a través de WhatsApp.

## B. Panel de administración

Debe permitir administrar la tienda sin necesidad de modificar código, acceder a Google Sheets manualmente ni utilizar una computadora.

Funcionalidades:
- Inicio de sesión administrativo.
- Dashboard con indicadores.
- Alta, baja lógica y modificación de productos.
- Gestión de precios y promociones.
- Gestión de categorías.
- Gestión de talles y colores.
- Actualización de stock por variante.
- Carga de múltiples fotografías.
- Optimización automática de imágenes.
- Eliminación opcional de fondos.
- Previsualización de fotografías.
- Ordenamiento de fotografías.
- Publicación y despublicación de productos.
- Visualización de productos con stock bajo o agotados.

La experiencia administrativa debe estar especialmente optimizada para dispositivos móviles.

---

# 2. STACK TECNOLÓGICO Y ARQUITECTURA

Las decisiones tecnológicas iniciales son las siguientes:

### Frontend
- Next.js.
- React.
- TypeScript.
- Tailwind CSS.
- Componentes reutilizables.
- Diseño responsive y mobile-first.

### Backend e infraestructura
- Cloudflare Workers.
- Cloudflare R2 para almacenamiento de imágenes.
- Cloudflare Images o transformaciones compatibles para optimización y entrega de fotografías.
- Cloudflare Access para proteger el administrador.
- Cloudflare DNS para gestionar el dominio.

Evaluar OpenNext para desplegar Next.js en Cloudflare Workers. No asumir que cualquier funcionalidad de Next.js es compatible directamente: verificar las capacidades del adaptador y documentar las limitaciones.

No utilizar Vercel ni Render.

### Gestión de información
- Google Sheets como fuente de verdad para productos, variantes y stock.
- Google Sheets API para consultar y modificar los datos.
- Credenciales almacenadas exclusivamente en variables y secretos del entorno del servidor.

### Almacenamiento
- Cloudflare R2 para imágenes originales y procesadas.

### Carrito
- LocalStorage del navegador.
- No requiere autenticación del cliente.

### Compra
- WhatsApp mediante enlaces wa.me con mensaje precargado.

### Base de datos
No implementar una base de datos tradicional inicialmente.

La arquitectura debe permitir migrar en el futuro a PostgreSQL o Supabase sin reconstruir el frontend ni toda la lógica del negocio.

Para ello, implementar una capa de servicios/repositorios que desacople el acceso a Google Sheets del resto de la aplicación.

---

# 3. DISEÑO VISUAL Y EXPERIENCIA DE USUARIO

Esta parte es fundamental.

No quiero una página genérica de ecommerce ni una plantilla que parezca un catálogo básico.

AIKIR debe transmitir una identidad de marca deportiva moderna, minimalista, atractiva y comercial.

## Identidad visual

Trabajar con una paleta basada en:
- Beige.
- Blanco cálido.
- Chocolate.
- Marrón.
- Negro.
- Tonos neutros complementarios.

Evitar una estética excesivamente rosa o infantil.

La marca debe sentirse moderna, deportiva, femenina cuando corresponda, pero también apta para prendas unisex.

## Referencias visuales

Tomar como inspiración tiendas de indumentaria deportiva premium y marcas de activewear contemporáneas.

Buscar una combinación de:
- Fotografías editoriales.
- Fotografías de producto limpias.
- Diseños minimalistas.
- Tipografías elegantes.
- Espacios amplios.
- Tarjetas de producto atractivas.
- Microinteracciones.
- Animaciones suaves.

No copiar diseños de otras marcas.

## Página principal

Debe incluir:

1. Header con logo AIKIR.
2. Navegación principal.
3. Acceso al carrito.
4. Banner principal o hero section con fotografía de campaña.
5. Mensaje comercial de marca.
6. Acceso directo a categorías.
7. Productos destacados.
8. Novedades.
9. Sección de ofertas.
10. Galería o sección editorial.
11. Información de contacto.
12. Footer con redes sociales y WhatsApp.

El diseño debe priorizar la conversión: facilitar que el visitante descubra productos y llegue rápidamente a la compra.

## Catálogo

Cada producto debe mostrar:
- Fotografía principal.
- Nombre.
- Precio.
- Precio promocional, cuando corresponda.
- Etiqueta de oferta o novedad.
- Disponibilidad.
- Acceso al detalle.

Agregar filtros y ordenamientos funcionales.

No mostrar filtros que no tengan productos disponibles.

## Detalle del producto

Debe incluir:
- Galería de fotografías.
- Nombre.
- Descripción.
- Precio.
- Precio anterior si tiene promoción.
- Selector de color.
- Selector de talle.
- Disponibilidad por variante.
- Selector de cantidad.
- Botón agregar al carrito.
- Productos relacionados.

No permitir agregar variantes sin stock.

## Responsive

Diseñar primero para teléfonos celulares.

La experiencia debe ser excelente en:
- Smartphones.
- Tablets.
- Computadoras.

El panel administrativo debe priorizar el uso con una sola mano, controles táctiles grandes, formularios simples y navegación intuitiva.

---

# 4. ESTRUCTURA DE DATOS: GOOGLE SHEETS

Google Sheets será la fuente de verdad.

Diseñar una planilla con las siguientes pestañas:

## Pestaña: Productos

Campos:

- id
- nombre
- slug
- descripcion
- categoria_id
- precio
- precio_oferta
- destacado
- nuevo
- activo
- fecha_creacion
- fecha_actualizacion

El ID debe ser único y permanente.

El precio debe almacenarse como valor numérico.

El precio_oferta debe poder estar vacío.

## Pestaña: Variantes

Cada fila representa una combinación de producto, talle y color.

Campos:

- id
- producto_id
- talle
- color
- codigo_color
- stock
- activo

Cada combinación debe tener un identificador único.

No asumir que todas las prendas tienen los mismos talles o colores.

## Pestaña: Imagenes

Campos:

- id
- producto_id
- url_original
- url_procesada
- url_publica
- orden
- es_principal
- tipo
- fecha_carga

Un producto puede tener múltiples imágenes.

Debe existir una imagen principal.

## Pestaña: Categorias

Campos:

- id
- nombre
- slug
- descripcion
- imagen
- orden
- activo

## Consideraciones

- No duplicar productos.
- No generar identificadores aleatorios en cada actualización.
- Mantener relaciones mediante IDs.
- Validar referencias entre pestañas.
- Evitar inconsistencias de stock.
- Validar todos los datos antes de escribir.
- Implementar manejo de errores de Google Sheets API.
- Evitar leer toda la planilla innecesariamente en cada solicitud.
- Implementar caché con una estrategia de invalidación cuando se modifique un producto.
- Documentar los límites de concurrencia y las limitaciones transaccionales de Google Sheets.

La estructura debe permitir agregar nuevas pestañas en el futuro, como pedidos, clientes o movimientos de stock.

No crear esas funcionalidades todavía.

---

# 5. ADMINISTRADOR

Ruta sugerida:

/admin

Proteger el acceso mediante Cloudflare Access.

Utilizar autenticación por correo electrónico y restringir el acceso a las cuentas autorizadas.

El backend debe verificar los tokens de identidad de Cloudflare Access en cada operación administrativa protegida.

No confiar únicamente en ocultar rutas o botones en el frontend.

## Dashboard

Mostrar:

- Cantidad de productos activos.
- Productos sin stock.
- Productos con stock bajo.
- Productos destacados.
- Últimos productos modificados.

Agregar accesos rápidos a:
- Nuevo producto.
- Administrar productos.
- Actualizar stock.
- Administrar categorías.

## Gestión de productos

Permitir:

- Crear producto.
- Editar producto.
- Activar/desactivar producto.
- Eliminar lógicamente producto.
- Modificar precio.
- Configurar promociones.
- Marcar como destacado.
- Marcar como nuevo.
- Modificar descripción.
- Gestionar variantes.

La eliminación no debe borrar automáticamente las imágenes de R2 sin una confirmación explícita.

## Gestión de stock

Debe ser extremadamente sencilla desde el celular.

Permitir:
- Buscar productos.
- Seleccionar variante.
- Modificar cantidad.
- Visualizar stock actual.
- Guardar cambios.
- Identificar productos agotados.

Implementar confirmación visual al guardar.

El stock nunca debe modificarse desde el frontend público.

---

# 6. CARGA Y PROCESAMIENTO DE IMÁGENES

Esta es una funcionalidad prioritaria.

Quiero que cargar imágenes sea un proceso simple y rápido.

Desde el administrador debe poder seleccionarse una o varias fotografías directamente desde la galería del teléfono.

## Flujo de carga

1. Seleccionar fotografías.
2. Validar formatos y tamaños.
3. Subir originales a Cloudflare R2.
4. Procesar las imágenes.
5. Mostrar una vista previa.
6. Permitir aprobar o descartar el resultado.
7. Guardar las URLs y relaciones en Google Sheets.
8. Permitir ordenar las fotografías.
9. Seleccionar la fotografía principal.

## Almacenamiento

Guardar:
- Fotografía original.
- Fotografía procesada.
- Versión optimizada para la tienda.

No sobrescribir el archivo original.

Generar nombres de archivo únicos y utilizar identificadores asociados al producto.

Evitar archivos duplicados cuando se reintente una carga.

Implementar operaciones seguras de carga y eliminación.

## Optimización automática

Implementar:
- Compresión.
- Redimensionamiento.
- Conversión a WebP o AVIF cuando sea compatible.
- Generación de tamaños apropiados.
- Carga diferida en el frontend.
- Lazy loading.
- Imágenes responsive.

La optimización no debe alterar la apariencia real de las prendas.

## Eliminación de fondo

Quiero que exista una funcionalidad opcional para quitar el fondo de las fotografías y reemplazarlo por blanco.

Evaluar APIs especializadas de eliminación de fondos.

No asumir que Cloudflare R2 o Cloudflare Images realizan eliminación semántica de fondos.

Diseñar un servicio desacoplado, por ejemplo:

ImageProcessingService
- optimizeImage()
- removeBackground()
- generateVariants()
- uploadProcessedImage()

La implementación de eliminación de fondo debe permitir cambiar de proveedor sin modificar el resto del sistema.

No contratar ni utilizar servicios pagos sin identificar previamente:
- Proveedor.
- Costos.
- Límites gratuitos.
- Requisitos de API.
- Política de privacidad.

Si no hay credenciales configuradas, la funcionalidad debe aparecer deshabilitada o informar que requiere configuración.

## Calidad de imagen

Diferenciar optimización de mejora mediante IA.

La mejora con IA no debe aplicarse automáticamente.

Nunca modificar:
- Color real de la prenda.
- Textura.
- Diseño.
- Estampados.
- Costuras.
- Forma.
- Detalles del producto.

Si se implementa una función de mejora, debe ser opcional y permitir comparar original y resultado.

---

# 7. CARRITO Y PROCESO DE COMPRA

No implementar pagos online.

## Carrito

Permitir:
- Agregar productos.
- Seleccionar variantes.
- Cambiar cantidades.
- Eliminar productos.
- Ver subtotales.
- Ver total general.
- Mantener el carrito al cerrar y volver a abrir el navegador.

Identificar cada producto del carrito por producto y variante.

No permitir cantidades superiores al stock disponible.

## Checkout

Solicitar únicamente:

- Nombre y apellido.
- Número de teléfono.
- Localidad.
- Modalidad de entrega o retiro.

La dirección de entrega puede solicitarse si corresponde a la modalidad elegida.

No almacenar los datos del comprador en Google Sheets, base de datos, logs ni almacenamiento persistente.

Los datos deben mantenerse solamente durante el proceso de compra para generar el mensaje de WhatsApp.

## Validación

Antes de generar el pedido:
- Consultar nuevamente los precios.
- Validar que los productos sigan activos.
- Verificar que las variantes existan.
- Consultar stock actualizado.
- Validar cantidades.
- Calcular el total en el servidor.

No confiar en los precios ni totales calculados exclusivamente en el navegador.

## WhatsApp

Generar un enlace wa.me con el número de AIKIR configurable.

El mensaje debe contener:

- Saludo.
- Nombre del comprador.
- Teléfono.
- Localidad.
- Modalidad de entrega.
- Productos.
- Colores.
- Talles.
- Cantidades.
- Precios unitarios.
- Total.

El mensaje debe estar correctamente codificado para URLs.

El pedido no se considera confirmado automáticamente.

No descontar stock por agregar productos al carrito ni por abrir WhatsApp.

La confirmación y actualización del stock serán manuales.

El número de WhatsApp debe configurarse mediante variables de entorno o configuración administrativa segura, no quedar disperso en componentes.

---

# 8. SEGURIDAD

Implementar buenas prácticas desde el inicio.

- No exponer credenciales de Google Sheets.
- No exponer credenciales de Cloudflare.
- No incluir secretos en variables NEXT_PUBLIC.
- Proteger endpoints administrativos.
- Validar identidad en el backend.
- Validar datos recibidos.
- Sanitizar entradas.
- Validar archivos subidos.
- Limitar tipos MIME y tamaño de archivos.
- Evitar cargas ejecutables.
- Aplicar límites de solicitudes.
- Manejar errores sin revelar información sensible.
- Evitar inyección de fórmulas en Google Sheets.
- No confiar en datos del cliente para precios ni stock.
- Configurar CORS correctamente.
- Restringir las operaciones de R2.
- No permitir que el público modifique productos o stock.
- No almacenar datos personales del comprador.

Usar secretos y variables de entorno de Cloudflare.

Documentar cómo configurar cada secreto mediante Wrangler y Cloudflare Dashboard.

---

# 9. ESTRUCTURA DEL PROYECTO

Proponer una arquitectura modular.

Separar claramente:

- Páginas públicas.
- Componentes visuales.
- Panel administrativo.
- Servicios de negocio.
- Integraciones.
- Repositorios.
- Validaciones.
- Tipos.
- Configuración.

Evitar componentes gigantes.

Evitar lógica de negocio dentro de componentes visuales.

Definir interfaces TypeScript para:
- Product.
- ProductVariant.
- ProductImage.
- Category.
- CartItem.
- CheckoutData.

Definir interfaces para los servicios:
- ProductRepository.
- VariantRepository.
- CategoryRepository.
- ImageStorageService.
- ImageProcessingService.

Google Sheets debe implementarse como una de las posibles fuentes de datos detrás de los repositorios.

Documentar la estructura de carpetas antes de comenzar a desarrollar.

---

# 10. CONFIGURACIÓN Y DESPLIEGUE

Preparar el proyecto para Cloudflare.

Incluir:
- Configuración de Wrangler.
- Configuración de OpenNext, si corresponde.
- Configuración de R2.
- Variables de entorno.
- Secretos.
- Configuración de Google Sheets API.
- Configuración de Cloudflare Access.
- Configuración de dominio.
- Configuración de CORS.
- Configuración de despliegue.

El despliegue debe poder realizarse mediante un procedimiento documentado.

No asumir que las cuentas o credenciales ya existen.

Generar un archivo .env.example con nombres de variables y valores ficticios claramente identificados.

Nunca incluir credenciales reales en el repositorio.

Documentar qué servicios tienen costos potenciales y cuáles pueden funcionar dentro de sus niveles gratuitos.

---

# 11. CALIDAD Y TESTING

No quiero una implementación que solamente funcione visualmente.

Implementar pruebas para:

- Alta de productos.
- Edición de productos.
- Actualización de stock.
- Consulta del catálogo.
- Filtrado.
- Selección de variantes.
- Carrito.
- Cálculo de totales.
- Validación de stock.
- Generación del mensaje de WhatsApp.
- Carga de imágenes.
- Protección de rutas administrativas.
- Validación de archivos.

Probar especialmente el funcionamiento en dispositivos móviles.

Incluir manejo de:
- Estados de carga.
- Errores.
- Operaciones exitosas.
- Formularios incompletos.
- Productos agotados.
- Errores de conexión.
- Fallas de Google Sheets.
- Fallas de Cloudflare R2.

No mostrar datos ficticios como si fueran datos reales.

---

# 12. PLAN DE IMPLEMENTACIÓN

Quiero que trabajes por etapas.

No intentes desarrollar toda la aplicación en una única operación.

## ETAPA 0 — Auditoría y planificación

Antes de modificar archivos:

1. Inspeccionar el repositorio existente.
2. Identificar tecnologías y dependencias.
3. Identificar funcionalidades existentes.
4. Detectar código reutilizable.
5. Detectar problemas de arquitectura.
6. Proponer estructura definitiva.
7. Documentar decisiones técnicas.
8. Identificar servicios externos necesarios.
9. Identificar costos potenciales.
10. Presentar un plan de implementación.

No borrar ni reemplazar funcionalidades existentes sin justificarlo.

Si existe un ecommerce previo, evaluar cómo aprovecharlo.

## ETAPA 1 — Base del proyecto y diseño

Implementar:
- Estructura.
- Sistema de diseño.
- Tipografías.
- Paleta.
- Componentes reutilizables.
- Header.
- Footer.
- Home.
- Catálogo.
- Responsive.

## ETAPA 2 — Catálogo e integración

Implementar:
- Google Sheets API.
- Repositorios.
- Productos.
- Variantes.
- Categorías.
- Fotografías.
- Stock.
- Filtros.

## ETAPA 3 — Carrito y checkout

Implementar:
- Carrito persistente.
- Selección de variantes.
- Validaciones.
- Checkout.
- Generación de pedido por WhatsApp.

## ETAPA 4 — Administrador

Implementar:
- Protección de acceso.
- Dashboard.
- ABM de productos.
- Variantes.
- Stock.
- Categorías.
- Precios.
- Publicación.

## ETAPA 5 — Imágenes

Implementar:
- Integración R2.
- Carga múltiple.
- Optimización.
- Conversión de formatos.
- Previsualización.
- Eliminación opcional de fondo.
- Ordenamiento.

## ETAPA 6 — Testing y publicación

Implementar:
- Pruebas.
- Correcciones.
- SEO.
- Seguridad.
- Rendimiento.
- Configuración de dominio.
- Despliegue en Cloudflare.

Al finalizar cada etapa, presentar:
- Archivos creados y modificados.
- Funcionalidades implementadas.
- Pruebas realizadas.
- Resultados.
- Problemas pendientes.
- Próximos pasos.

No avanzar a la siguiente etapa si existen errores críticos que impidan el funcionamiento de la anterior.

---

# 13. REGLAS DE TRABAJO

Estas reglas son obligatorias:

1. No inventar información de productos.
2. No inventar precios, stock, colores ni talles.
3. No utilizar datos ficticios en producción.
4. No reemplazar fotografías reales por imágenes generadas sin autorización.
5. No modificar las prendas al procesar fotografías.
6. No implementar integraciones pagas sin informar previamente sus costos.
7. No agregar dependencias innecesarias.
8. No duplicar funcionalidades.
9. No hardcodear credenciales.
10. No modificar archivos ajenos al alcance sin justificarlo.
11. Mantener el código tipado.
12. Priorizar simplicidad, mantenibilidad y seguridad.
13. Documentar todas las configuraciones necesarias.
14. Pensar siempre en la experiencia móvil.
15. No simular funcionalidades que todavía no están implementadas.

Cuando falte una decisión importante, consultarme antes de asumir.

Si una funcionalidad requiere credenciales externas, dejar la integración preparada y explicarme exactamente cómo obtenerlas y configurarlas.

No afirmar que algo está implementado o probado si no se verificó realmente.

---

# 14. RESULTADO ESPERADO

Quiero obtener un ecommerce funcional de AIKIR que permita:

**Como cliente:**
- Entrar a la tienda.
- Descubrir productos.
- Ver fotografías.
- Seleccionar talle y color.
- Agregar al carrito.
- Completar sus datos.
- Enviar el pedido a WhatsApp.

**Como administradora:**
- Iniciar sesión desde el celular.
- Crear productos.
- Cargar varias fotografías.
- Optimizar imágenes.
- Quitar fondos opcionalmente.
- Configurar precios y promociones.
- Crear variantes.
- Actualizar stock.
- Publicar y despublicar productos.
- Ver el resultado de los cambios.

El resultado debe ser una tienda visualmente atractiva, rápida, segura, fácil de administrar y preparada para crecer.

La prioridad es construir una primera versión sólida sin sobreingeniería ni costos mensuales innecesarios.

---

# PRIMERA TAREA

Por ahora NO comiences a implementar todo.

Primero realizá la ETAPA 0: auditoría y planificación.

Quiero que me entregues:

1. Análisis del estado actual del proyecto.
2. Arquitectura propuesta.
3. Diagrama de componentes e integraciones.
4. Estructura de carpetas.
5. Modelo de datos de Google Sheets.
6. Servicios externos necesarios.
7. Costos estimados y límites gratuitos.
8. Variables de entorno necesarias.
9. Riesgos técnicos.
10. Cronograma de implementación por etapas.

Después de presentar ese análisis, esperá mi aprobación para comenzar con la implementación.

Quiero que trabajemos de forma iterativa, revisando y validando cada etapa.