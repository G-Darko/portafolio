# G-Darko · Portafolio

Portafolio personal de **Gael Uribe (G-Darko)** — desarrollador de software y web.

Sitio interactivo con metáfora HUD (“Hologram Workshop”), misiones/proyectos reales, skills 3D, contacto y un **CV** descargable en PDF. Bilingüe **ES / EN**.

**Live:** [g-darko.dev](https://g-darko.dev/)

---

## Qué incluye

| Ruta / módulo | Descripción |
| --- | --- |
| `/` | Sistema solar Exordia: mundo 3D navegable con bienvenida |
| `/{cuerpo}` | Cada destino por ruta: `/nyxheim`, `/duplica`, `/sinistra`, `/erebo`, `/cv`, `/contacto`, `/certificaciones` |
| `/sinistra/<tecnología>` | Constelación de tecnologías, una estrella por ruta |
| `/cv/documento` | CV en una página A4, listo para imprimir/PDF |
| Temas | Paletas HUD, modo oscuro, locale ES/EN |

### Experiencia destacada (contenido)

- **Black Sheep Labs** — ownership end-to-end: LMS multi-tenant (Skool), apps Expo (Duplica y su white-label Zermat), integraciones WhatsApp/ERP (Black Sync, KRKN), WMS/etiquetas (Firebird, ZPL/TSPL).
- Freelance y formación aplicada (Astro, Aerial Depot, estancias UPVM) como soporte secundario.

---

## Stack

- **Next.js 16** (App Router) · **React 19** · **TypeScript**
- **Tailwind CSS 4** · **Motion** · **Zustand**
- **Three.js** / React Three Fiber (orbe de skills)
- **@react-pdf/renderer** (export PDF del CV)
- Deploy estático a **GitHub Pages** (`output: "export"`) servido en la raíz de `g-darko.dev`

La carpeta `_LEGACY/` conserva el sitio HTML anterior; **no forma parte del build**.

---

## Desarrollo local

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

```bash
npm run build          # snapshot del perfil + export estático → dist/
npm run profile:fetch  # solo refresca lib/data/profile.generated.json
npm run lint
```

Skills (con su icono de lucide, logo y sprite), contacto, redes y proyectos/misiones vienen de [api.g-darko.dev](https://api.g-darko.dev/api/profile) (repo `readme-stats`, fuente única de verdad: `src/data/profile.ts` y `src/data/missions.ts`). El build guarda un snapshot versionado en `lib/data/profile.generated.json`; si la API falla o no trae misiones, se conserva el anterior y el build sigue. `lib/data/api.ts` tipa y valida ese JSON. Para generar el snapshot desde un readme-stats local: `PROFILE_API_URL=http://127.0.0.1:3000/api/profile npm run profile:fetch`. El cliente refresca las skills al abrir Skills; para desactivarlo: `NEXT_PUBLIC_SKILLS_REFRESH=false`.

---

## Deploy

CI en `.github/workflows/deploy.yml`: build Next y publicación a GitHub Pages.

El sitio se sirve desde la raíz del dominio `https://g-darko.dev`, sin `basePath`.

---

## Contacto

- Email: [contacto@g-darko.dev](mailto:contacto@g-darko.dev)
- GitHub: [G-Darko](https://github.com/G-Darko)
- CV en el sitio: [/cv](https://g-darko.dev/cv/)

---

## Licencia / uso

Proyecto personal. El código del portafolio es de Gael Uribe; assets de proyectos de clientes siguen siendo de sus respectivos dueños.
