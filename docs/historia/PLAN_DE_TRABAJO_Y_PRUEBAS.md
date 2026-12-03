# VIRTU — Módulo de Historia Universal

**Responsable del módulo:** Romina  
**Rama de trabajo:** `feature/romina-historia`  
**Materia:** Historia (`APP_SLUG = 'historia'`)  
**Backend:** `https://backend-virtu.onrender.com/api`

Este documento organiza el trabajo del módulo de Historia y registra los casos de prueba exigidos en el Plan de Pruebas de Virtu. Los resultados se dejan como **Pendiente** hasta ejecutarlos contra el Backend real; no se consideran aprobados por el solo hecho de compilar la aplicación.

## 1. Alcance del módulo

- Autenticación compartida y navegación por rol (Estudiante / Docente).
- Consulta de unidades y lecciones de Historia.
- Detalle de lección y registro manual de estudio cuando no existe cuestionario.
- Cuestionario secuencial con retroalimentación inmediata y calificación final.
- Glosario de Historia con búsqueda.
- Línea de tiempo histórica.
- Panel docente de solo lectura: cursos, estudiantes, avance y detalle de respuestas.

No se modifican las funcionalidades propias de Biología, Cálculo, Física, Inglés ni Química.

## 2. Backlog propuesto del módulo

| ID     | Historia de usuario                                                                                         | Criterios de aceptación                                                                                                                                            | Estimación |
| ------ | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------: |
| HIS-01 | Como estudiante o docente, quiero iniciar sesión con mis credenciales para acceder según mi rol.            | Credenciales válidas permiten entrar; inválidas muestran error comprensible; campos vacíos se validan; el token se guarda de forma adecuada.                       |       3 SP |
| HIS-02 | Como estudiante, quiero ver las unidades y lecciones de Historia para organizar mi aprendizaje.             | Se consulta `/contenidos/historia`; se muestran unidades, lecciones y estados ESTUDIADO/PENDIENTE; se presenta carga, vacío y error.                               |       5 SP |
| HIS-03 | Como estudiante, quiero abrir una lección para leer su contenido y registrar mi avance.                     | Se consulta `/lecciones/:id`; si no tiene cuestionario se habilita marcar estudiado; si tiene cuestionario se ofrece la evaluación.                                |       3 SP |
| HIS-04 | Como estudiante, quiero responder un cuestionario paso a paso para comprobar lo aprendido.                  | Se inicia el intento; se muestran preguntas y opciones; cada respuesta se confirma una sola vez; hay retroalimentación; al finalizar se muestra nota y aprobación. |       8 SP |
| HIS-05 | Como estudiante, quiero buscar conceptos y acontecimientos históricos para consultar sus definiciones.      | Se consulta `/glosarios/historia`; el buscador filtra por `q`; se muestra definición y fecha cuando exista.                                                        |       5 SP |
| HIS-06 | Como estudiante, quiero explorar una línea de tiempo para comprender el orden de los acontecimientos.       | Al seleccionar un evento se consulta `/glosarios/historia/linea-tiempo/:id` y se muestran dos eventos anteriores y dos posteriores, según la API.                  |       3 SP |
| HIS-07 | Como docente, quiero consultar los cursos y el avance de mis estudiantes para supervisar su aprendizaje.    | Se listan cursos asignados; se muestran estudiantes, porcentaje de avance y promedio; el panel es de solo lectura.                                                 |       5 SP |
| HIS-08 | Como docente, quiero revisar los aciertos y desaciertos de un estudiante por lección.                       | Se consulta el detalle por estudiante y lección; se muestra nota vigente, aciertos, desaciertos y detalle de respuestas.                                           |       5 SP |
| HIS-09 | Como equipo, queremos validar el módulo en los casos de prueba definidos para entregar una versión estable. | Se registran resultados reales, defectos, severidad, corrección y evidencia; todos los casos críticos de prioridad 1 pasan.                                        |       5 SP |

## 3. Contrato de API utilizado

| Función                                    | Método y ruta                                                 |
| ------------------------------------------ | ------------------------------------------------------------- |
| Login                                      | `POST /auth/login`                                            |
| Perfil de sesión (si se requiere refresco) | `GET /auth/me`                                                |
| Contenido de Historia                      | `GET /contenidos/historia`                                    |
| Detalle de lección                         | `GET /lecciones/:id`                                          |
| Marcar estudiada sin cuestionario          | `POST /lecciones/:id/marcar-estudiado`                        |
| Iniciar cuestionario                       | `POST /cuestionarios/:id/iniciar`                             |
| Responder pregunta                         | `POST /intentos/:intentoId/responder`                         |
| Finalizar cuestionario                     | `POST /intentos/:intentoId/finalizar`                         |
| Listar/buscar glosario                     | `GET /glosarios/historia?q=termino`                           |
| Línea de tiempo                            | `GET /glosarios/historia/linea-tiempo/:id`                    |
| Cursos del docente                         | `GET /docente/cursos`                                         |
| Estudiantes de un curso                    | `GET /docente/cursos/:cursoId/estudiantes`                    |
| Resultados de una lección                  | `GET /docente/estudiantes/:estudianteId/lecciones/:leccionId` |

Todas las rutas protegidas se consumen con `Authorization: Bearer <TOKEN_JWT>`. La API es responsable de validar roles, respuestas y progreso; el frontend no calcula por su cuenta la respuesta correcta.

## 4. Datos de prueba documentados

- Estudiante: `alumno1` / `Estudiante123!`.
- Docente: `profesor1` / `Docente123!`.
- Curso 1: `4to Medio A`, con estudiante de prueba.
- Curso 2: `4to Medio B`, curso vacío para probar estados sin alumnos.
- Historia: contenido ID 6, unidad ID 6 y lección ID 6.
- Cuestionario ID 1 asociado a la lección ID 6; cinco preguntas; límite de 300 segundos.
- Umbral de aprobación: al menos 4/5 aciertos.
- Glosario: ID 1 Toma de la Bastilla (1789); ID 2 Maximilien Robespierre (1794).

La hoja de ruta de datos indica que `alumno1` ya tiene un intento aprobado y una nota vigente de 7.0. Para verificar un nuevo intento, registrar fecha/hora e identificar el intento recién creado, sin confundirlo con el historial anterior.

## 5. Casos de prueba

Registrar el resultado obtenido y la evidencia después de ejecutar cada caso contra el Backend. Prioridad 1 es crítica.

| ID    | Caso                      | Entrada / acción                      | Resultado esperado                            | Prioridad | Resultado real |
| ----- | ------------------------- | ------------------------------------- | --------------------------------------------- | --------: | -------------- |
| CP-01 | Inicio correcto           | Usuario válido y contraseña válida    | Acceso al sistema                             |         1 | Pendiente      |
| CP-02 | Contraseña incorrecta     | Contraseña errónea                    | Mensaje de error                              |         2 | Pendiente      |
| CP-03 | Campos vacíos             | Usuario y/o contraseña vacíos         | Solicitar completar campos                    |         3 | Pendiente      |
| CP-04 | Ver lista de lecciones    | Abrir módulo                          | Se muestran las lecciones                     |         1 | Pendiente      |
| CP-05 | Abrir lección             | Seleccionar una lección               | Se muestra contenido completo                 |         1 | Pendiente      |
| CP-06 | Navegar entre lecciones   | Siguiente / anterior o volver a lista | Cambio correcto                               |         2 | Pendiente      |
| CP-07 | Resolver cuestionario     | Responder preguntas                   | Guarda respuestas                             |         1 | Pendiente      |
| CP-08 | Calificación automática   | Finalizar cuestionario                | Muestra nota obtenida                         |         2 | Pendiente      |
| CP-09 | Preguntas sin responder   | Finalizar sin responder todas         | Solicita completar o confirma envío según API |         3 | Pendiente      |
| CP-10 | Ver términos              | Abrir glosario                        | Lista disponible                              |         2 | Pendiente      |
| CP-11 | Buscar término            | Buscar `Bastilla` o `Robespierre`     | Muestra coincidencias                         |         3 | Pendiente      |
| CP-12 | Consultar definición      | Seleccionar término                   | Muestra definición                            |         2 | Pendiente      |
| CP-13 | Ver estudiantes del curso | Abrir panel docente y curso 1         | Lista disponible con porcentaje de avance     |         1 | Pendiente      |

### Criterio de aceptación

- El 100% de los casos de prueba de prioridad 1 debe resultar exitoso.
- No deben existir errores que impidan utilizar la aplicación.
- Probar usabilidad: navegación, claridad de botones y comprensión de mensajes.
- Probar compatibilidad en Android y distintas resoluciones.

### Registro de defectos

| ID      | Módulo   | Error encontrado                         | Severidad           | Estado    | Evidencia       |
| ------- | -------- | ---------------------------------------- | ------------------- | --------- | --------------- |
| BUG-___ | Historia | Completar después de reproducir el error | Alta / Media / Baja | Pendiente | Captura o pasos |

## 6. Evidencias Scrum para completar en Discord

Estas plantillas sirven para documentar reuniones reales. No reemplazan capturas ni mensajes auténticos de Discord.

### Daily Scrum

Publicar una entrada por integrante con:

- **Qué hice:** tarea concreta terminada desde el último Daily.
- **Qué haré:** tarea concreta que realizaré a continuación.
- **Bloqueos:** impedimentos reales o “Ninguno”.
- **Acuerdo / responsable:** cómo se resolverá el bloqueo y quién dará seguimiento.

Guardar 3 a 4 capturas donde se vean fecha/hora, participantes y notas de bloqueos.

### Sprint Review

- **Incremento demostrado:** pantalla o funcionalidad navegable que se mostró.
- **Cómo aporta al objetivo:** valor para estudiante o docente.
- **Problema encontrado y resolución:** hecho verificable.
- **Trabajo pendiente y motivo:** tarea y causa.
- **Feedback recibido:** comentario real y ajuste del backlog.

### Sprint Retrospective

- **Qué funcionó:** práctica concreta del equipo.
- **Qué debe mejorar:** problema observable, no una frase genérica.
- **Obstáculos:** causa y efecto en el Sprint.
- **Acción concreta para el próximo Sprint:** acción, responsable y fecha de revisión.

La rúbrica solicita evidencia de retrospectivas y acciones de mejora aplicadas. Documentar al menos dos retrospectivas en Discord, según la versión detallada de la rúbrica.

## 7. Lista de evidencias para la defensa

- [ ] Captura del tablero Trello/Jira/GitHub Projects con historias, estimaciones y estados.
- [ ] Capturas de 3 a 4 Daily Scrums con fecha/hora y participantes.
- [ ] Mensaje o hilo de Sprint Review con el incremento demostrado.
- [ ] Dos retrospectivas con “Qué funcionó / Qué mejorar / Acción concreta”.
- [ ] Capturas de login de estudiante y docente.
- [ ] Capturas de unidades, lección y estados de progreso.
- [ ] Capturas del cuestionario, retroalimentación y nota final.
- [ ] Capturas del glosario y línea de tiempo.
- [ ] Capturas del panel docente y resultados.
- [ ] Plan de pruebas actualizado con resultado real y BUGs.

## 8. Preguntas de reflexión para la exposición

1. ¿Cuál fue el mayor bloqueo técnico o de coordinación que enfrentaron y cómo lo resolvieron usando Scrum?
2. ¿Qué práctica de Scrum les costó más adoptar al inicio y qué cambiarían si empezaran el proyecto hoy?

Responder con ejemplos reales del trabajo y enlazarlos con las evidencias de Discord y el tablero.

## 9. Trazabilidad con ERS-MOD-HIS y límites del contrato API

La ERS-MOD-HIS conserva los requisitos originales RF-01 a RF-25, RH-01 a RH-10 y RNF-01 a RNF-12. La implementación del frontend debe respetar el contrato de API disponible; no se deben inventar campos, contenidos ni endpoints.

| Requisito / grupo                     | Soporte identificado en el contrato entregado                                                                                                       | Estado que debe verificarse                                                                                                                        |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| RF-01 a RF-03 / HU-01                 | `GET /contenidos/historia` entrega unidades, lecciones y estado.                                                                                    | Implementado en interfaz; probar con Backend.                                                                                                      |
| RF-04 a RF-09 / HU-02                 | `GET /lecciones/:id` documenta `titulo`, `definicion`, `ejemplo`, `tieneCuestionario` y estado.                                                     | La API entregada no garantiza campos separados para causas, consecuencias, lugares, personajes ni resumen; mostrar solo datos realmente recibidos. |
| RF-10 y RF-11 / HU-04                 | `GET /glosarios/historia?q=...` permite listar y buscar; los campos documentados incluyen acontecimiento, temática, definición, fecha y cronología. | Implementado en interfaz; probar búsquedas `Bastilla` y `Robespierre`.                                                                             |
| RF-12 y RF-13 / RH-01 a RH-03 / HU-03 | `GET /glosarios/historia/linea-tiempo/:id` devuelve evento actual, dos anteriores y dos posteriores.                                                | Implementado en interfaz; validar el ID 1 y el orden 1789–1794.                                                                                    |
| RF-14 / RH-10                         | El contrato de glosario/lección proporcionado no especifica un campo general de imágenes o mapas para Historia.                                     | Pendiente de confirmar contenido/endpoint con Backend o Product Owner; no inventar recursos.                                                       |
| RF-15 a RF-17 / HU-05                 | Inicio, respuesta secuencial y finalización de cuestionario; la respuesta devuelve `esCorrecta` y `explicacion`.                                    | Implementado en interfaz; probar el intento completo con datos reales.                                                                             |
| RF-18 y RF-19 / RH-08 y RH-09 / HU-06 | El contrato entregado no define endpoints o tipos de pregunta específicos para ordenar acontecimientos o asociar conceptos.                         | Pendiente de confirmación del Backend; no simular persistencia.                                                                                    |
| RF-20 a RF-22 / HU-07                 | El estado de lección se obtiene desde contenidos; la API actualiza progreso al aprobar o marcar manualmente cuando no hay cuestionario.             | Implementado en interfaz; verificar persistencia después de recargar.                                                                              |
| RF-23 y RF-24 / HU-08                 | Cursos, estudiantes y detalle de respuestas del docente en endpoints `/docente/...`.                                                                | Implementado en interfaz de solo lectura; probar cursos 1 y 2.                                                                                     |
| RF-25 / ND-03                         | El detalle por lección muestra aciertos, desaciertos y respuestas por pregunta.                                                                     | Parcial: permite inspección por lección; el contrato no especifica un reporte agregado de dificultades.                                            |
| RNF-01 a RNF-05 y RNF-09              | Diseño móvil, navegación, mensajes, estados de carga/error y estilos adaptables.                                                                    | Revisar en Android y en varios tamaños; el bundle no sustituye la prueba en dispositivo.                                                           |
| RNF-06 y RNF-07                       | JWT Bearer; almacenamiento seguro nativo con SecureStore y sesión web. El backend valida permisos.                                                  | Revisar sesión expirada, rol incorrecto y acceso denegado.                                                                                         |
| RNF-08 y RNF-10                       | El módulo permanece dentro de `src/modules/historia`; la navegación raíz es el único punto compartido que se integra.                               | Coordinar con Core/PO antes de integrar a la rama común.                                                                                           |
| RNF-11 y RNF-12                       | Servicios y pantallas separados; el progreso queda en el Backend.                                                                                   | Revisar mantenibilidad y persistencia en pruebas reales.                                                                                           |

### Reglas de negocio que no deben romperse

- La aplicación individual utiliza `APP_SLUG = 'historia'` y no presenta selector de materias.
- Las rutas protegidas llevan `Authorization: Bearer <TOKEN_JWT>`.
- Si una lección tiene cuestionario, no se ofrece el marcado manual; debe aprobarse con al menos 4 de 5 según el Change Request.
- Si una lección no tiene cuestionario, se permite `POST /lecciones/:id/marcar-estudiado`.
- El frontend nunca recibe ni calcula `esCorrecta` antes de enviar la respuesta; la corrección y explicación llegan desde el Backend.
- Las respuestas confirmadas son inmutables. Evitar doble envío desde la interfaz.
- El panel docente es de solo lectura y solo debe mostrar cursos/estudiantes autorizados por el Backend.
- Para pruebas del cuestionario de Historia se utiliza `cuestionarioId: 1`, asociado a la lección `id: 6`; tiene cinco preguntas y límite de 300 segundos.

### Pendientes externos que no se pueden certificar desde el código

- Disponibilidad real del servidor y ejecución de los endpoints: pendiente porque el entorno de revisión no pudo resolver el dominio de producción.
- Validación de login, permisos, escritura de respuestas y persistencia en MySQL: pendiente de ejecución con las cuentas de prueba.
- Compatibilidad real en Android y distintos tamaños: pendiente de ejecutar en dispositivo/emulador.
- APK instalable: pendiente de compilar con el entorno EAS/Android del propietario del proyecto.
- Historias, Dailys, Reviews, Retrospectives y capturas de Discord/Trello: deben corresponder a reuniones y actividad reales del equipo.
