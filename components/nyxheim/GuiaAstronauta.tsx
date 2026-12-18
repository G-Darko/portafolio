"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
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
  /** Cuerpo a enfocar; null = vista general del sistema. */
  foco: string | null;
  pose: string;
  titulo: string;
  texto: string;
}

const TOUR: Paso[] = [
  {
    foco: null,
    pose: "saludando",
    titulo: "Bienvenido a Exordia",
    texto:
      "Soy Gael. Este es mi sistema solar: cada planeta es un proyecto, una certificación o una forma de contactarme. Te doy el tour.",
  },
  {
    foco: "base",
    pose: "senalando",
    titulo: "Nyxheim, la estación",
    texto:
      "Aquí estoy yo: Full-Stack y Mobile en Black Sheep Labs. Desde esta estación se coordina todo el sistema.",
  },
  {
    foco: "project-duplica",
    pose: "planeta",
    titulo: "Duplica",
    texto:
      "El planeta con anillos es mi proyecto principal: una plataforma MLM en producción con más de 1,200 usuarios y suscripciones activas. Zermat es su luna, la marca blanca.",
  },
  {
    foco: "sinistra",
    pose: "tablet",
    titulo: "Sinistra",
    texto:
      "La constelación reúne mis tecnologías: Next.js, React Native, Node.js y todo lo que uso para construir productos.",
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
    titulo: "Erebo",
    texto:
      "Erebo es el viaje en el tiempo: este portafolio ha tenido varias eras, LEGACY, HUD y Exordia. Desde aquí o con el botón Era viajas entre ellas. La información es la misma, cambia el estilo.",
  },
  {
    foco: "contacto",
    pose: "pulgar",
    titulo: "Contacto",
    texto:
      "Y aquí termina el tour: si tienes un proyecto en mente, escríbeme. Contactar es ganar.",
  },
];


/** Explicación del guía para cada cuerpo de Exordia. */
const EXPLICACIONES: Record<string, { pose: string; titulo: string; texto: string }> = {
  base: { pose: "saludando", titulo: "Nyxheim", texto: "Mi estación y mi perfil: Full-Stack y Mobile en Black Sheep Labs, desde Tultitlán para el mundo." },
  "project-black-sync": { pose: "herramienta", titulo: "Black Sync", texto: "El satélite puente entre WhatsApp y el ERP Microsip. Mensajes que se convierten en pedidos sin captura manual." },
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
  "project-leamsi": { pose: "senalando", titulo: "LEAMSI", texto: "Sitio corporativo freelance en Astro y Tailwind, ligero y rápido." },
  "project-tienko": { pose: "herramienta", titulo: "Tienko", texto: "Gestor de ventas en Java y MySQL: productos, ventas y reportes." },
  "project-postgrados": { pose: "pensando", titulo: "Postgrados UPVM", texto: "Sitio informativo para aspirantes y estudiantes de postgrado de mi universidad." },
  sinistra: { pose: "tablet", titulo: "Sinistra", texto: "La constelación de mis tecnologías. Toca una estrella para ver cada una." },
  erebo: { pose: "impactado", titulo: "Erebo, viaje en el tiempo", texto: "Este portafolio ha tenido varias eras: LEGACY, HUD y Exordia. Viaja entre ellas desde aquí o con el botón Era. Misma información, otro estilo." },
};


const TOUR_EN: { titulo: string; texto: string }[] = [
  { titulo: "Welcome to Exordia", texto: "I am Gael. This is my solar system: every planet is a project, a certification or a way to reach me. Let me show you around." },
  { titulo: "Nyxheim, the station", texto: "This is me: Full-Stack and Mobile at Black Sheep Labs. The whole system is coordinated from this station." },
  { titulo: "Duplica", texto: "The ringed planet is my main project: an MLM platform in production with over 1,200 users and active subscriptions. Zermat is its moon, the white label." },
  { titulo: "Sinistra", texto: "The constellation holds my technologies: Next.js, React Native, Node.js and everything I build products with." },
  { titulo: "Certifications", texto: "Cisco credentials, verifiable on Credly. CONOCER EC0160 is on record, with no portal online." },
  { titulo: "Erebo", texto: "Erebo is time travel: this portfolio has had several eras, LEGACY, HUD and Exordia. Travel between them from here or with the Era button. Same information, different style." },
  { titulo: "Contact", texto: "And here the tour ends: if you have a project in mind, write to me. Contact is the win." },
];
const EXPLICACIONES_EN: Record<string, { titulo: string; texto: string }> = {
  base: { titulo: "Nyxheim", texto: "My station and profile: Full-Stack and Mobile at Black Sheep Labs, from Tultitlán to the world." },
  "project-black-sync": { titulo: "Black Sync", texto: "The satellite bridge between WhatsApp and the Microsip ERP. Messages become orders with no manual capture." },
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
  "project-leamsi": { titulo: "LEAMSI", texto: "Freelance corporate site in Astro and Tailwind, light and fast." },
  "project-tienko": { titulo: "Tienko", texto: "Sales manager in Java and MySQL: products, sales and reports." },
  "project-postgrados": { titulo: "UPVM Postgraduates", texto: "Informational site for my university's postgraduate applicants and students." },
  sinistra: { titulo: "Sinistra", texto: "The constellation of my technologies. Tap a star to see each one." },
  erebo: { titulo: "Erebo, time travel", texto: "This portfolio has had several eras: LEGACY, HUD and Exordia. Travel between them from here or with the Era button. Same information, different style." },
};
const UI = {
  es: { bienvenida: "Bienvenido a Exordia", intro: "Soy Gael. Cada planeta es un proyecto mío. ¿Te doy el tour?", empezar: "Empezar tour", solo: "Explorar solo", opciones: "Opciones", opcionesGuia: "Opciones de la guía", tour: "Tour de bienvenida", explicacion: "Explicación por planeta", atras: "Atrás", siguiente: "Siguiente", terminar: "Terminar", salir: "Salir", elige: "Elige un planeta y te lo explico, o repite el tour cuando quieras.", repetir: "Repetir tour", idle: "Sigo aquí cuando quieras seguir el tour.", cerrar: "Cerrar diálogo", listo: "Listo", cerrarOpciones: "Cerrar opciones", mostrar: "Mostrar guía" },
  en: { bienvenida: "Welcome to Exordia", intro: "I am Gael. Every planet is one of my projects. Want the tour?", empezar: "Start tour", solo: "Explore on my own", opciones: "Options", opcionesGuia: "Guide options", tour: "Welcome tour", explicacion: "Explanation per planet", atras: "Back", siguiente: "Next", terminar: "Finish", salir: "Exit", elige: "Pick a planet and I will explain it, or repeat the tour anytime.", repetir: "Repeat tour", idle: "I am here whenever you want to continue the tour.", cerrar: "Close dialog", listo: "Done", cerrarOpciones: "Close options", mostrar: "Show guide" },
} as const;

/** Dark text on the cyan fill. White on this fill fails WCAG AA. */
const TOUR_PRIMARY =
  "rounded-full bg-hud-cyan px-4 py-2 font-mono text-xs font-bold text-[#0b1020] transition hover:brightness-110";
const TOUR_GHOST =
  "rounded-full border-2 border-white/60 px-4 py-2 font-mono text-xs font-bold text-white transition hover:bg-white/10";
/** Square tap target. Coarse-pointer min-height must not stretch it. */
const CLOSE_BTN =
  "hud-close-btn absolute top-2 right-2 z-10 flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-white/70 bg-[#151a26] text-lg leading-none font-bold text-white transition hover:bg-white/10";

const POSES_SUELTAS: Record<string, { pose: string; mensaje: string }> = {
  base: { pose: "saludando", mensaje: "Nyxheim, mi estación." },
  "project-duplica": { pose: "planeta", mensaje: "Duplica, el planeta con anillos." },
  "project-zermat": { pose: "estrella", mensaje: "Zermat, la luna de Duplica." },
  sinistra: { pose: "tablet", mensaje: "Sinistra, mis tecnologías." },
  erebo: { pose: "impactado", mensaje: "Erebo. Mejor no acercarse mucho." },
  contacto: { pose: "pulgar", mensaje: "¿Hablamos de tu proyecto?" },
  certificaciones: { pose: "bandera", mensaje: "Certificaciones de Cisco." },
};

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
  const focus = useNyxheimStore((s) => s.focus);
  const goOverview = useNyxheimStore((s) => s.goOverview);
  const setGuideChrome = useNyxheimStore((s) => s.setGuideChrome);
  const reduced = usePrefersReducedMotion();
  const narrow = useNarrowViewport();
  const [visible, setVisible] = useState(true);
  const reopenRef = useRef<HTMLButtonElement>(null);
  const wasVisible = useRef(true);
  const guiaTour = useNyxheimSettings((s) => s.guiaTour);
  const guiaExplicaciones = useNyxheimSettings((s) => s.guiaExplicaciones);
  const prefs = { tour: guiaTour, explicaciones: guiaExplicaciones };
  const [paso, setPaso] = useState<number | null>(null);
  const [bienvenida, setBienvenida] = useState(true);
  
  // Idle: a los 30 s sin cambiar de cuerpo ni de paso, la guía se duerme.
  const claveActividad = `${focusedId ?? "overview"}-${paso ?? "libre"}`;
  const [claveIdle, setClaveIdle] = useState<string | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setClaveIdle(claveActividad), 30000);
    return () => clearTimeout(timer);
  }, [claveActividad]);

  // Tell the camera the guide is sitting in the bottom band, so the
  // system can lift clear of it on a phone.
  useEffect(() => {
    const occupies = visible && !focusedId;
    setGuideChrome(occupies);
    return () => setGuideChrome(false);
  }, [visible, focusedId, setGuideChrome]);

  useEffect(() => {
    if (wasVisible.current && !visible) reopenRef.current?.focus();
    wasVisible.current = visible;
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const { focusedId: focused, overviewOpen } = useNyxheimStore.getState();
      if (focused || overviewOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      setBienvenida(false);
      setVisible(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible]);

  const enTour = paso !== null;
  const setTourActivo = useNyxheimSettings((s) => s.setTourActivo);
  useEffect(() => {
    setTourActivo(enTour);
  }, [enTour, setTourActivo]);
  const burbujaMovilOculta = narrow && !!focusedId;
  const actual = enTour ? (locale === "en" ? { ...TOUR[paso], ...TOUR_EN[paso] } : TOUR[paso]) : null;
  const setTourUi = useNyxheimSettings((s) => s.setTourUi);
  useEffect(() => {
    setTourUi(
      enTour && actual
        ? { titulo: actual.titulo, texto: actual.texto, paso: paso!, total: TOUR.length, pose: actual.pose }
        : null
    );
  }, [enTour, paso, locale, setTourUi]); // eslint-disable-line react-hooks/exhaustive-deps
  const textoVisible = useTypewriter(actual?.texto ?? "", enTour && !reduced);

  const irAPaso = (n: number) => {
    const destino = TOUR[n];
    setPaso(n);
    setBienvenida(false);
    if (destino.foco) focus(destino.foco);
    else goOverview();
  };

  const salirTour = () => {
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
    return (
      <button
        ref={reopenRef}
        type="button"
        onClick={() => setVisible(true)}
        aria-label={ui.mostrar}
        className="pointer-events-auto absolute bottom-[5.25rem] left-3 z-[70] md:bottom-28 md:left-6"
      >
        {/* Local illustrated sprite, same as the other guide poses. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/guia/dormido.webp" alt="" className="w-20 drop-shadow-[0_8px_20px_rgba(0,0,0,0.7)] transition hover:scale-105 md:w-24" />
      </button>
    );
  }


  // Modo bienvenida: guía grande con invitación al tour.
  if (bienvenida && !enTour && prefs.tour && !focusedId) {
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
          className="pointer-events-auto relative mb-1 min-w-0 flex-1 rounded-[1.6rem] border-2 border-white/70 bg-[#151a26] py-3 pr-14 pl-3 shadow-[0_16px_48px_rgba(0,0,0,0.65)] backdrop-blur-xl md:mb-12 md:max-w-xs md:flex-none md:py-4 md:pl-4"
        >
          <span aria-hidden className="absolute -bottom-[9px] left-10 -z-10 h-4 w-4 rotate-45 border-r-2 border-b-2 border-white/70 bg-[#151a26]" />
          <p className="mb-1 flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.25em] text-hud-cyan uppercase">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/guia/saludando.webp" alt="" className="w-8 md:hidden" />
            Gael
          </p>
          <p id="guia-welcome-title" className="font-mono text-base font-bold text-white">
            {ui.bienvenida}
          </p>
          <p id="guia-welcome-body" className="mt-1 text-sm leading-relaxed text-white/90">
            {ui.intro}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => irAPaso(0)} className={TOUR_PRIMARY}>
              {ui.empezar}
            </button>
            <button type="button" onClick={() => setBienvenida(false)} className={TOUR_GHOST}>
              {ui.solo}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setVisible(false)}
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
  const guia = enTour
    ? { pose: actual!.pose, mensaje: textoVisible }
    : claveIdle === claveActividad
      ? { pose: "dormido", mensaje: ui.idle }
      : prefs.explicaciones && focusedId && EXPLICACIONES[focusedId]
        ? { pose: EXPLICACIONES[focusedId].pose, mensaje: (locale === "en" ? EXPLICACIONES_EN[focusedId] : EXPLICACIONES[focusedId]).texto }
        : (focusedId && POSES_SUELTAS[focusedId]) || {
          pose: "senalando",
          mensaje: ui.elige,
        };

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
      <AnimatePresence mode="wait">
        <motion.div
          key={enTour ? `tour-${paso}` : guia.mensaje}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.25 }}
          role={focusedId ? "status" : "dialog"}
          aria-labelledby="guia-bubble-title"
          className={`pointer-events-auto relative mb-1 min-w-0 flex-1 rounded-[1.6rem] border-2 border-white/70 bg-[#151a26] py-3 pr-14 pl-4 shadow-[0_16px_48px_rgba(0,0,0,0.65)] backdrop-blur-xl md:mb-10 md:flex-none md:max-w-[14rem] md:py-2 md:pl-3 ${
            enTour ? "md:max-w-sm md:py-4 md:pl-4" : ""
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
            <p className="pr-8 font-mono text-sm font-bold text-white">{actual!.titulo}</p>
          )}
          {!enTour && claveIdle !== claveActividad && prefs.explicaciones && focusedId && EXPLICACIONES[focusedId] && (
            <p className="pr-8 font-mono text-sm font-bold text-white">{(locale === "en" ? EXPLICACIONES_EN[focusedId] : EXPLICACIONES[focusedId]).titulo}</p>
          )}
          <p
            aria-hidden={enTour ? true : undefined}
            className={`font-mono leading-relaxed text-white/90 ${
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
              onClick={() => setVisible(false)}
              aria-label={ui.cerrar}
              title={ui.cerrar}
              className={CLOSE_BTN}
            >
              <span aria-hidden>×</span>
            </button>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** Mobile: the guide explanation lives inside the detail panel as a
    short note with the astronaut as avatar, instead of a floating
    bubble covering the planet. Desktop keeps the bubble. */
export function GuiaNotaMovil({ bodyId }: { bodyId: string }) {
  const { locale } = useTranslation();
  const guiaExplicaciones = useNyxheimSettings((s) => s.guiaExplicaciones);
  const [cerrada, setCerrada] = useState(false);
  const tourUi = useNyxheimSettings((s) => s.tourUi);
  const exp = EXPLICACIONES[bodyId];
  const accion = (a: string) =>
    window.dispatchEvent(new CustomEvent("gdarko:guia-tour-accion", { detail: a }));
  if (tourUi) {
    const ui = locale === "en" ? UI.en : UI.es;
    return (
      <div className="border-b border-hud-border/60 px-4 py-2.5 md:hidden">
        <div className="flex items-start gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/img/guia/${tourUi.pose}.webp`} alt="" className="w-9 shrink-0" />
          <p className="text-sm leading-relaxed text-white/90">
            <span className="font-mono text-[11px] font-bold tracking-[0.25em] text-hud-cyan uppercase">Gael · </span>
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
  if (!guiaExplicaciones || !exp || cerrada) return null;
  const texto = (locale === "en" ? EXPLICACIONES_EN[bodyId] : exp).texto;
  return (
    <div className="flex items-start gap-2.5 border-b border-hud-border/60 px-4 py-2.5 md:hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/img/guia/${exp.pose}.webp`} alt="" className="w-9 shrink-0" />
      <p className="text-sm leading-relaxed text-white/90">
        <span className="font-mono text-[11px] font-bold tracking-[0.25em] text-hud-cyan uppercase">Gael · </span>
        {texto}
      </p>
      <button
        type="button"
        onClick={() => setCerrada(true)}
        aria-label={locale === "en" ? "Close note" : "Cerrar nota"}
        className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/40 text-sm font-bold text-white transition hover:bg-white/10"
      >
        <span aria-hidden>×</span>
      </button>
    </div>
  );
}
