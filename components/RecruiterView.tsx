"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Mail } from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { getCvContent } from "@/lib/data/cv";
import { missions } from "@/lib/data/missions";
import { getMissionCopy, getSubMissionCopy } from "@/lib/i18n/missionContent";
import { CONTACT_EMAIL, GITHUB_URL, LINKEDIN_URL } from "@/lib/data/profile";


const FEATURED = ["duplica", "skool", "black-sync"];


function ContactRow({ es, cv, locale, className = "" }: { es: boolean; cv: ReturnType<typeof getCvContent>; locale: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  const downloadPdf = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const [{ pdf }, { CvPdfDocument }] = await Promise.all([import("@react-pdf/renderer"), import("./cv/CvPdfDocument")]);
      const blob = await pdf(<CvPdfDocument content={cv} />).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `CV-Gael-Uribe-${locale}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      window.location.href = "/cv";
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-hud-cyan px-5 py-2.5 font-mono text-sm font-bold text-[#0b1020] transition hover:brightness-110">
        <Mail size={16} aria-hidden />
        {CONTACT_EMAIL}
      </a>
      <button type="button" onClick={downloadPdf} disabled={busy} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 px-5 py-2.5 font-mono text-sm font-bold text-white transition hover:bg-white/10 disabled:opacity-60">
        <Download size={16} aria-hidden />
        {busy ? (es ? "Generando PDF" : "Generating PDF") : es ? "Descargar CV" : "Download CV"}
      </button>
      <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-full border border-white/30 px-5 py-2.5 font-mono text-sm font-bold text-white transition hover:bg-white/10">
        LinkedIn
      </a>
      <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-full border border-white/30 px-5 py-2.5 font-mono text-sm font-bold text-white transition hover:bg-white/10">
        GitHub
      </a>
    </div>
  );
}

/** Recruiter mode: the same information as Exordia, flat and scannable
    in 30 seconds. Shareable at /reclutador for applications. */
export default function RecruiterView() {
  const { locale } = useTranslation();
  const es = locale !== "en";
  const cv = getCvContent(locale);
  const projects = missions
    .flatMap((m) => m.subMissions.map((p) => ({ mission: m, project: p })))
    .filter(({ project }) => FEATURED.includes(project.slug ?? ""));

  return (
    <div className="min-h-dvh bg-[#05070d] text-foreground">
      <div className="mx-auto w-full max-w-3xl px-5 py-8 md:py-12">
        <div className="flex items-center justify-between">
          <Link href="/" onClick={() => { try { localStorage.setItem("gdarko-mode", "explorar"); } catch {} }} className="inline-flex items-center gap-2 font-mono text-sm text-hud-cyan hover:underline">
            <ArrowLeft size={16} aria-hidden />
            {es ? "Ver Exordia" : "See Exordia"}
          </Link>
          <span className="inline-flex items-center gap-2 rounded-full border border-hud-border/60 px-3 py-1 font-mono text-[11px] tracking-wide text-hud-cyan uppercase">
            <span className="size-1.5 rounded-full bg-hud-green shadow-[0_0_8px_var(--hud-green)]" />
            {cv.ui.available}
          </span>
        </div>

        <header className="mt-10 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/DARKO.png" alt="Gael Uribe" className="size-24 rounded-full object-cover ring-2 ring-hud-cyan/50" />
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-white">{cv.legalName}</h1>
            <p className="mt-1 text-lg text-hud-cyan">{cv.headline}</p>
            <p className="mt-1 font-mono text-sm text-muted-foreground">{cv.location}</p>
          </div>
        </header>

        <p className="mt-6 text-lg leading-relaxed text-white/90">{cv.summary}</p>

        <ContactRow es={es} cv={cv} locale={locale} className="mt-6" />

        <section className="mt-12">
          <h2 className="font-mono text-sm font-bold tracking-[0.25em] text-hud-cyan uppercase">
            {es ? "Proyectos en producción" : "Projects in production"}
          </h2>
          <div className="mt-4 space-y-4">
            {projects.map(({ mission, project }) => {
              const copy = getSubMissionCopy(locale, project);
              return (
                <article key={project.id} className="rounded-2xl border border-hud-border/60 bg-white/[0.03] p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-2xl font-bold text-white">{copy.title}</h3>
                    <span className="font-mono text-sm text-muted-foreground">{getMissionCopy(locale, mission).title}</span>
                  </div>
                  <p className="mt-2 leading-relaxed text-white/85">{copy.description}</p>
                  {project.metrics && (
                    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {project.metrics.map((m) => (
                        <div key={m.value} className="rounded-xl bg-hud-cyan/10 px-3 py-2.5 text-center">
                          <p className="font-mono text-xl font-bold text-white">{m.value}</p>
                          <p className="font-mono text-[11px] tracking-wide text-hud-cyan uppercase">{es ? m.label.es : m.label.en}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {project.techStack.map((tech) => (
                      <span key={tech} className="rounded-full border border-hud-border/60 px-2.5 py-1 font-mono text-xs text-muted-foreground">
                        {tech}
                      </span>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="font-mono text-sm font-bold tracking-[0.25em] text-hud-cyan uppercase">
            {cv.titles.experience}
          </h2>
          <div className="mt-4 space-y-6">
            {cv.roles.map((role) => (
              <div key={role.org + role.period} className="border-l-2 border-hud-cyan/40 pl-4">
                <p className="text-lg font-bold text-white">
                  {role.title}, {role.org}
                </p>
                <p className="font-mono text-sm text-muted-foreground">{role.period}</p>
                <ul className="mt-2 space-y-1.5">
                  {role.bullets.map((b) => (
                    <li key={b.label} className="leading-relaxed text-white/85">
                      <span className="font-bold text-white">{b.label || (role.org.includes("Aerial") ? "WMS" : role.org.includes("Freelance") ? (es ? "Despacho contable" : "Accounting firm") : "")}:</span> {b.text}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12 grid gap-8 sm:grid-cols-2">
          <div>
            <h2 className="font-mono text-sm font-bold tracking-[0.25em] text-hud-cyan uppercase">
              {cv.titles.skills}
            </h2>
            <div className="mt-4 space-y-3">
              {cv.skillGroups.map((g) => (
                <p key={g.label} className="leading-relaxed text-white/85">
                  <span className="font-bold text-white">{g.label}:</span> {g.items.join(", ")}
                </p>
              ))}
            </div>
          </div>
          <div>
            <h2 className="font-mono text-sm font-bold tracking-[0.25em] text-hud-cyan uppercase">
              {cv.titles.education}
            </h2>
            <div className="mt-4 space-y-3">
              {cv.education.map((e) => (
                <p key={e.title} className="leading-relaxed text-white/85">
                  <span className="font-bold text-white">{e.title}</span>
                  <br />
                  {e.org}, {e.period}
                </p>
              ))}
              <p className="leading-relaxed text-white/85">{cv.languages.join(" / ")}</p>
            </div>
          </div>
        </section>

        <footer className="mt-14 border-t border-hud-border/50 pt-8">
          <h2 className="text-center font-mono text-sm font-bold tracking-[0.25em] text-hud-cyan uppercase">
            {es ? "Contacto" : "Contact"}
          </h2>
          <ContactRow es={es} cv={cv} locale={locale} className="mt-4 justify-center" />
          <p className="mt-8 text-center text-muted-foreground">
            {es ? "¿Quieres la versión divertida?" : "Want the fun version?"}{" "}
            <Link href="/" onClick={() => { try { localStorage.setItem("gdarko-mode", "explorar"); } catch {} }} className="font-bold text-hud-cyan hover:underline">
              {es ? "Entra a Exordia" : "Enter Exordia"}
            </Link>
          </p>
        </footer>
      </div>
    </div>
  );
}
