"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { Rocket, Briefcase } from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";

export const MODE_KEY = "gdarko-mode";

/** First visit: choose how to see the portfolio. The choice is kept in
    localStorage; recruiter mode is another style of the same portfolio,
    reachable later from the top bar and from /reclutador itself.
    The chooser only gates the home root (/ and the Exordia era root):
    a shared deep link (/historia/, a system, a planet, Nyxheim) opens
    its destination directly, without consuming the choice, so landing
    on home afterwards still offers it once. */
export function ModeChooser() {
  const { locale } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState<"explorar" | "reclutador" | null>(null);
  const es = locale !== "en";
  const ruta = (pathname ?? "").replace(/\/+$/, "") || "/";
  const enHome = ruta === "/" || ruta === "/era/exordia";

  useEffect(() => {
    if (!enHome) return;
    try {
      // localStorage solo existe tras montar; abrir aquí evita
      // desajuste de hidratación con el HTML estático.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (!localStorage.getItem(MODE_KEY)) setOpen(true);
    } catch {
      /* private mode: no chooser */
    }
  }, [enHome]);

  // Fuera de home el selector no se pinta aunque el estado siga
  // abierto: salir a un deep link y volver a home sin elegir lo
  // muestra otra vez, la elección no se consume por navegar.
  const mostrar = open && enHome;

  const pick = (mode: "explorar" | "reclutador") => {
    try {
      localStorage.setItem(MODE_KEY, mode);
    } catch {
      /* ignore */
    }
    setLeaving(mode);
    window.setTimeout(() => {
      setOpen(false);
      if (mode === "reclutador") router.push("/reclutador");
    }, 650);
  };

  return (
    <AnimatePresence>
      {mostrar && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#05070d]/92 px-5 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={es ? "Elige cómo ver el portafolio" : "Choose how to see the portfolio"}
        >
          <motion.div
            animate={
              leaving
                ? { scale: leaving === "reclutador" ? 0.92 : 1.06, opacity: 0, filter: "blur(6px)" }
                : { scale: 1, opacity: 1, filter: "blur(0px)" }
            }
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md text-center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/DARKO.png" alt="" className="mx-auto w-24 rounded-full ring-2 ring-hud-cyan/50" />
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-white">
              {es ? "¿Cómo quieres conocerme?" : "How do you want to meet me?"}
            </h2>
            <p className="mt-2 text-muted-foreground">
              {es
                ? "El mismo portafolio, dos formas de verlo. Puedes cambiar cuando quieras."
                : "The same portfolio, two ways to see it. Switch anytime."}
            </p>
            <div className="mt-8 grid gap-3 text-left">
              <button
                type="button"
                onClick={() => pick("explorar")}
                className="group rounded-2xl border border-hud-cyan/40 bg-hud-cyan/10 p-5 transition hover:bg-hud-cyan/20"
              >
                <span className="flex items-center gap-3 text-xl font-bold text-white">
                  <Rocket size={22} className="text-hud-cyan" aria-hidden />
                  {es ? "Explorar Exordia" : "Explore Exordia"}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                  {es
                    ? "Mi universo: cada sistema es una etapa y cada planeta un proyecto, con tour guiado."
                    : "My universe: every system is a stage and every planet a project, with a guided tour."}
                </span>
              </button>
              <button
                type="button"
                onClick={() => pick("reclutador")}
                className="group rounded-2xl border border-white/20 bg-white/[0.04] p-5 transition hover:bg-white/10"
              >
                <span className="flex items-center gap-3 text-xl font-bold text-white">
                  <Briefcase size={22} className="text-white" aria-hidden />
                  {es ? "Vista rápida" : "Quick view"}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                  {es
                    ? "Para reclutadores: proyectos, métricas y contacto en 30 segundos."
                    : "For recruiters: projects, metrics and contact in 30 seconds."}
                </span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
