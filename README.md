# Sistema IMPULSO

Plataforma web para votar en vivo durante la Asamblea Regional Rover. Los administradores crean preguntas, los votantes responden desde el celular con un código de 4 números y los resultados aparecen al cerrar cada pregunta.

- **Sitio:** https://sistemaorion.antioquiascout.org
- **Panel de administración:** https://sistemaorion.antioquiascout.org/admin

> El proyecto nació como «Sistema Orión». Ese nombre sigue en el repositorio, en la dirección web y en partes del código. Es la misma aplicación.

## Por dónde empezar

| Si necesitas… | Ve a |
| --- | --- |
| Recibir la plataforma de quien la manejaba | [1. Recibir la plataforma](#1-recibir-la-plataforma) |
| Entender cómo funciona | [2. Conceptos básicos](#2-conceptos-básicos) |
| Dirigir una asamblea (no hace falta programar) | [3. Guía para una asamblea](#3-guía-para-una-asamblea) |
| Saber qué hace cada botón | [4. Referencia del panel](#4-referencia-del-panel) |
| Explicarles a los votantes cómo votar | [5. Guía para votantes](#5-guía-para-votantes) |
| Resolver algo que falla | [6. Solución de problemas](#6-solución-de-problemas) |
| Respaldar, empezar de cero o cambiar la contraseña | [7. Mantenimiento](#7-mantenimiento) |
| Cambiar el código | [8. Guía técnica](#8-guía-técnica) |

---

## 1. Recibir la plataforma

Para manejarla por completo necesitas estos accesos. Pídelos todos **antes** de que se retire la persona anterior.

| Acceso | Para qué sirve | ¿Imprescindible? |
| --- | --- | --- |
| Contraseña del panel | Crear grupos y preguntas, y dirigir la votación | Siempre |
| **Vercel** (proyecto del sitio) | Publicar, cambiar contraseñas y ver errores | Para mantenimiento |
| **Supabase** (base de datos e imágenes) | Respaldar, limpiar y reactivar la base | Para mantenimiento |
| **GitHub** (`dvillaal/sistema-orion`, privado) | Ver y cambiar el código | Para cambios de código |
| DNS de `antioquiascout.org` | Conservar o mover la dirección web | Solo si cambia el dominio |

Lista de entrega:

- [ ] Puedo entrar al panel con la contraseña.
- [ ] Tengo mi propio usuario en Vercel, Supabase y GitHub, con permisos para administrar el proyecto.
- [ ] Sé quién administra el dominio `antioquiascout.org`.
- [ ] Recibí por aparte los respaldos de asambleas anteriores. **No están en GitHub.**
- [ ] Cambié la contraseña del panel y cerré las sesiones anteriores ([cómo hacerlo](#73-cambiar-la-contraseña-o-cerrar-todas-las-sesiones)).
- [ ] Hice un ensayo completo ([sección 3.2](#32-ensayo-general)).

Nunca guardes contraseñas ni claves en este archivo, en GitHub ni en un chat de grupo.

---

## 2. Conceptos básicos

| Término | Significado |
| --- | --- |
| **Grupo** | Grupo rover que participa en la asamblea. |
| **Votos habilitados** | Cuántos votos puede emitir un grupo en cada pregunta. |
| **Puesto** | Cada uno de esos votos. Un grupo con 3 votos habilitados tiene los puestos 1, 2 y 3. |
| **Código de puesto** | Los 4 números con los que vota un puesto, por ejemplo `0482`. En la pantalla de inicio aparece como «Código de Votación». |
| **Pregunta** | Lo que se vota, con sus opciones. |
| **Lanzar** | Abrir una pregunta para que se pueda votar. |
| **Cerrar** | Terminar la votación y mostrar los resultados. |
| **Vista de proyección** | Pantalla para el proyector: avance y resultados, sin códigos. |
| **Acta** | Página con todos los resultados, lista para imprimir o guardar en PDF. |

### Estados de una pregunta

```text
Borrador ──Lanzar──▶ Abierta ──Cerrar──▶ Cerrada
```

| | Borrador | Abierta | Cerrada |
| --- | --- | --- | --- |
| ¿Se puede votar? | No | Sí | No |
| ¿Se puede editar? | Sí | No | No |
| ¿Se puede eliminar? | Sí | No, primero se cierra | Sí, junto con sus votos |
| ¿Se puede duplicar? | Sí | Sí | Sí |
| ¿Se ven los totales? | No | No | Sí |

**No hay vuelta atrás:** una pregunta lanzada no regresa a Borrador y una cerrada no se reabre.

### Reglas que el sistema siempre cumple

1. Cada código vota **una sola vez por pregunta**, aunque se use en varios dispositivos.
2. El voto es **definitivo**: nadie puede cambiarlo.
3. Ninguna pantalla muestra qué eligió un puesto o un grupo. Mira también [la nota sobre el voto secreto](#voto-secreto-qué-está-protegido-y-qué-no).
4. Los totales solo aparecen cuando la pregunta se cierra.
5. Al lanzar una pregunta se **fija cuántos votos tiene cada grupo** en ella. Si después agregas votos, ese máximo no cambia hasta la siguiente pregunta que lances.
6. Un grupo registrado después de lanzar una pregunta no participa en ella.
7. El sistema **no declara ganadores ni resuelve empates**. Ordena las opciones de más a menos votos; la asamblea interpreta el resultado.
8. No hay cierre automático ni temporizador: las preguntas se cierran a mano.

---

## 3. Guía para una asamblea

### 3.1 Días antes

1. **Comprueba que el sitio abre** y que puedes entrar al panel. Si lleva tiempo sin usarse, revisa que la base de datos no esté [pausada](#la-página-muestra-un-error-o-no-carga-nada).
2. **Si hay datos de la asamblea anterior**, [respáldalos](#71-hacer-un-respaldo) y luego [empieza de cero](#72-empezar-una-asamblea-nueva).
3. **Registra los grupos** en «Registrar grupo», con su nombre y sus votos habilitados. Los códigos se generan solos.
4. **Crea las preguntas** en «Nueva pregunta», con una opción por línea. Quedan en Borrador y solo se ven en el panel. Si la asamblea permite abstenerse, escribe «Abstención» como una opción más.
5. **Agrega imágenes** a las opciones, si las necesitas. Solo se puede mientras la pregunta está en Borrador.
6. **Imprime los códigos** con «Imprimir códigos de puesto» y recorta las tarjetas.

### 3.2 Ensayo general

Hazlo en el sitio real, con 2 o 3 celulares, antes de repartir los códigos:

1. Crea un grupo de prueba con 2 votos habilitados y una pregunta de prueba.
2. Lanza la pregunta y abre la vista de proyección en el proyector que vas a usar.
3. Vota con un código y comprueba que sube el avance.
4. Usa el mismo código en otro celular: la pregunta ya no debe aparecer.
5. Cierra la pregunta y revisa los resultados en el celular, la proyección y el acta.
6. Elimina la pregunta de prueba y **después** el grupo de prueba. En ese orden, porque un grupo con votos no se puede eliminar.

### 3.3 El día de la asamblea

**Antes de empezar**

- [ ] Los grupos y sus votos habilitados están completos y correctos.
- [ ] Cada grupo recibió sus tarjetas.
- [ ] El panel está abierto en el computador de quien administra.
- [ ] La vista de proyección está abierta **en otra ventana**, en el proyector.
- [ ] Hay internet para todos, por wifi o datos móviles.

> **Nunca proyectes el panel:** muestra los códigos de todos los puestos. Proyecta solo la «vista de proyección».

**Con cada pregunta**

1. Lee la pregunta y sus opciones en voz alta.
2. Revisa en el panel que el texto, las imágenes y los grupos estén bien.
3. Pulsa **Lanzar**. Se abre de inmediato, **sin pedir confirmación**.
4. Espera. A los votantes les aparece sola en unos 8 segundos.
5. Mira el avance. El panel y la proyección indican quién falta.
6. Pulsa **Cerrar pregunta** y confirma.
7. Los resultados salen en la proyección en unos 3 segundos, y en la página de resultados en unos 10.

Puedes tener varias preguntas abiertas a la vez. Cada votante las responde de una en una, en el orden en que se **crearon**.

**Al terminar**

1. Cierra todas las preguntas abiertas.
2. Abre «Resultados para el acta», pulsa **Imprimir** y elige «Guardar como PDF».
3. [Haz un respaldo](#71-hacer-un-respaldo).

### 3.4 Situaciones frecuentes

| Situación | Qué hacer |
| --- | --- |
| Llegó un grupo tarde | Regístralo. Participa en las preguntas que lances **después**. |
| Un grupo necesita más votos | «Agregar votos». El grupo tendrá más votos en las preguntas que lances **después**. |
| Un grupo debe tener menos votos | «Invalidar un código» y elige cuál. |
| Un votante perdió su código | Búscalo en la lista de grupos del panel y díselo en privado. |
| Un código cayó en otras manos | Usa «Agregar votos» para crear uno nuevo y luego «Invalidar un código» con el anterior. El nuevo también sirve en una pregunta ya abierta si al grupo le quedan votos sin usar. Los votos ya emitidos no se anulan. |
| Se dañó un celular | Entra con el mismo código desde otro. |
| Lancé una pregunta con un error | Avisa que no voten, ciérrala, pulsa **Duplicar**, corrige el Borrador, lánzalo y elimina la equivocada. |
| Hubo empate o segunda vuelta | **Duplica** la pregunta cerrada, deja solo las opciones necesarias y lánzala. |
| Alguien votó por error | No se puede cambiar. Si la asamblea decide repetir, duplica la pregunta. |
| Un grupo no va a votar | No hace falta esperarlo: puedes cerrar con votos pendientes. |

---

## 4. Referencia del panel

Entra por `/admin` o con el botón **Administración** del inicio. Varias personas pueden administrar a la vez con la misma contraseña. El panel se actualiza solo cada 3 segundos y la sesión dura 30 días. Pulsa **Salir** si usas un computador prestado.

### Preguntas

| Acción | Qué hace | Ten en cuenta |
| --- | --- | --- |
| **Crear pregunta** | Guarda un Borrador | Enunciado de hasta 300 caracteres. Para lanzarla necesita al menos 2 opciones. |
| **Selección múltiple** | Permite elegir varias opciones | Se decide **al crear** la pregunta; no se puede cambiar al editar. Si te equivocas, créala de nuevo. |
| **Editar** | Cambia el enunciado; agrega, borra y reordena opciones | Solo en Borrador. Al borrar una opción se pierde su imagen. |
| **Subir / Cambiar / Quitar imagen** | Gestiona la imagen de cada opción | Solo en Borrador. PNG, JPG, WEBP o GIF. |
| **Lanzar** | Abre la votación | Inmediato, sin confirmación e irreversible. |
| **Cerrar pregunta** | Termina la votación y publica los totales | Pide confirmación. Irreversible. |
| **Duplicar** | Crea un Borrador igual, con sus imágenes, al final de la lista | No afecta la original ni copia sus votos. |
| **Eliminar** | Borra la pregunta | Si está cerrada, borra **también sus votos y resultados**. Irreversible. |

**Imágenes:** puedes subir fotos de cualquier peso. Si pasan de 2 MB, el navegador las reduce antes de enviarlas. Un GIF de más de 2 MB pierde la animación. Si alguna opción tiene imagen, los votantes ven las opciones en un carrusel, de una en una.

**Cómo leer una selección múltiple:** cada puesto cuenta como **un** voto emitido, pero suma uno en cada opción que eligió. Por eso la suma de las opciones puede superar los votos emitidos.

### Grupos

| Acción | Qué hace | Ten en cuenta |
| --- | --- | --- |
| **Registrar grupo** | Crea el grupo y sus códigos | No puede haber dos grupos con el mismo nombre. |
| **Agregar votos** | Suma votos y genera códigos | Hasta 50 por vez. No aumenta los votos del grupo en las preguntas ya lanzadas. |
| **Invalidar un código** | Quita un voto habilitado | El código deja de servir de inmediato, también en preguntas abiertas. Sus votos emitidos se conservan. No se puede invalidar el último código del grupo. |
| **Renombrar** | Corrige el nombre | Los códigos no cambian. Si ya imprimiste las tarjetas, dirán el nombre anterior. |
| **Eliminar grupo** | Borra el grupo y sus códigos | Solo si no tiene votos en ninguna pregunta. |

El número de un puesto nunca se reutiliza. Si invalidas el 2 y agregas otro, el nuevo será el siguiente al mayor.

### Quién ve qué

| Información | Panel | Proyección | Votante y `/resultados` |
| --- | :---: | :---: | :---: |
| Códigos de puesto | ✅ | ❌ | Solo el suyo |
| Cuántos votos se han emitido | ✅ | ✅ | Solo al cerrar |
| Grupo y puesto que faltan por votar | ✅ | ✅ | ❌ |
| Totales de una pregunta abierta | ❌ | ❌ | ❌ |
| Totales de una pregunta cerrada | ✅ | ✅ | ✅ |
| Qué eligió cada puesto | ❌ | ❌ | ❌ |

### Páginas

| Dirección | Contenido | Acceso |
| --- | --- | --- |
| `/` | Inicio y votación | Público (para votar se necesita código) |
| `/resultados` | Resultados de preguntas cerradas | **Público, sin código** |
| `/votar` | Redirige al inicio | Público |
| `/admin/ingresar` | Ingreso de administración | Público |
| `/admin` | Panel | Contraseña |
| `/admin/proyeccion` | Vista de proyección | Contraseña |
| `/admin/codigos` | Tarjetas para imprimir | Contraseña |
| `/admin/resultados` | Acta para imprimir o guardar en PDF | Contraseña |

La página `/resultados` se titula «Resultados en Tiempo Real», pero solo muestra preguntas **cerradas**.

---

## 5. Guía para votantes

Puedes copiar este texto y enviárselo a los participantes:

> 1. Entra a **sistemaorion.antioquiascout.org** desde tu celular.
> 2. Escribe el código de 4 números de tu tarjeta y toca la flecha.
> 3. Comprueba que aparece el nombre de tu grupo.
> 4. Espera: las preguntas aparecen solas, no hace falta recargar.
> 5. Elige tu opción, toca **Votar** y luego **Confirmar voto**. Después no se puede cambiar.
> 6. Espera el mensaje «✓ Tu voto quedó registrado».
>
> No compartas tu código: quien lo tenga puede votar por ti. Si tu celular falla, entra con el mismo código desde otro.

El celular recuerda el código. Para usar otro, toca **Cambiar código**.

---

## 6. Solución de problemas

### Votantes

| Mensaje o problema | Causa | Solución |
| --- | --- | --- |
| «Ese código de puesto no es válido…» | Está mal escrito, fue invalidado o es de otra asamblea | Compáralo con la lista del panel. |
| «Demasiados códigos equivocados desde esta red…» | Hubo 30 códigos equivocados en 10 minutos desde la misma conexión | Usar datos móviles o esperar hasta 10 minutos. Quien ya había entrado sigue votando. |
| «No tienes preguntas pendientes» con una pregunta abierta | El puesto ya votó o el grupo se registró después de lanzarla | Revisa en el panel si el puesto aparece entre los que pueden votar. |
| «Tu puesto ya votó en esta pregunta…» | Ese código ya se usó | El voto contó. Si el votante dice que no lo emitió, alguien más tiene su código. |
| «Tu grupo ya usó todos sus votos habilitados…» | Se agregaron puestos con la pregunta abierta y otros ya usaron el cupo | El código nuevo sirve desde la próxima pregunta. |
| «Esta pregunta ya se cerró…» | Se cerró antes de enviar el voto | Ese voto no se registró. |
| «Sin conexión con el servidor. Reintentando…» | Suele fallar el internet del celular | Cambiar entre wifi y datos. Se recupera solo. Si les pasa a todos, mira [el sitio no carga](#la-página-muestra-un-error-o-no-carga-nada). |
| «No hubo conexión al enviar…» | Se cortó la red al votar | Si la pregunta sigue ahí, votar otra vez. Nunca se cuenta doble. |
| No puede escribir un código con letras | El celular abre el teclado numérico y los códigos antiguos tenían letras | Genera un código nuevo con «Agregar votos» e invalida el anterior. |

### Administración

| Mensaje o problema | Solución |
| --- | --- |
| «Contraseña incorrecta» | Revisa mayúsculas y espacios. Si se perdió, [cámbiala](#73-cambiar-la-contraseña-o-cerrar-todas-las-sesiones). |
| «Demasiados intentos fallidos…» | Hubo 5 fallos en 10 minutos. Espera o entra desde otra red. |
| «Una pregunta necesita al menos dos opciones…» | Edítala y agrega opciones. |
| No deja eliminar un grupo | Ya tiene votos. Si eran de prueba, elimina primero las preguntas en las que votó. |
| La proyección dice «No quedan puestos vigentes por votar» | Se invalidó un puesto que no había votado. Ya puedes cerrar la pregunta. |
| Lancé una pregunta y nadie la ve | Si no había grupos registrados al lanzarla, nadie puede votar. Ciérrala, registra los grupos, duplícala y lanza la copia. |
| «La sesión de administrador venció…» | Vuelve a ingresar en el panel y recarga la proyección. |
| No se pudo leer o reducir una imagen | Conviértela a JPG o PNG. Puede pasar con fotos HEIC de iPhone. |

### La página muestra un error o no carga nada

1. Prueba desde otra red para descartar un problema de internet.
2. Entra a **Supabase** y abre el proyecto. Los proyectos del plan gratuito **se pausan tras unos días sin uso**. Si está pausado, restáuralo desde ahí y espera unos minutos.
3. Entra a **Vercel** → proyecto → **Deployments**. Si la última publicación coincide con el inicio del fallo, [vuelve a la anterior](#volver-a-una-versión-anterior).
4. Mira **Vercel → Logs**. Los mensajes propios de la aplicación están en español:

| Error en los Logs | Solución |
| --- | --- |
| `Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY…` | Agrega las variables en Vercel y vuelve a publicar. |
| `SUPABASE_SERVICE_ROLE_KEY tiene una clave pública…` | Pusiste la clave `anon` o `publishable`. Usa la secreta. |
| `SESSION_SECRET debe existir…` | Falta o tiene menos de 32 caracteres. |
| `Falta ADMINISTRADOR_PASSWORD…` | Agrega la variable y vuelve a publicar. |
| `No se pudieron leer…` o `No se pudo…` | Falla la base: revisa si está pausada o si [falta una migración](#85-base-de-datos-y-migraciones). |

**Plan B:** si nada funciona durante la asamblea, voten a mano alzada o en papel. Los votos que ya se registraron siguen guardados en la base de datos.

---

## 7. Mantenimiento

### 7.1 Hacer un respaldo

La aplicación no tiene un botón de respaldo ni copias automáticas propias. Hazlo después de cada asamblea y antes de borrar datos:

1. Guarda el **PDF del acta**. Es lo mínimo.
2. En Supabase → **Table Editor**, exporta a CSV estas seis tablas: `grupos`, `puestos`, `preguntas`, `opciones`, `votos_habilitados_al_lanzar` y `votos`.
3. En Supabase → **Storage** → `imagenes-opciones`, descarga las imágenes si las necesitas.

Alternativa con la terminal (requiere Docker y la [CLI de Supabase](https://supabase.com/docs/guides/cli) enlazada al proyecto):

```bash
supabase db dump --linked --data-only --schema public -f respaldo.sql
```

Guarda el respaldo en un lugar privado y **nunca en GitHub**: la tabla `votos` relaciona cada puesto con lo que eligió.

### 7.2 Empezar una asamblea nueva

El sistema maneja **una asamblea a la vez**, así que hay que borrar los datos de la anterior.

> ⚠️ **Borra todo y no se puede deshacer.** Haz antes el respaldo y comprueba que abre.

1. En Supabase → **SQL Editor**, ejecuta:

   ```sql
   begin;
   delete from public.votos;
   delete from public.preguntas;  -- también borra opciones y votos habilitados al lanzar
   delete from public.grupos;     -- también borra puestos y sus códigos
   commit;
   ```

2. En Supabase → **Storage** → `imagenes-opciones`, borra las carpetas que haya dentro. **No borres el bucket.**
3. Abre el panel y comprueba que no hay grupos ni preguntas.
4. Registra los grupos e imprime las tarjetas nuevas. Los códigos anteriores ya no sirven.

**Si los grupos son los mismos** y quieres conservar sus códigos, omite la línea de `grupos`. Ten presente que quien guardó su tarjeta podrá seguir votando.

### 7.3 Cambiar la contraseña o cerrar todas las sesiones

1. Entra a Vercel → proyecto → **Settings → Environment Variables**.
2. Edita `ADMINISTRADOR_PASSWORD` con una contraseña larga.
3. Para sacar también a quienes ya entraron, cambia `SESSION_SECRET` por un valor nuevo. **Cambiar solo la contraseña no cierra las sesiones abiertas**, que duran hasta 30 días. Genera el valor con:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

4. Ve a **Deployments** → última publicación → **Redeploy**. Los cambios no se aplican hasta volver a publicar.

Hazlo cada vez que cambie el equipo. Si se retira alguien que conocía las claves de Supabase o de Vercel, quítale el acceso, crea una clave secreta nueva en Supabase, ponla en `SUPABASE_SERVICE_ROLE_KEY`, vuelve a publicar y luego elimina la anterior.

### 7.4 Revisión antes de cada asamblea

- [ ] El proyecto de Supabase está activo.
- [ ] El sitio abre con su dirección habitual.
- [ ] Los planes de Vercel y Supabase siguen vigentes.
- [ ] El ensayo general salió bien.
- [ ] No hay cambios de código planeados para ese día.

### 7.5 Cambiar el dominio

1. Agrégalo en Vercel → **Settings → Domains** y configura el DNS como se indica allí.
2. Cambia `URL_SITIO` en `src/app/layout.tsx`. Se usa para la imagen que aparece al compartir el enlace.
3. Actualiza las direcciones de este README.

---

## 8. Guía técnica

### 8.1 Tecnologías

| Parte | Tecnología |
| --- | --- |
| Interfaz y servidor | Next.js 16 (App Router), React 19 y TypeScript |
| Base de datos | Supabase (Postgres) |
| Imágenes | Supabase Storage, bucket público `imagenes-opciones` |
| Publicación | Vercel |
| Pruebas | Vitest |

```text
Navegador ──▶ Next.js en Vercel ──▶ Motor (reglas) ──▶ Repositorio ──▶ Supabase
```

El navegador **nunca consulta directamente la base de datos**; solo descarga las imágenes públicas de Storage. Las pantallas se actualizan consultando cada cierto tiempo, sin WebSockets.

> Esta versión de Next.js tiene cambios importantes frente a las anteriores. Antes de modificar código, consulta la guía correspondiente en `node_modules/next/dist/docs/`.

### 8.2 Instalar en un computador

Necesitas Git, acceso al repositorio y Node.js 22.12 o superior de la rama 22 (o Node.js 24).

```bash
git clone https://github.com/dvillaal/sistema-orion.git
cd sistema-orion
npm install
cp .env.example .env.local   # complétalo con los valores de la tabla
npm run dev
```

Abre http://localhost:3000.

> ⚠️ **Si usas las credenciales del sitio real, trabajas sobre los datos reales**: lo que crees, votes o borres en tu computador afecta a la asamblea. Para hacer pruebas, crea otro proyecto en Supabase y [aplica las migraciones](#85-base-de-datos-y-migraciones).

#### Variables de entorno

Las cuatro son obligatorias, tanto en `.env.local` como en Vercel:

| Variable | Contenido | De dónde sale |
| --- | --- | --- |
| `SUPABASE_URL` | Dirección del proyecto | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave **secreta** (`sb_secret_…` o `service_role`) | Supabase → Project Settings → API Keys |
| `ADMINISTRADOR_PASSWORD` | Contraseña del panel | La eliges tú |
| `SESSION_SECRET` | Al menos 32 caracteres aleatorios | [Comando de la sección 7.3](#73-cambiar-la-contraseña-o-cerrar-todas-las-sesiones) |

No uses el prefijo `NEXT_PUBLIC_`: expondría las claves en el navegador. `.env.local` está excluido de Git.

#### Comandos

| Comando | Para qué |
| --- | --- |
| `npm run dev` | Desarrollo local |
| `npm test` | Pruebas (no necesitan base de datos) |
| `npm run typecheck` | Revisión de tipos |
| `npm run lint` | Revisión de estilo |
| `npm run build` | Compilar como en producción |
| `npm start` | Ejecutar lo compilado |

### 8.3 Estructura

```text
src/
├── app/                      Pantallas
│   ├── votar/                Inicio, votación y acciones del votante
│   ├── resultados/           Resultados públicos
│   ├── admin/                Panel y sus acciones
│   │   ├── ingresar/         Contraseña
│   │   ├── proyeccion/       Vista de proyección
│   │   ├── codigos/          Tarjetas imprimibles
│   │   └── resultados/       Acta
│   ├── componentes/          Piezas compartidas
│   └── globals.css           Todos los estilos
├── motor/                    Reglas de la votación y sus pruebas
│   ├── motor.ts              ← todas las reglas están aquí
│   ├── dominio.ts            Tipos
│   ├── codigo-de-puesto.ts   Formato de los códigos
│   ├── reglas-imagen.ts      Tipos y peso de las imágenes
│   ├── repositorio.ts        Contrato de almacenamiento
│   ├── repositorio-supabase.ts      Implementación real
│   └── repositorio-en-memoria.ts    Implementación para las pruebas
├── lib/                      Sesión, límite de intentos y conexión a Supabase
└── proxy.ts                  Protege las rutas /admin
supabase/migrations/          Estructura de la base, en orden
public/diseno/impulso/        Imágenes del diseño actual
```

**Principio principal:** las reglas viven en `src/motor/motor.ts`. Las pantallas solo lo llaman y muestran el resultado. Si cambias una regla, hazlo allí y agrega una prueba. Las reglas críticas ante votos simultáneos se repiten en las funciones SQL: revisa ambos lados.

Las pruebas usan el repositorio en memoria. **No prueban Supabase ni las pantallas**: después de cambiar algo ahí, haz un voto completo a mano.

### 8.4 Dónde cambiar cada cosa

| Quiero cambiar… | Archivo |
| --- | --- |
| Colores | Variables al inicio de `src/app/globals.css` |
| Textos del inicio, créditos y votación | `src/app/votar/pantalla-votacion.tsx` |
| Imagen de fondo del inicio en PC | `public/diseno/impulso/inicio-pc.webp`. El título y los logos están **dibujados** en ella. |
| Franjas del inicio en celular | `public/diseno/impulso/movil-*.webp` |
| Nombre de la página e imagen al compartir | `src/app/layout.tsx`, `src/app/opengraph-image.jpg` y `src/app/twitter-image.jpg` |
| Nombre e íconos al instalarla en el celular | `src/app/manifest.ts` y `public/icono-*.png` |
| Texto de las tarjetas | `src/app/admin/codigos/page.tsx` |
| Encabezado del acta | `src/app/admin/resultados/page.tsx` |
| Largo de los códigos | `LARGO_CODIGO` en `src/motor/codigo-de-puesto.ts`. Los de 6 caracteres tienen un formato especial (`XXX-XXX`): ajusta también `normalizarCodigoDePuesto`. |
| Frecuencia de actualización del votante (8 s) | `src/app/votar/pantalla-votacion.tsx` |
| Frecuencia del panel y la proyección (3 s) | `src/app/admin/actualizacion-automatica.tsx` |
| Frecuencia de los resultados públicos (10 s) | `src/app/componentes/refresco-periodico.tsx` |
| Límites de intentos | `src/lib/limite-intentos.ts` |
| Duración de la sesión | `DURACION_SESION_MS` en `src/lib/token-administrador.ts` |
| Peso máximo de las imágenes | `src/motor/reglas-imagen.ts`, `bodySizeLimit` en `next.config.ts` **y** el bucket de Supabase |

### 8.5 Base de datos y migraciones

| Tabla | Contenido |
| --- | --- |
| `grupos` | Nombre y votos habilitados actuales |
| `puestos` | Número, código y si fue invalidado |
| `preguntas` | Enunciado, estado, fechas y si es múltiple |
| `opciones` | Texto, orden y ruta de la imagen |
| `votos_habilitados_al_lanzar` | Votos de cada grupo fijados al lanzar cada pregunta |
| `votos` | Una fila por opción elegida |

Todas tienen RLS activado y sin políticas: solo entra el servidor con la clave secreta. Es intencional; no agregues políticas públicas.

Vercel **no aplica las migraciones**. Para un proyecto nuevo de Supabase:

```bash
supabase login
supabase link --project-ref <REF>   # el texto antes de .supabase.co en SUPABASE_URL
supabase migration list             # compara lo local con lo aplicado
supabase db push                    # aplica lo pendiente
```

También puedes ejecutar los archivos de `supabase/migrations/` en el SQL Editor, **en orden, del 0001 al 0011**. Incluyen la creación del bucket de imágenes.

Si al enlazar la base real `migration list` muestra como pendientes migraciones que ya existen en ella, **no ejecutes `db push`**: se aplicaron a mano y primero hay que marcarlas con `supabase migration repair --status applied <número>`.

Para cambiar la estructura, crea un archivo nuevo (`0012_…sql`); no edites los existentes. Aplícalo **antes** de publicar el código que lo usa.

### 8.6 Publicar cambios

Cada `push` a `main` **publica automáticamente en el sitio real**. Antes de subir:

```bash
npm test
npm run typecheck
npm run lint
npm run build
git status      # comprueba qué archivos vas a incluir
```

Después:

```bash
git add <archivos>
git commit -m "fix: descripción del cambio"
git push origin main
```

Sigue el progreso en Vercel → **Deployments** y, al terminar, prueba un voto completo. No publiques cambios durante una asamblea.

Evita `git add .`, que puede incluir archivos sin querer. Todo lo que esté en `public/` se puede descargar desde internet.

#### Volver a una versión anterior

En Vercel → **Deployments**, abre la última publicación que funcionaba y elige **Instant Rollback** o **Promote to Production**. Esto no deshace cambios en la base de datos. Después corrige el código en `main` antes de volver a publicar.

#### Si Vercel no publica tu cambio

Revisa en **Deployments** si la publicación falló y lee su registro. Si ni siquiera aparece, comprueba que tu usuario de GitHub tenga acceso al proyecto de Vercel: con repositorios privados, algunos planes bloquean las publicaciones de personas que no pertenecen al equipo.

### 8.7 Seguridad y límites conocidos

#### Voto secreto: qué está protegido y qué no

Ninguna pantalla revela qué eligió un puesto. Sin embargo, la tabla `votos` guarda esa relación para impedir el voto doble. **Quien tenga acceso a Supabase o a un respaldo podría consultarla.** Limita ese acceso a personas de confianza.

#### Otros límites

- **Códigos cortos.** Solo hay 10.000 combinaciones. El límite de 30 errores frena a quien prueba a mano, pero no a un atacante con conocimientos técnicos. Es adecuado para una asamblea presencial, no para elecciones de alto riesgo.
- **Límites de intentos en memoria.** Cada instancia de Vercel lleva su propia cuenta, que se pierde al reiniciarse.
- **El código es la credencial.** El sistema no sabe quién lo usa; cada grupo custodia los suyos.
- **Una contraseña para todos.** No queda registro de qué administrador hizo cada acción.
- **Tamaño.** Está pensado para unas decenas de grupos. Supabase devuelve por defecto un máximo de 1.000 filas por consulta: si **una pregunta supera 1.000 filas en `votos`**, los totales saldrían **incompletos y sin aviso**. En selección múltiple, cada opción elegida es una fila. Para asambleas mayores hay que cambiar esas consultas en `src/motor/repositorio-supabase.ts`.
- **Resultados públicos.** Cualquiera con el enlace puede ver `/resultados`.

### 8.8 Decisiones de diseño

| Decisión | Motivo |
| --- | --- |
| Un código por voto, sin cuentas de usuario | Evita registros y contraseñas olvidadas, y permite cambiar de celular sin ayuda. |
| Fijar los votos al lanzar | Los cambios en los grupos no alteran una votación en curso. |
| Consultar cada pocos segundos | Es más simple que el tiempo real y suficiente para este tamaño. |
| No reabrir preguntas | Nadie puede votar después de conocer los resultados. |
| No declarar ganador | Cada asamblea tiene sus propias reglas de mayoría. |

---

## Créditos

Desarrollado por la Comisión Regional de Proyectos de Antioquia Scout.

- David Henao Londoño, Comisionado
- David Villa Alzate, Desarrollo Tecnológico
