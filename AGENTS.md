# AGENTS.md

## Alcance

Aplica estas convenciones a las pantallas, componentes y servicios de NGX. Antes de cambiar una vista, revisa el módulo y los componentes compartidos en `src/app/@theme/`. En las pantallas existentes, aplica el estándar a lo que agregues o modifiques y limita los cambios al flujo solicitado.

## Botones

- Usa `nbButton`, los estados de Nebular y los iconos del tema. Respeta los tamaños, espaciados y colores del tema.
- Usa `primary` para la acción principal de la vista, como **Buscar**, **Nuevo** o **Actualizar**. Usa `success` para **Guardar** y **Exportar Excel**, `basic` con `outline` para **Cancelar** o **Volver**, `info` para acciones de consulta por fila y `danger` para acciones destructivas.
- Usa `size="small"` en barras de herramientas y `size="tiny"` para acciones por fila. En formularios, usa el tamaño normal y reserva `type="submit"` para la acción de guardar o enviar. Declara `type="button"` para las demás acciones dentro del formulario.
- Durante una operación, deshabilita la acción que podría duplicarla. En botones que solo muestran un icono, incluye un nombre accesible con `aria-label`.

## Tablas de datos

La referencia visual es [Listas de precios](src/app/pages/compras/proveedores/listas-precios.component.html) y su [SCSS](src/app/pages/compras/proveedores/listas-precios.component.scss). Reutiliza `ngx-table-toolbar` y `ngx-table-pagination` de `ThemeModule` en tablas nuevas y al modificar su barra de herramientas o paginación.

- Conserva `table-wrap` y `listas-table` como referencia de diseño. Coloca la búsqueda con icono arriba y **Exportar Excel** en la parte superior derecha. Coloca la navegación y el contador de rango al pie. Incluye el selector de tamaño de página.
- Toda tabla de datos debe tener búsqueda, orden ascendente y descendente por encabezados relevantes, paginación y exportación a Excel. Muestra el orden activo y permite accionarlo con teclado. Incluye estados de carga, error con reintento y resultados vacíos.
- Para tablas con datos en cliente, mantén `items` como fuente, `displayItems` como resultado filtrado y ordenado, y `paginatedItems` como página actual. Reinicia o ajusta la página al cambiar filtros o tamaño. Usa `trackBy` con una clave estable.
- Si la API pagina, envíale filtros, orden y página, y usa el total que devuelve. La búsqueda y el orden se aplican al conjunto completo en el servidor.

### Exportación a Excel

- Exporta un archivo `.xlsx` con el conjunto autorizado que coincide con los filtros actuales, en el orden actual y abarcando todas las páginas. En cliente, usa `displayItems`. Con paginación de servidor, usa una operación de exportación o consulta de la API que aplique los mismos filtros y orden al conjunto completo.
- Reutiliza `xlsx`, que ya está instalado, para generar archivos en cliente. Usa encabezados legibles y excluye las columnas de acciones y los datos internos que la tabla no muestra. Deshabilita la exportación mientras se procesa o cuando el resultado esté vacío.

## Formularios

Usa [Nuevo artículo](src/app/pages/compras/articulos/nuevo-articulo.component.html) y su [SCSS](src/app/pages/compras/articulos/nuevo-articulo.component.scss) como referencia para la tarjeta, la cuadrícula adaptable y la fila de acciones. Para los filtros de una tabla, sigue el patrón `filters-grid` y `field` de Listas de precios.

- Usa `nb-card` con encabezado y cuerpo, etiquetas visibles encima de los controles y componentes de Nebular como `nbInput`, `nb-select` y `nb-checkbox`. Usa `fullWidth` en entradas y selectores. Asocia cada etiqueta con su control e identifica los campos obligatorios.
- Agrupa los campos relacionados. Reduce las columnas conforme se estrecha la pantalla hasta llegar a una sola en móvil. Coloca las acciones al final, alineadas a la derecha, con la acción principal al final de la fila.
- Usa formularios reactivos de Angular para altas y ediciones. Centraliza sus validaciones en el formulario y muestra el error junto al campo después de interactuar con él o intentar enviar. Durante el guardado, evita envíos duplicados y conserva los valores si falla la API.

## Organización del código

Usa el patrón **componente → servicio del módulo → API**. Mantén el código del flujo junto a su funcionalidad en `src/app/pages/`. [FamiliasService](src/app/pages/catalogos/familias/familias.service.ts) muestra cómo tipar una petición y usar la URL del entorno.

- **Componente.** Maneja el formulario, el estado visual, filtros locales, navegación y eventos. Coordina las acciones llamando al servicio. Las plantillas muestran datos y enlazan eventos.
- **Servicio del módulo.** Concentra las peticiones con `HttpClient`, construye las URL desde `environment.apiBase`, tipa los contratos de entrada y salida y adapta la respuesta a lo que consume la pantalla. Reutiliza los servicios existentes y el interceptor de autenticación. En código nuevo o al mover una petición existente, ubica el acceso HTTP en el servicio correspondiente.
- **Lógica de la aplicación.** Mantén en el componente las transformaciones sencillas que solo afectan la presentación. Cuando haya reglas o cálculos reutilizados, o suficientemente complejos para verificarlos de forma aislada, extráelos a funciones puras junto al módulo. Si varios componentes necesitan coordinar el mismo flujo con estado, usa un servicio del módulo para ese caso. La autorización y las reglas definitivas sobre datos y operaciones se validan en la API.
- Crea archivos de modelos o utilidades cuando haya un uso concreto que lo justifique. Prefiere funciones y tipos sencillos. Evita capas genéricas de repositorios, clases base y servicios que solo delegan una llamada.

## Dependencias

Reutiliza Angular, Nebular, RxJS y las dependencias ya instaladas. Agrega una librería únicamente cuando sea estrictamente necesaria para un requisito concreto y las capacidades del navegador, del framework y del proyecto no permitan cubrirlo de forma mantenible. Si se agrega una, documenta qué requisito resuelve y por qué las herramientas existentes son insuficientes. Evita actualizar dependencias como parte de cambios ajenos a ellas.

## Verificación

- Comprueba el flujo desde su punto de entrada y ejecuta `npm run build` cuando cambie código de la aplicación.
- En tablas, verifica filtro, orden, paginación y que el Excel refleje el resultado completo con esos filtros y ese orden. Comprueba también los estados de carga, error y vacío.
- En formularios, verifica la vista en ancho reducido, los errores de validación y el envío. En cambios de API, verifica el método, la URL y el manejo de la respuesta y del error.
