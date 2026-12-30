"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { useNyxheimStore, usePrefersReducedMotion } from "@/lib/nyxheim/useNyxheimStore";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useNarrowViewport, useNyxheimSettings } from "@/lib/nyxheim/useNyxheimSettings";

/**
 * Guía astronauta de Exordia: el chibi de Gael da la bienvenida y explica
 * el portafolio en un tour guiado. La cámara vuela a cada cuerpo con el
 * store de Nyxheim; la guía cambia de pose y habla en una burbuja con
 * efecto máquina de escribir. Prototipo para revisión de Gael.
 */
interface Paso {
  /** Cuerpo a enfocar; null = vista de universo o de sistema. */
  foco: string | null;
  /** Sistema a entrar sin enfocar planeta; null = universo. */
  sistema?: string | null;
  pose: string;
  titulo: string;
  texto: string;
}

const TOUR: Paso[] = [
  {
    foco: null,
    sistema: null,
    pose: "saludando",
    titulo: "Bienvenido a Exordia",
    texto:
      "Soy Gael. Esto es Exordia, mi universo: tres galaxias, Black Sheep Labs, Ni Tan Tan Studios y Génesis. Desde fuera cada sistema se ve como una galaxia, para ver sus planetas hay que entrar. Te doy el tour.",
  },
  {
    foco: "base",
    pose: "senalando",
    titulo: "Nyxheim, la estación",
    texto:
      "Al centro del universo está Nyxheim, mi estación y mi perfil: Full-Stack y Mobile en Black Sheep Labs. A su alrededor giran, como satélites artificiales, mi CV, el contacto y las certificaciones: todo lo que no es un proyecto es hardware humano, no planetas.",
  },
  {
    foco: null,
    sistema: "black-sheep",
    pose: "planeta",
    titulo: "Entramos a Black Sheep Labs",
    texto:
      "Al entrar a un sistema la lógica es la de un sistema solar: al centro va su estrella y cada proyecto es un planeta en órbita. Este es mi trabajo actual, con Duplica como planeta principal.",
  },
  {
    foco: "project-duplica",
    pose: "planeta",
    titulo: "Duplica",
    texto:
      "El planeta con anillos es mi proyecto principal: una plataforma MLM en producción con más de 1,200 usuarios y suscripciones activas. Zermat es su luna, la marca blanca.",
  },
  {
    foco: null,
    sistema: "ni-tan-tan",
    pose: "estrella",
    titulo: "Ni Tan Tan Studios",
    texto:
      "Mi estudio de videojuegos con Luis y Jones tiene su propia galaxia. Hice su landing y los sprites de los tres, que ya viven en la landing y en una fase posterior correrán también en este sistema. Aquí orbitan Number Rush y Última Emisión.",
  },
  {
    foco: null,
    sistema: "academia",
    pose: "binoculares",
    titulo: "Génesis",
    texto:
      "Génesis guarda mi trayectoria de estudio: todo lo relevante que hice mientras estudiaba y trabajaba a la vez. Aerial Depot, YIZA en CECyTEM, LEAMSI, Tienko y Postgrados orbitan esta estrella.",
  },
  {
    foco: null,
    sistema: null,
    pose: "senalando",
    titulo: "Regreso al universo",
    texto:
      "Y así se regresa: sales del sistema y vuelves a ver las tres galaxias desde fuera, con Nyxheim al centro. Toca cualquier galaxia para entrar a su sistema cuando quieras.",
  },
  {
    foco: "sinistra",
    pose: "tablet",
    titulo: "Sinistra, la constelación",
    texto:
      "El objeto principal aquí no es un planeta: es la constelación de estrellas sobre el universo. Cada estrella es una tecnología mía, Next.js, React Native, Node.js y todo lo que uso para construir productos. Toca una estrella en el panel para verla.",
  },
  {
    foco: "certificaciones",
    pose: "bandera",
    titulo: "Certificaciones",
    texto: "Credenciales de Cisco, verificables en Credly. CONOCER EC0160 figura en el registro, sin portal en línea.",
  },
  {
    foco: "erebo",
    pose: "impactado",
    titulo: "Erebo, el agujero negro",
    texto:
      "El objeto principal es el agujero negro del borde del universo, con su disco de acreción naranja. Erebo es el viaje en el tiempo: este portafolio ha tenido varias eras, LEGACY, HUD y Exordia. Desde aquí o con el botón Era viajas entre ellas. La información es la misma, cambia el estilo.",
  },
  {
    foco: "contacto",
    pose: "pulgar",
    titulo: "Contacto",
    texto:
      "Y aquí termina el tour: la historia de cómo nació este universo vive en el chip Historia del dock, en el nivel universo, por si quieres leerla. Si tienes un proyecto en mente, escríbeme. Contactar es ganar.",
  },
];


/** Explicación del guía para cada cuerpo de Exordia. */
const EXPLICACIONES: Record<string, { pose: string; titulo: string; texto: string }> = {
  base: { pose: "saludando", titulo: "Nyxheim", texto: "Mi estación y mi perfil: Full-Stack y Mobile en Black Sheep Labs, desde Tultitlán para el mundo." },
  "project-black-sync": { pose: "herramienta", titulo: "Black Sync", texto: "El puente entre WhatsApp y el ERP Microsip. Mensajes que se convierten en pedidos sin captura manual." },
  "project-duplica": { pose: "planeta", titulo: "Duplica", texto: "Mi proyecto principal: plataforma MLM en producción, monorepo con API Next y app Expo, aula, comunidad, DupliBot y pagos." },
  "project-zermat": { pose: "estrella", titulo: "Zermat", texto: "La luna de Duplica: su marca blanca para Zermat Internacional, con su propio branding y apps en tiendas." },
  certificaciones: { pose: "bandera", titulo: "Certificaciones", texto: "Cisco se verifica en Credly. CONOCER EC0160 está en el registro; el portal oficial no está disponible." },
  "project-skool": { pose: "tablet", titulo: "Skool", texto: "Plataforma de cursos multi-tenant: roles, programas, certificados, SCORM y reportes." },
  "project-krkn": { pose: "herramienta", titulo: "KRKN WMS", texto: "Gestión de almacén sobre Microsip: layout, rutas de picking e impresión de etiquetas." },
  cv: { pose: "pensando", titulo: "CV", texto: "Mi currículum en una página, listo para descargar en PDF." },
  "project-aerial-depot": { pose: "binoculares", titulo: "Aerial Depot", texto: "Web con Laravel y Vue, con visualización 3D del almacén en Three.js para ubicar productos." },
  "project-yiza": { pose: "cafe", titulo: "YIZA", texto: "E-commerce de mis tiempos en CECyTEM, con su base de datos y panel de control. Aquí empezó todo." },
  contacto: { pose: "pulgar", titulo: "Contacto", texto: "Si tienes un proyecto en mente, escríbeme. Contactar es ganar." },
  "project-rnme": { pose: "saludo-militar", titulo: "Red México Emprende", texto: "Comunidad, eventos con boletos, membresías, cursos y certificados." },
  "project-cpmx": { pose: "tablet", titulo: "CPMX", texto: "API de códigos postales de México con catálogo SEPOMEX y GeoJSON, lista para otros productos." },
  "project-ntt-landing": { pose: "estrella", titulo: "Landing Ni Tan Tan", texto: "La landing de mi estudio en Next.js, con los sprites de Gael, Luis y Jones corriendo. Los sprites los hice yo." },
  "project-number-rush": { pose: "herramienta", titulo: "Number Rush", texto: "Juego móvil de Ni Tan Tan en Godot, en desarrollo." },
  "project-ultima-emision": { pose: "pensando", titulo: "Última Emisión", texto: "Juego de PC de Ni Tan Tan en Godot, en preproducción." },
  "project-leamsi": { pose: "senalando", titulo: "LEAMSI", texto: "Sitio corporativo freelance en Astro y Tailwind, ligero y rápido." },
  "project-tienko": { pose: "herramienta", titulo: "Tienko", texto: "Gestor de ventas en Java y MySQL: productos, ventas y reportes." },
  "project-postgrados": { pose: "pensando", titulo: "Postgrados UPVM", texto: "Sitio informativo para aspirantes y estudiantes de postgrado de mi universidad." },
  sinistra: { pose: "tablet", titulo: "Sinistra, la constelación", texto: "No es un planeta: es la constelación de estrellas sobre el universo y cada estrella es una tecnología mía. Toca una estrella en el panel para ver cada una." },
  erebo: { pose: "impactado", titulo: "Erebo, el agujero negro", texto: "El agujero negro del borde del universo, con su disco de acreción naranja, es el viaje en el tiempo. Este portafolio ha tenido varias eras: LEGACY, HUD y Exordia. Viaja entre ellas desde aquí o con el botón Era. Misma información, otro estilo." },
  historia: { pose: "estrella", titulo: "Historia del universo", texto: "Este panel cuenta cómo nació Exordia: de dónde salieron las tres galaxias, Nyxheim, Sinistra y Erebo. Léelo con calma y regresa al universo cuando quieras seguir explorando." },
};


const TOUR_EN: { titulo: string; texto: string }[] = [
  { titulo: "Welcome to Exordia", texto: "I am Gael. This is Exordia, my universe: three galaxies, Black Sheep Labs, Ni Tan Tan Studios and Genesis. From outside, every system looks like a galaxy; to see its planets you have to enter. Let me show you around." },
  { titulo: "Nyxheim, the station", texto: "At the center of the universe sits Nyxheim, my station and profile: Full-Stack and Mobile at Black Sheep Labs. My CV, contact and certifications orbit around it as artificial satellites: everything that is not a project is human-made hardware, not planets." },
  { titulo: "Entering Black Sheep Labs", texto: "Inside a system the logic is a solar system: its star sits at the center and every project is a planet in orbit. This is my current work, with Duplica as the main planet." },
  { titulo: "Duplica", texto: "The ringed planet is my main project: an MLM platform in production with over 1,200 users and active subscriptions. Zermat is its moon, the white label." },
  { titulo: "Ni Tan Tan Studios", texto: "My game studio with Luis and Jones has its own galaxy. I built its landing page and the sprites of the three of us, which already live on the landing and will run in this system in a later phase. Number Rush and Última Emisión orbit here." },
  { titulo: "Genesis", texto: "Genesis holds my study trajectory: everything relevant I built while studying and working at the same time. Aerial Depot, YIZA at CECyTEM, LEAMSI, Tienko and Postgraduates orbit this star." },
  { titulo: "Back to the universe", texto: "And this is the way back: you leave the system and see the three galaxies from outside again, with Nyxheim at the center. Tap any galaxy to enter its system whenever you want." },
  { titulo: "Sinistra, the constellation", texto: "The main object here is not a planet: it is the constellation of stars above the universe. Every star is one of my technologies, Next.js, React Native, Node.js and everything I build products with. Tap a star in the panel to see it." },
  { titulo: "Certifications", texto: "Cisco credentials, verifiable on Credly. CONOCER EC0160 is on record, with no portal online." },
  { titulo: "Erebo, the black hole", texto: "The main object is the black hole at the edge of the universe, with its orange accretion disc. Erebo is time travel: this portfolio has had several eras, LEGACY, HUD and Exordia. Travel between them from here or with the Era button. Same information, different style." },
  { titulo: "Contact", texto: "And here the tour ends: the story of how this universe was born lives in the History chip in the dock, at universe level, if you want to read it. If you have a project in mind, write to me. Contact is the win." },
];
const EXPLICACIONES_EN: Record<string, { titulo: string; texto: string }> = {
  base: { titulo: "Nyxheim", texto: "My station and profile: Full-Stack and Mobile at Black Sheep Labs, from Tultitlán to the world." },
  "project-black-sync": { titulo: "Black Sync", texto: "The bridge between WhatsApp and the Microsip ERP. Messages become orders with no manual capture." },
  "project-duplica": { titulo: "Duplica", texto: "My main project: an MLM platform in production, monorepo with a Next API and Expo app, classroom, community, DupliBot and payments." },
  "project-zermat": { titulo: "Zermat", texto: "Duplica's moon: its white label for Zermat Internacional, with its own branding and store apps." },
  certificaciones: { titulo: "Certifications", texto: "Cisco verifies on Credly. CONOCER EC0160 is on record; the official portal is unavailable." },
  "project-skool": { titulo: "Skool", texto: "Multi-tenant course platform: roles, programs, certificates, SCORM and reports." },
  "project-krkn": { titulo: "KRKN WMS", texto: "Warehouse management on Microsip: layout, picking routes and label printing." },
  cv: { titulo: "CV", texto: "My one-page résumé, ready to download as PDF." },
  "project-aerial-depot": { titulo: "Aerial Depot", texto: "Laravel and Vue web app with a Three.js 3D warehouse view to locate products." },
  "project-yiza": { titulo: "YIZA", texto: "E-commerce from my CECyTEM days, with its own database and control panel. It all started here." },
  contacto: { titulo: "Contact", texto: "If you have a project in mind, write to me. Contact is the win." },
  "project-rnme": { titulo: "Red México Emprende", texto: "Community, ticketed events, memberships, courses and certificates." },
  "project-cpmx": { titulo: "CPMX", texto: "Mexican postal code API with the SEPOMEX catalog and GeoJSON, ready for other products." },
  "project-ntt-landing": { titulo: "Ni Tan Tan Landing", texto: "My studio's landing page in Next.js, with Gael, Luis and Jones sprites running. I made the sprites." },
  "project-number-rush": { titulo: "Number Rush", texto: "Ni Tan Tan mobile game in Godot, in development." },
  "project-ultima-emision": { titulo: "Última Emisión", texto: "Ni Tan Tan PC game in Godot, in preproduction." },
  "project-leamsi": { titulo: "LEAMSI", texto: "Freelance corporate site in Astro and Tailwind, light and fast." },
  "project-tienko": { titulo: "Tienko", texto: "Sales manager in Java and MySQL: products, sales and reports." },
  "project-postgrados": { titulo: "UPVM Postgraduates", texto: "Informational site for my university's postgraduate applicants and students." },
  sinistra: { titulo: "Sinistra, the constellation", texto: "It is not a planet: it is the constellation of stars above the universe, and every star is one of my technologies. Tap a star in the panel to see each one." },
  erebo: { titulo: "Erebo, the black hole", texto: "The black hole at the edge of the universe, with its orange accretion disc, is time travel. This portfolio has had several eras: LEGACY, HUD and Exordia. Travel between them from here or with the Era button. Same information, different style." },
  historia: { titulo: "History of the universe", texto: "This panel tells how Exordia was born: where the three galaxies, Nyxheim, Sinistra and Erebo came from. Read it at your own pace and return to the universe whenever you want to keep exploring." },
};
const UI = {
  es: { bienvenida: "Bienvenido a Exordia", intro: "Soy Gael. Exordia es mi universo: tres galaxias y, al entrar, planetas en órbita. ¿Te doy el tour?", empezar: "Empezar tour", solo: "Explorar solo", opciones: "Opciones", opcionesGuia: "Opciones de la guía", tour: "Tour de bienvenida", explicacion: "Explicación por planeta", atras: "Atrás", siguiente: "Siguiente", terminar: "Terminar", salir: "Salir", elige: "Elige una galaxia o un planeta y te lo explico. Repite el tour cuando quieras.", repetir: "Repetir tour", idle: "Sigo aquí cuando quieras seguir el tour.", cerrar: "Cerrar diálogo", listo: "Listo", cerrarOpciones: "Cerrar opciones", mostrar: "Mostrar guía" },
  en: { bienvenida: "Welcome to Exordia", intro: "I am Gael. Exordia is my universe: three galaxies, and planets in orbit once you enter. Want the tour?", empezar: "Start tour", solo: "Explore on my own", opciones: "Options", opcionesGuia: "Guide options", tour: "Welcome tour", explicacion: "Explanation per planet", atras: "Back", siguiente: "Next", terminar: "Finish", salir: "Exit", elige: "Pick a galaxy or a planet and I will explain it. Repeat the tour anytime.", repetir: "Repeat tour", idle: "I am here whenever you want to continue the tour.", cerrar: "Close dialog", listo: "Done", cerrarOpciones: "Close options", mostrar: "Show guide" },
} as const;

/** Dark text on the cyan fill. White on this fill fails WCAG AA. */
const TOUR_PRIMARY =
  "rounded-full bg-hud-cyan px-4 py-2 font-mono text-xs font-bold text-[#0b1020] transition hover:brightness-110";
const TOUR_GHOST =
  "rounded-full border-2 border-white/60 px-4 py-2 font-mono text-xs font-bold text-white transition hover:bg-white/10";
/** Square tap target. Coarse-pointer min-height must not stretch it. */
const CLOSE_BTN =
  "hud-close-btn absolute top-2 right-2 z-10 flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-white/70 bg-[#151a26] text-lg leading-none font-bold text-white transition hover:bg-white/10";

const POSES_SUELTAS: Record<string, { pose: string; mensaje: string; mensajeEn: string }> = {
  base: { pose: "saludando", mensaje: "Nyxheim, la estación al centro del universo.", mensajeEn: "Nyxheim, the station at the center of the universe." },
  "project-duplica": { pose: "planeta", mensaje: "Duplica, el planeta con anillos.", mensajeEn: "Duplica, the ringed planet." },
  "project-zermat": { pose: "estrella", mensaje: "Zermat, la luna de Duplica.", mensajeEn: "Zermat, Duplica's moon." },
  sinistra: { pose: "tablet", mensaje: "Sinistra, la constelación de mis tecnologías.", mensajeEn: "Sinistra, the constellation of my technologies." },
  erebo: { pose: "impactado", mensaje: "Erebo, el agujero negro. Mejor no acercarse mucho.", mensajeEn: "Erebo, the black hole. Better not get too close." },
  contacto: { pose: "pulgar", mensaje: "¿Hablamos de tu proyecto?", mensajeEn: "Shall we talk about your project?" },
  certificaciones: { pose: "bandera", mensaje: "Certificaciones de Cisco.", mensajeEn: "Cisco certifications." },
  historia: { pose: "estrella", mensaje: "Historia del universo.", mensajeEn: "History of the universe." },
};

/**
 * Destino real del mundo en una sola clave, para comparar el paso del
 * tour contra el store. El foco manda: Duplica enfocado dentro de su
 * sistema es el paso Duplica, no el paso del sistema. Historia es un
 * destino propio sin paso de tour.
 */
function claveDestino(focusedId: string | null, systemId: string | null, historyOpen: boolean): string {
  if (historyOpen) return "historia";
  if (focusedId) return `foco:${focusedId}`;
  if (systemId) return `sistema:${systemId}`;
  return "universo";
}

function clavePaso(paso: Paso): string {
  if (paso.foco) return `foco:${paso.foco}`;
  if (paso.sistema) return `sistema:${paso.sistema}`;
  return "universo";
}

const BIENVENIDA_KEY = "gdarko-guia-bienvenida-vista";

/**
 * Estado dormido persistido en el store de ajustes. Se lee directo de
 * localStorage en el inicializador, antes del primer render del
 * mundo, para que al recargar con el guía cerrado no haya ni un
 * frame de burbuja despierta mientras Zustand rehidrata. Sin
 * preferencia guardada devuelve false: la primera visita ve la
 * bienvenida como siempre.
 */
function guiaDormidoInicial(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem("gdarko-nyxheim-settings");
    if (!raw) return false;
    return JSON.parse(raw)?.state?.guiaDormido === true;
  } catch {
    return false;
  }
}

/**
 * La bienvenida es solo de la primera vez y solo en la raíz del
 * universo. Un deep link directo a un sistema, a Historia o a un
 * cuerpo como Nyxheim no la muestra ni la consume: en esa sesión no
 * aparece al regresar al universo, y en una visita futura a la raíz
 * todavía puede presentarse una vez. El mundo se monta sin SSR
 * (dynamic ssr false en HUDShell), así que leer localStorage y la
 * ruta en el inicializador no rompe la hidratación. La ruta manda
 * sobre el store aquí porque el routing sincroniza el store en un
 * efecto posterior al primer render.
 */
function bienvenidaInicial(): boolean {
  if (typeof window === "undefined") return false;
  // Dormido manda: ni la raíz despierta al guía tras recargar.
  if (guiaDormidoInicial()) return false;
  try {
    if (window.localStorage.getItem(BIENVENIDA_KEY)) return false;
  } catch {
    // Sin almacenamiento la bienvenida se decide solo por la ruta.
  }
  const ruta = window.location.pathname.replace(/\/+$/, "") || "/";
  return ruta === "/" || ruta === "/era/exordia";
}

/**
 * Primera visita que entra por un deep link (Historia, un sistema,
 * un planeta): el guía nace discreto, solo el sprite dormido, para
 * no tapar el contenido que la persona vino a ver. Es estado de
 * sesión, no se persiste dormido por esto: tocar el sprite lo
 * despierta y la bienvenida de la raíz sigue pendiente para una
 * visita futura a la home. Quien ya vio la bienvenida y dejó el
 * guía abierto conserva su burbuja de explicación como siempre.
 */
function entradaDirectaPrimeraVez(): boolean {
  if (typeof window === "undefined") return false;
  if (guiaDormidoInicial()) return false;
  try {
    if (window.localStorage.getItem(BIENVENIDA_KEY)) return false;
  } catch {
    return false;
  }
  const ruta = window.location.pathname.replace(/\/+$/, "") || "/";
  return ruta !== "/" && ruta !== "/era/exordia";
}

function marcarBienvenidaVista() {
  try {
    window.localStorage.setItem(BIENVENIDA_KEY, "1");
  } catch {
    // Si no se puede persistir, el estado local igual la cierra.
  }
}

function useTypewriter(texto: string, activo: boolean): string {
  const [conteo, setConteo] = useState<{ texto: string; n: number }>({ texto, n: 0 });
  useEffect(() => {
    if (!activo) return;
    let i = 0;
    const timer = setInterval(() => {
      i += 2;
      setConteo({ texto, n: i });
      if (i >= texto.length) clearInterval(timer);
    }, 24);
    return () => clearInterval(timer);
  }, [texto, activo]);
  if (!activo) return texto;
  return texto.slice(0, conteo.texto === texto ? conteo.n : 0);
}



export function GuiaAstronauta() {
  const { locale } = useTranslation();
  const ui = UI[locale === "en" ? "en" : "es"];
  const focusedId = useNyxheimStore((s) => s.focusedId);
  const systemId = useNyxheimStore((s) => s.systemId);
  const overviewOpen = useNyxheimStore((s) => s.overviewOpen);
  const historyOpen = useNyxheimStore((s) => s.historyOpen);
  const focus = useNyxheimStore((s) => s.focus);
  const goUniverse = useNyxheimStore((s) => s.goUniverse);
  const enterSystem = useNyxheimStore((s) => s.enterSystem);
  const setGuideChrome = useNyxheimStore((s) => s.setGuideChrome);
  const reduced = usePrefersReducedMotion();
  const narrow = useNarrowViewport();
  const setGuiaDormido = useNyxheimSettings((s) => s.setGuiaDormido);
  // Nace dormido si así lo dejó la visita anterior, sin flash de
  // burbuja: el inicializador lee la preferencia persistida. Y en
  // primera visita por deep link nace discreto (solo sprite), sin
  // persistir dormido por entrar directo a un destino.
  const [visible, setVisible] = useState(
    () => !guiaDormidoInicial() && !entradaDirectaPrimeraVez()
  );
  const reopenRef = useRef<HTMLButtonElement>(null);
  const wasVisible = useRef(visible);
  // Cerrar es dormirse y se recuerda; despertar es tocar el sprite
  // dormido o arrancar el tour a mano. El idle de 30 s solo cambia
  // la pose, no persiste nada.
  const cerrarGuia = useCallback(() => {
    setGuiaDormido(true);
    setVisible(false);
  }, [setGuiaDormido]);
  const despertarGuia = useCallback(() => {
    setGuiaDormido(false);
    setVisible(true);
  }, [setGuiaDormido]);
  const guiaTour = useNyxheimSettings((s) => s.guiaTour);
  const guiaExplicaciones = useNyxheimSettings((s) => s.guiaExplicaciones);
  const prefs = { tour: guiaTour, explicaciones: guiaExplicaciones };
  const [paso, setPaso] = useState<number | null>(null);
  const [bienvenida, setBienvenida] = useState(bienvenidaInicial);
  // Espejo para la suscripción al store: en un deep link la
  // bienvenida nace apagada y la sincronización inicial de la ruta
  // no debe consumirla.
  const bienvenidaRef = useRef(bienvenida);
  useEffect(() => {
    bienvenidaRef.current = bienvenida;
  }, [bienvenida]);
  const destino = claveDestino(focusedId, systemId, historyOpen);

  // Idle: a los 30 s sin cambiar de destino ni de paso, la guía se duerme.
  const claveActividad = `${destino}-${paso ?? "libre"}`;
  const [claveIdle, setClaveIdle] = useState<string | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setClaveIdle(claveActividad), 30000);
    return () => clearTimeout(timer);
  }, [claveActividad]);

  // Tell the camera the guide is sitting in the bottom band, so the
  // system can lift clear of it on a phone.
  useEffect(() => {
    const occupies = visible && !focusedId && !historyOpen;
    setGuideChrome(occupies);
    return () => setGuideChrome(false);
  }, [visible, focusedId, historyOpen, setGuideChrome]);

  useEffect(() => {
    if (wasVisible.current && !visible) reopenRef.current?.focus();
    wasVisible.current = visible;
  }, [visible]);

  // Sincroniza el paso con el destino real del store, suscrito al
  // store para que el ajuste ocurra en el mismo cambio y nunca se
  // pinte un render con panel nuevo y burbuja del paso anterior. La
  // guía solo navega por el store (focus, enterSystem, goUniverse) y
  // el routing es quien empuja la URL, así que aquí nunca se toca el
  // historial: solo se mueve el estado local del tour. Si el destino
  // cambió por fuera de la guía (Atrás o Adelante del navegador, Esc,
  // cerrar el panel, dock) y corresponde al paso vecino, el tour
  // sigue en ese paso, por ejemplo de Contacto de vuelta a Erebo. Si
  // el destino no es vecino del paso actual, la persona tomó el
  // control y el tour se cierra: la burbuja pasa a explicar el
  // destino real en vez de quedarse con el texto del paso anterior.
  // El universo aparece en dos pasos, el inicial y el regreso, y la
  // vecindad desambigua. De paso, si con la bienvenida pendiente la
  // persona navega a un cuerpo, un sistema o Historia, ya eligió
  // explorar: la bienvenida se consume y no reaparece al regresar.
  useEffect(() => {
    return useNyxheimStore.subscribe((estado, anterior) => {
      const destinoNuevo = claveDestino(estado.focusedId, estado.systemId, estado.historyOpen);
      const destinoAnterior = claveDestino(anterior.focusedId, anterior.systemId, anterior.historyOpen);
      if (destinoNuevo === destinoAnterior) return;
      if (destinoNuevo !== "universo" && bienvenidaRef.current) {
        bienvenidaRef.current = false;
        marcarBienvenidaVista();
        setBienvenida(false);
      }
      setPaso((previo) => {
        if (previo === null || clavePaso(TOUR[previo]) === destinoNuevo) return previo;
        const vecino = TOUR.findIndex(
          (candidato, i) => Math.abs(i - previo) === 1 && clavePaso(candidato) === destinoNuevo
        );
        return vecino >= 0 ? vecino : null;
      });
    });
  }, []);

  // Esc por capas, de lo más cercano a lo más lejano. Con un panel,
  // Historia o la tarjeta de bienvenida del mundo abiertos, Esc es
  // del mundo: cierra eso y el efecto de sincronización mueve o
  // cierra el tour según el destino resultante. Sin panel, Esc cierra
  // primero el tour o la invitación de la guía, y solo después oculta
  // la guía. Antes Esc dentro de un sistema ocultaba la guía y
  // además salía del sistema en la misma tecla, y Esc en un paso del
  // tour sin foco dejaba el tour activo con la guía escondida.
  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      // Un diálogo sobre el mundo o la pantalla completa son dueños
      // de Esc, igual que en NyxheimWorld.
      if (document.querySelector("[data-era-switcher-dialog]") || document.fullscreenElement) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      const estado = useNyxheimStore.getState();
      if (estado.focusedId || estado.overviewOpen || estado.historyOpen) return;
      // Dentro de un sistema y sin tour, Esc es del mundo: sale del
      // sistema y la guía no se esconde ni bloquea la tecla.
      if (paso === null && estado.systemId) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (paso !== null) {
        setPaso(null);
        setBienvenida(false);
        return;
      }
      if (bienvenida && guiaTour) {
        marcarBienvenidaVista();
        setBienvenida(false);
        return;
      }
      setBienvenida(false);
      cerrarGuia();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, paso, bienvenida, guiaTour, cerrarGuia]);

  const enTour = paso !== null;
  const setTourActivo = useNyxheimSettings((s) => s.setTourActivo);
  useEffect(() => {
    setTourActivo(enTour);
  }, [enTour, setTourActivo]);
  const burbujaMovilOculta = narrow && (!!focusedId || historyOpen);
  const actual = enTour ? (locale === "en" ? { ...TOUR[paso], ...TOUR_EN[paso] } : TOUR[paso]) : null;
  const setTourUi = useNyxheimSettings((s) => s.setTourUi);
  useEffect(() => {
    setTourUi(
      enTour && actual
        ? { titulo: actual.titulo, texto: actual.texto, paso: paso!, total: TOUR.length, pose: actual.pose }
        : null
    );
  }, [enTour, paso, locale, setTourUi]); // eslint-disable-line react-hooks/exhaustive-deps
  // Al desmontar el mundo, la nota móvil no debe quedarse con un paso
  // fantasma en el store de ajustes.
  useEffect(() => {
    return () => {
      setTourUi(null);
      setTourActivo(false);
    };
  }, [setTourUi, setTourActivo]);
  const textoVisible = useTypewriter(actual?.texto ?? "", enTour && !reduced);

  // Único punto de navegación de la guía: store existente, sin
  // router.push propio. El routing convierte el cambio de store en
  // una sola entrada de historial, y Atrás del navegador regresa al
  // destino anterior, donde el efecto de sincronización recoloca el
  // paso. Atrás y Siguiente del tour navegan de verdad, no solo
  // cambian el texto.
  const irAPaso = (n: number) => {
    const pasoDestino = TOUR[n];
    // Tour manual es acción explícita: despierta y se recuerda abierto.
    despertarGuia();
    marcarBienvenidaVista();
    setPaso(n);
    setBienvenida(false);
    if (pasoDestino.foco) focus(pasoDestino.foco);
    else if (pasoDestino.sistema) enterSystem(pasoDestino.sistema);
    else goUniverse();
  };

  // Salir no navega: la persona se queda en el destino actual y la
  // burbuja pasa a explicar ese destino. Por eso Salir y luego Atrás
  // del navegador muestran panel y burbuja del mismo destino.
  const salirTour = () => {
    marcarBienvenidaVista();
    setPaso(null);
    setBienvenida(false);
  };

  useEffect(() => {
    const onAccion = (e: Event) => {
      const accion = (e as CustomEvent<string>).detail;
      if (paso === null) return;
      if (accion === "siguiente" && paso < TOUR.length - 1) irAPaso(paso + 1);
      else if (accion === "atras" && paso > 0) irAPaso(paso - 1);
      else if (accion === "salir") salirTour();
    };
    window.addEventListener("gdarko:guia-tour-accion", onAccion);
    return () => window.removeEventListener("gdarko:guia-tour-accion", onAccion);
  });

  if (!visible) {
    // En móvil con panel abierto el sprite dormido no tapa el panel:
    // reaparece al volver al universo, igual que la burbuja se oculta.
    if (burbujaMovilOculta) return null;
    return (
      <button
        ref={reopenRef}
        type="button"
        onClick={despertarGuia}
        aria-label={ui.mostrar}
        className="pointer-events-auto absolute bottom-[5.25rem] left-3 z-[70] md:bottom-28 md:left-6"
      >
        {/* Local illustrated sprite, same as the other guide poses. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/guia/dormido.webp" alt="" className="w-20 drop-shadow-[0_8px_20px_rgba(0,0,0,0.7)] transition hover:scale-105 md:w-24" />
      </button>
    );
  }


  // Modo bienvenida: guía grande con invitación al tour. Solo en la
  // raíz del universo y solo la primera vez (bienvenidaInicial): un
  // deep link a sistema, Historia o un cuerpo nunca la ve encima, y
  // tampoco reaparece al cerrar ese destino.
  if (bienvenida && !enTour && prefs.tour && destino === "universo" && !overviewOpen) {
    return (
      <div className="pointer-events-none absolute inset-x-3 bottom-[5.25rem] z-[70] flex items-end gap-2 md:inset-x-auto md:bottom-28 md:left-6 md:gap-3">
        <motion.img
          src="/img/guia/saludando.webp"
          alt=""
          initial={{ opacity: 0, y: 24, scale: 0.9 }}
          animate={
            reduced
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 1, y: [0, -10, 0], scale: 1, rotate: [0, -2, 2, 0] }
          }
          transition={
            reduced
              ? { duration: 0.3 }
              : {
                  opacity: { duration: 0.3 },
                  scale: { duration: 0.3 },
                  y: { duration: 3.2, repeat: Infinity, ease: "easeInOut" },
                  rotate: { duration: 3.2, repeat: Infinity, ease: "easeInOut" },
                }
          }
          className="hidden shrink-0 drop-shadow-[0_12px_32px_rgba(0,0,0,0.6)] md:block md:w-40"
        />
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.15 }}
          role="dialog"
          aria-labelledby="guia-welcome-title"
          aria-describedby="guia-welcome-body"
          className="pointer-events-auto relative mb-1 min-w-0 flex-1 rounded-[1.6rem] border-2 border-white/70 bg-[#151a26] py-3 pr-4 pl-4 shadow-[0_16px_48px_rgba(0,0,0,0.65)] backdrop-blur-xl md:mb-12 md:w-[min(24rem,calc(100vw-16rem))] md:flex-none md:py-4 md:pr-5 md:pl-5"
        >
          <span aria-hidden className="absolute -bottom-[9px] left-10 -z-10 h-4 w-4 rotate-45 border-r-2 border-b-2 border-white/70 bg-[#151a26]" />
          <p className="mb-1 flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.25em] text-hud-cyan uppercase">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/guia/saludando.webp" alt="" className="w-8 md:hidden" />
            Gael
          </p>
          <p id="guia-welcome-title" className="pr-12 font-mono text-base font-bold text-white">
            {ui.bienvenida}
          </p>
          <p id="guia-welcome-body" className="mt-1 text-sm leading-relaxed text-white/90">
            {ui.intro}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => irAPaso(0)} className={TOUR_PRIMARY}>
              {ui.empezar}
            </button>
            <button
              type="button"
              onClick={() => {
                marcarBienvenidaVista();
                setBienvenida(false);
              }}
              className={TOUR_GHOST}
            >
              {ui.solo}
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              marcarBienvenidaVista();
              setBienvenida(false);
              cerrarGuia();
            }}
            aria-label={ui.cerrar}
            title={ui.cerrar}
            className={CLOSE_BTN}
          >
            <span aria-hidden>×</span>
          </button>
        </motion.div>
      </div>
    );
  }

  const dormido = !enTour && claveIdle === claveActividad;
  // La explicación libre sigue al destino real, Historia incluida:
  // antes Historia caía en el mensaje genérico de elegir un planeta.
  const explicacionId = historyOpen ? "historia" : focusedId;
  const explicacion =
    !enTour && claveIdle !== claveActividad && prefs.explicaciones && explicacionId
      ? EXPLICACIONES[explicacionId]
      : undefined;
  const poseSuelta = explicacionId ? POSES_SUELTAS[explicacionId] : undefined;
  const guia = enTour
    ? { pose: actual!.pose, mensaje: textoVisible }
    : claveIdle === claveActividad
      ? { pose: "dormido", mensaje: ui.idle }
      : explicacion
        ? { pose: explicacion.pose, mensaje: (locale === "en" ? EXPLICACIONES_EN[explicacionId!] : explicacion).texto }
        : poseSuelta
          ? { pose: poseSuelta.pose, mensaje: locale === "en" ? poseSuelta.mensajeEn : poseSuelta.mensaje }
          : { pose: "senalando", mensaje: ui.elige };

  if (burbujaMovilOculta) return null;
  return (
    <div className={`pointer-events-none absolute z-[70] flex items-end gap-2 md:bottom-28 md:left-6 ${focusedId && !dormido ? "top-[7.6rem] right-3 left-3 md:top-auto md:right-auto md:left-6" : "inset-x-3 bottom-[5.25rem] md:inset-x-auto"}`}>
      <motion.img
        key={guia.pose}
        src={`/img/guia/${guia.pose}.webp`}
        alt=""
        initial={{ opacity: 0, scale: 0.85, rotate: -4 }}
        animate={
          reduced
            ? { opacity: 1, scale: 1, rotate: 0 }
            : { opacity: 1, scale: 1, rotate: dormido ? 0 : [0, -2, 2, 0], y: dormido ? 0 : [0, -8, 0] }
        }
        transition={
          reduced
            ? { duration: 0.25 }
            : {
                opacity: { duration: 0.25 },
                scale: { duration: 0.25 },
                rotate: { duration: 3.2, repeat: Infinity, ease: "easeInOut" },
                y: { duration: 3.2, repeat: Infinity, ease: "easeInOut" },
              }
        }
        className={`hidden md:block ${enTour ? "md:w-36" : "md:w-28"} shrink-0 drop-shadow-[0_8px_24px_rgba(0,0,0,0.55)] ${narrow && focusedId ? "max-md:w-10" : ""}`}
      />
      {/* Sin AnimatePresence ni clave por paso: el texto se actualiza
          en el sitio en el mismo render en que cambia el destino, en
          vez de salir el diálogo anterior mientras el panel ya es el
          nuevo. */}
      <motion.div
        key={enTour ? "tour" : "libre"}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        role={focusedId || historyOpen ? "status" : "dialog"}
        aria-labelledby="guia-bubble-title"
        className={`pointer-events-auto relative mb-1 min-w-0 flex-1 rounded-[1.6rem] border-2 border-white/70 bg-[#151a26] py-3 pr-4 pl-4 shadow-[0_16px_48px_rgba(0,0,0,0.65)] backdrop-blur-xl md:mb-10 md:flex-none md:py-4 md:pr-5 md:pl-5 ${
          // Ancho legible sin tapar el panel: un solo ancho por modo,
          // sin clases max-w en conflicto. Con panel abierto a la
          // derecha (min(30rem,44vw) en NyxheimDetailPanel y
          // UniverseHistoryPanel) la burbuja descuenta ese panel, el
          // sprite y los márgenes. En móvil ocupa el ancho libre y
          // con destino abierto la explicación vive en el panel.
          focusedId || historyOpen
            ? enTour
              ? "md:w-[min(24rem,calc(100vw-min(30rem,44vw)-13.5rem))]"
              : "md:w-[min(22rem,calc(100vw-min(30rem,44vw)-11.5rem))]"
            : enTour
              ? "md:w-[min(26rem,calc(100vw-15rem))]"
              : "md:w-[min(24rem,calc(100vw-13rem))]"
        }`}
      >
        <span aria-hidden className="absolute -bottom-[9px] left-10 -z-10 h-4 w-4 rotate-45 border-r-2 border-b-2 border-white/70 bg-[#151a26]" />
        <p id="guia-bubble-title" className="mb-0.5 flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.25em] text-hud-cyan uppercase">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/img/guia/${guia.pose}.webp`} alt="" className="w-8 md:hidden" />
          Gael
        </p>
        {enTour && (
          <p className="sr-only" aria-live="polite">
            {actual!.texto}
          </p>
        )}
        {enTour && (
          <p className="font-mono text-sm font-bold text-white">{actual!.titulo}</p>
        )}
        {explicacion && (
          <p className="pr-12 font-mono text-sm font-bold text-white">{(locale === "en" ? EXPLICACIONES_EN[explicacionId!] : explicacion).titulo}</p>
        )}
        <p
          aria-hidden={enTour ? true : undefined}
          className={`font-mono leading-relaxed text-white/90 ${enTour ? "" : "pr-10"} ${
            enTour ? "mt-1 text-[15px] leading-relaxed md:text-sm" : "text-[15px] leading-relaxed md:text-sm"
          }`}
        >
          {guia.mensaje}
        </p>
        {enTour && (
          <>
            <div className="mt-3 flex items-center gap-1.5">
              {TOUR.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all ${
                    i === paso ? "w-5 bg-hud-cyan" : "w-1.5 bg-muted-foreground/40"
                  }`}
                />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {paso! > 0 && (
                <button
                  type="button"
                  onClick={() => irAPaso(paso! - 1)}
                  className={TOUR_GHOST}
                >
                  {ui.atras}
                </button>
              )}
              {paso! < TOUR.length - 1 ? (
                <button
                  type="button"
                  onClick={() => irAPaso(paso! + 1)}
                  className={TOUR_PRIMARY}
                >
                  {ui.siguiente}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={salirTour}
                  className={TOUR_PRIMARY}
                >
                  {ui.terminar}
                </button>
              )}
              <button
                type="button"
                onClick={salirTour}
                className="rounded-full px-3 py-2 font-mono text-xs font-bold text-white transition hover:bg-white/10"
              >
                {ui.salir}
              </button>
            </div>
          </>
        )}
        {!enTour && !focusedId && prefs.tour && (
          <button type="button" onClick={() => irAPaso(0)}
            className={`mt-3 ${TOUR_PRIMARY}`}>
            {ui.repetir}
          </button>
        )}
        {!enTour && focusedId === "erebo" && (
          <button type="button"
            onClick={() => window.dispatchEvent(new Event("gdarko:open-era-dial"))}
            className="mt-3 rounded-full bg-[#ffb347] px-4 py-2 font-mono text-xs font-bold text-[#0b1020] transition hover:brightness-110">
            {locale === "en" ? "Travel in time" : "Viajar en el tiempo"}
          </button>
        )}
        {!enTour && (
          <button
            type="button"
            onClick={cerrarGuia}
            aria-label={ui.cerrar}
            title={ui.cerrar}
            className={CLOSE_BTN}
          >
            <span aria-hidden>×</span>
          </button>
        )}
      </motion.div>
    </div>
  );
}

/** Mobile: the guide explanation lives inside the detail panel as a
    short note with the astronaut as avatar, instead of a floating
    bubble covering the planet. Desktop keeps the bubble. */
export function GuiaNotaMovil({ bodyId }: { bodyId: string }) {
  const { locale } = useTranslation();
  const guiaExplicaciones = useNyxheimSettings((s) => s.guiaExplicaciones);
  const guiaDormido = useNyxheimSettings((s) => s.guiaDormido);
  const setGuiaDormido = useNyxheimSettings((s) => s.setGuiaDormido);
  const [cerrada, setCerrada] = useState(false);
  const tourUi = useNyxheimSettings((s) => s.tourUi);
  const exp = EXPLICACIONES[bodyId];
  const accion = (a: string) =>
    window.dispatchEvent(new CustomEvent("gdarko:guia-tour-accion", { detail: a }));
  // La nota del tour solo vive en el panel de su propio paso. Durante
  // la transición entre paneles, el panel que sale conserva su nota
  // de explicación en vez de mostrar el paso nuevo, por ejemplo el
  // paso Erebo dentro del panel Contacto que todavía se está yendo.
  if (tourUi && TOUR[tourUi.paso]?.foco === bodyId) {
    const ui = locale === "en" ? UI.en : UI.es;
    return (
      <div className="border-b border-hud-border/60 px-4 py-2.5 md:hidden">
        <div className="flex items-start gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/img/guia/${tourUi.pose}.webp`} alt="" className="w-9 shrink-0" />
          <p className="text-sm leading-relaxed text-white/90">
            <span className="font-mono text-[11px] font-bold tracking-[0.25em] text-hud-cyan uppercase">Gael </span>
            <span className="font-bold text-white">{tourUi.titulo}. </span>
            {tourUi.texto}
          </p>
        </div>
        <div className="mt-2 flex items-center gap-1.5 pl-11">
          {Array.from({ length: tourUi.total }, (_, i) => (
            <span key={i} className={`h-1.5 rounded-full ${i === tourUi.paso ? "w-5 bg-hud-cyan" : "w-1.5 bg-muted-foreground/40"}`} />
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2 pl-11">
          {tourUi.paso > 0 && (
            <button type="button" onClick={() => accion("atras")} className={TOUR_GHOST}>{ui.atras}</button>
          )}
          {tourUi.paso < tourUi.total - 1 ? (
            <button type="button" onClick={() => accion("siguiente")} className={TOUR_PRIMARY}>{ui.siguiente}</button>
          ) : (
            <button type="button" onClick={() => accion("salir")} className={TOUR_PRIMARY}>{ui.terminar}</button>
          )}
          <button type="button" onClick={() => accion("salir")} className="rounded-full px-3 py-2 font-mono text-xs font-bold text-white transition hover:bg-white/10">
            {ui.salir}
          </button>
        </div>
      </div>
    );
  }
  // Dormido no explica en el panel móvil. La nota del tour de arriba
  // sí vive: arrancar el tour a mano ya lo despertó.
  if (!guiaExplicaciones || !exp || cerrada || guiaDormido) return null;
  const texto = (locale === "en" ? EXPLICACIONES_EN[bodyId] : exp).texto;
  return (
    <div className="flex items-start gap-2.5 border-b border-hud-border/60 px-4 py-2.5 md:hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/img/guia/${exp.pose}.webp`} alt="" className="w-9 shrink-0" />
      <p className="text-sm leading-relaxed text-white/90">
        <span className="font-mono text-[11px] font-bold tracking-[0.25em] text-hud-cyan uppercase">Gael </span>
        {texto}
      </p>
      <button
        type="button"
        onClick={() => {
          setCerrada(true);
          setGuiaDormido(true);
        }}
        aria-label={locale === "en" ? "Close note" : "Cerrar nota"}
        className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/40 text-sm font-bold text-white transition hover:bg-white/10"
      >
        <span aria-hidden>×</span>
      </button>
    </div>
  );
}
