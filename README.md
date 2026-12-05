# Agenda Serena — Paquete para hacerla app normal (fuera de Muse)

Esto es un **proyecto PWA listo para subir a hosting**. No es un APK ni una app de tienda.
La app de verdad, con base de datos por psicóloga, aún no existe fuera de Muse: este paquete
es el punto de partida real, con pantallas que funcionan y datos guardados en el celular.

## Qué archivos son

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Todas las pantallas: login, inicio, agenda, reservar, pacientes, finanzas, ajustes. |
| `styles.css` | Diseño: cielo, nubes animadas, temas Serena / Bosque / Atardecer / Lila, animación suave al presionar iconos. |
| `app.js` | La lógica: login, agenda por semanas, sesión con temporizador, cobro, finanzas, lectura simulada de tickets, guía que señala cada icono. |
| `manifest.json` | Dice que es instalable como app: nombre, colores, icono. |
| `service-worker.js` | Cachea la app para que se abra sin internet en lo básico, después de la primera visita con internet. |
| `schema.sql` | Tablas para el backend real: profesionales, pacientes, citas, solicitudes, pagos, gastos, gastos fijos, lista de espera. |
| `API.md` | Los endpoints que el backend real debe tener. |
| `README.md` | Este archivo: el proceso paso a paso. |

Ejemplo usado en todo el paquete: **Licenciada Nadiela**, psicóloga clínica, cédula 1234567.
No hay datos reales de Yareli en el paquete.

## Cómo subirlo — paso a paso

### Opción A: GitHub Pages (gratis, recomendada para probar)

1. Crea una cuenta en GitHub (si no tienes).
2. Crea un repositorio nuevo, por ejemplo `agenda-serena`.
3. Sube TODOS los archivos de esta carpeta a ese repositorio (sin meterlos en otra subcarpeta).
4. En el repositorio ve a **Settings → Pages**.
5. En "Branch" elige `main` y carpeta `/ (root)`. Guarda.
6. Espera 1-2 minutos. Tu página será: `https://TU-USUARIO.github.io/agenda-serena/`
7. Abre esa dirección en el celular.

### Opción B: Netlify Drop (más fácil, sin cuenta de GitHub)

1. Entra a https://app.netlify.com/drop
2. Arrastra la carpeta completa `codigo-app-normal`.
3. Te da un enlace. Ábrelo en el celular.

### Opción C: Tu hosting / tu página de Grupo MultiNegocio

1. Sube los archivos por FTP o por el panel de tu hosting, a una carpeta como `/agenda-serena/`.
2. La dirección será `https://tudominio.com/agenda-serena/` (el dominio todavía no está comprado; esto es para cuando lo tengas).

## Cómo instalarla como app en el celular

1. Abre el enlace en Chrome (Android) o Safari (iPhone).
2. Android: menú (⋮) → **"Instalar app"** o **"Agregar a pantalla de inicio"**.
3. iPhone: botón Compartir → **"Agregar a pantalla de inicio"**.
4. Ya queda el icono de Agenda Serena. La primera vez necesita internet; después abre sin internet en lo básico.

## Cómo probarla

1. Abre la app. Toca **Crea tu cuenta**, pon correo y contraseña (mínimo 6 caracteres).
2. Completa tu registro: nombre, cómo quieres que te digan, fecha de nacimiento, nombre oficial, especialidad, cédula.
3. La primera vez aparece el recorrido: señala cada icono y explica su función. También está en **Ajustes → Cómo funciona tu app**.
4. En **Agenda**, elige un día, marca verde/rojo, agrega un paciente y agenda una cita.
5. En **Inicio** toca **Mis finanzas** (el círculo animado) para ir a Finanzas.
6. En **Finanzas**, sube un gasto: pega el texto de un ticket en el campo de ticket y toca **Leer el ticket** (en este paquete la lectura es simulada; en el backend real la lee una IA).
7. En **Ajustes**, cambia tu nombre oficial, tu foto, el diseño, los recordatorios y tu enlace de reserva (`reserva/tu-codigo`).
8. Para probar la reserva de pacientes: en **Reservar** está tu enlace. El paciente lo abre sin instalar nada.

## Qué SÍ hace este paquete

- Login y registro con contraseña (guardada solo en tu celular, en localStorage).
- Saludo según la hora, nubes animadas, sol/luna, temas preestablecidos.
- Agenda por semanas: se abre el domingo para lunes a sábado; los pacientes no reservan fuera de esa semana; solo la psicóloga agenda cualquier día.
- Calendario verde/rojo, horarios libre/ocupado, cancelación del día por emergencia (avisa por fuerza mayor, no cuenta falta).
- Sesión: confirmar llegada, temporizador de 50 min, círculo flotante dentro de la app, cobro en efectivo / transferencia / esperar / pagado antes, registro automático en ingresos.
- Pacientes: nombre, teléfono, correo, fecha de nacimiento (edad calculada), tutor si es menor, nota, registro automático tras su primera sesión.
- Finanzas: ingresos separados efectivo/transferencia, gastos, gastos fijos con alerta 5 días antes, lectura simulada de tickets.
- Guía que señala cada icono, diseños, enlace único de reserva por psicóloga.
- Funciona offline en lo básico después de la primera carga (PWA + service worker).

## Qué NO hace todavía (falta para la app real)

- **No hay backend real.** Los datos viven solo en el celular que la abre (localStorage). Si borras los datos del navegador, se pierden. No se comparten entre celulares.
- **No hay base de datos por psicóloga.** Para que 100 psicólogas la usen sin cruzarse, falta un servidor con `schema.sql` y la API de `API.md` (Supabase / PostgreSQL es lo recomendado).
- **No hay autenticación real.** El login social (Google/Apple/Facebook/Microsoft) aquí es simulado; falta OAuth real. La contraseña aquí es un hash simple de prueba, no PBKDF2/bcrypt de producción.
- **No hay pagos reales.** Ni membresía de $10/semana (Grupo MultiNegocio), ni cobro con tarjeta: falta Stripe / Mercado Pago o verificación de transferencia.
- **No hay notificaciones push reales.** Las notificaciones aquí son avisos dentro de la app. Para avisar aunque la app esté cerrada falta push (Firebase Cloud Messaging) y permisos del sistema.
- **No hay APK ni app de tienda.** Esto es una PWA: se instala desde el navegador. Para un APK hay que envolverla con Capacitor / TWA, o construirla en Flutter / React Native con el mismo `schema.sql` y `API.md`.
- **No bloquea capturas de pantalla al 100%.** Ninguna página web puede impedir una captura del sistema del celular. La foto no tiene botón de guardar, pero la captura es del teléfono, no de la app.
- **No lee tickets reales con IA.** El botón "Leer el ticket" aquí solo busca el monto y la tienda en el texto que pegues. La lectura real con visión es un endpoint del backend (`POST /gastos/leer-ticket`).
- **No hay WhatsApp / calendario / galería / micrófono automáticos.** Están los enlaces y la subida de archivos, pero la conexión directa al sistema del celular con todos los permisos es de la versión instalable (APK / Capacitor), no de esta PWA.

## Orden recomendado para hacerla app normal de verdad

1. Subir este PWA y probarlo (esta semana).
2. Crear el backend con `schema.sql` + `API.md` en Supabase (gratis al inicio).
3. Conectar login real + OAuth, y que los datos ya no vivan en localStorage sino en el servidor.
4. Conectar el pago de membresía $10/semana y el bloqueo si no está pagada.
5. Envolver el PWA con Capacitor para sacar el APK e instalarlo desde la página de Grupo MultiNegocio.
6. Comprar el dominio (grupomultinegocio.com) y poner la página y la app ahí.

## Licencia y datos

- Los datos de ejemplo (Licenciada Nadiela, Mariana López) son inventados para probar.
- No subas datos reales de pacientes a una prueba pública: primero el backend con cuentas separadas.
