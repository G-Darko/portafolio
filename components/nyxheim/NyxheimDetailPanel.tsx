"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight, Copy, Check, ExternalLink, X, Phone, Flame, GitPullRequest, FolderGit2, Users } from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { getMissionCopy, getSubMissionCopy } from "@/lib/i18n/missionContent";
import { missions, type SubMission } from "@/lib/data/missions";
import { buildSkills, type Skill } from "@/lib/data/skills";
import { getCertifications } from "@/lib/data/certifications";
import { getCvContent, getContactItems } from "@/lib/data/cv";
import { profileSnapshot } from "@/lib/data/snapshot";
import { CONTACT_EMAIL, CV_PATH, GITHUB_AVATAR_URL } from "@/lib/data/profile";
import {
  NAV_CYCLE,
  NYXHEIM_STATS,
  PROJECT_NAV_CYCLE,
  getBodyProject,
  getProjectBodyBySlug,
  getSiblingProjects,
  type NyxheimBody,
} from "@/lib/nyxheim/bodies";
import { useNyxheimStore, usePrefersReducedMotion } from "@/lib/nyxheim/useNyxheimStore";
import { useNarrowViewport } from "@/lib/nyxheim/useNyxheimSettings";
import { playSuccess } from "@/lib/audio/audio";
import SkillIcon from "@/components/SkillIcon";
import MissionMediaViewer from "@/components/missions/MissionMediaViewer";
import ContactForm from "@/components/hud/ContactForm";
import { ProjectLogo } from "./ProjectLogo";
import { GuiaNotaMovil } from "./GuiaAstronauta";

/** Section that reveals on scroll (opacity-only under reduced motion). */
function Reveal({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <motion.section
      id={id}
      // No opacity gate: sections used to start invisible and fade in
      // after the panel mounted, which read as a flash on open. A small
      // rise keeps the reveal without ever hiding the content.
      initial={{ y: 8 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="scroll-mt-4 space-y-2"
    >
      {children}
    </motion.section>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="flex items-center gap-3 font-mono text-xs font-bold tracking-[0.25em] text-hud-cyan uppercase md:text-sm">
      {children}
      <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-hud-cyan/40 to-transparent" />
    </h3>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-hud-border/70 bg-white/5 px-3 py-1.5 text-sm font-medium text-foreground">
      {children}
    </span>
  );
}

function OutLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="hud-focus-ring inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-hud-border/70 bg-hud-cyan/5 px-3 py-2 text-sm font-medium text-hud-cyan transition-colors hover:bg-hud-cyan/15"
    >
      {children}
      <ExternalLink size={14} aria-hidden />
    </a>
  );
}

/** Real favicon of a service (the `icon` URL from the profile snapshot).
    Falls back to the service initial if the remote icon fails to load. */
function FaviconImg({ src, alt, size = 18 }: { src?: string; alt: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span
        aria-hidden
        className="flex shrink-0 items-center justify-center rounded bg-hud-cyan/15 font-mono text-xs font-bold text-hud-cyan"
        style={{ width: size, height: size }}
      >
        {alt.charAt(0)}
      </span>
    );
  }
  return (
    <Image
      src={src}
      alt=""
      aria-hidden
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      className="shrink-0 rounded-sm"
    />
  );
}

/** Gael's profile photo (GitHub avatar of the login in the snapshot). */
export function AvatarImg({ size = 56 }: { size?: number }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // The GitHub avatar redirect is slow, so the circle never sits empty:
  // an initial over a tinted disc renders immediately, the photo (asked
  // at display size, with priority) fades in over it when it arrives.
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-hud-cyan/40 bg-gradient-to-br from-hud-cyan/25 via-hud-bg to-hud-cyan/5 font-mono text-xl font-bold text-hud-cyan"
      style={{ width: size, height: size }}
    >
      <span aria-hidden>G</span>
      {!failed && (
        <Image
          src={`${GITHUB_AVATAR_URL}?size=${size * 2}`}
          alt={t.nyxheim.avatarAlt}
          width={size}
          height={size}
          priority
          fetchPriority="high"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </span>
  );
}

/** Skill id for a stack chip (match by sprite, then by name). */
function skillIdForStackItem(item: { title: string; sprite?: string }): string | undefined {
  if (item.sprite) {
    const bySprite = buildSkills.find((s) => s.sprite === item.sprite);
    if (bySprite) return bySprite.id;
  }
  return buildSkills.find((s) => s.name.toLowerCase() === item.title.toLowerCase())?.id;
}

/* ── Project panel ─────────────────────────────────────────── */

function ProjectPanel({ body, project }: { body: NyxheimBody; project: SubMission }) {
  const { t, locale } = useTranslation();
  const focus = useNyxheimStore((s) => s.focus);
  const reduced = usePrefersReducedMotion();
  const copy = getSubMissionCopy(locale, project);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollToSection = useCallback(
    (id: string) => {
      const root = scrollRef.current;
      const el = root?.querySelector(`#${id}`);
      if (!el) return;
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    },
    [reduced]
  );

  const idx = PROJECT_NAV_CYCLE.findIndex((b) => b.id === body.id);
  const prev = PROJECT_NAV_CYCLE[(idx - 1 + PROJECT_NAV_CYCLE.length) % PROJECT_NAV_CYCLE.length];
  const next = PROJECT_NAV_CYCLE[(idx + 1) % PROJECT_NAV_CYCLE.length];
  const siblings = getSiblingProjects(body);
  // Sections and their jump chips exist only when the project actually
  // has that content: Number Rush (and the other Ni Tan Tan games) have
  // no media, highlights or links, and an empty heading with a chip
  // pointing at it reads as broken data.
  const hasMedia = Boolean(project.video?.trim()) || (project.images ?? []).some((src) => src.trim());
  const highlights = (project.highlights?.[locale] ?? []).filter((h) => h.trim());
  const stackItems = project.stack.filter((item) => item.title.trim());
  const links = (
    [
      { href: project.liveUrl, label: t.missionsUI.live },
      { href: project.repoUrl, label: t.missionsUI.repo },
      { href: project.appStoreUrl, label: t.missionsUI.appStore },
      { href: project.playStoreUrl, label: t.missionsUI.playStore },
      { href: project.tenantUrl, label: t.missionsUI.tenant },
    ] as { href?: string; label: string }[]
  ).filter((link): link is { href: string; label: string } => Boolean(link.href?.trim()));
  const hasSummary = Boolean(
    copy.description?.trim() ||
      copy.period ||
      project.ratings?.ios !== undefined ||
      project.ratings?.android !== undefined ||
      project.parentSlug !== undefined
  );
  const jumpChips = [
    hasMedia && { id: "nyx-media", label: t.nyxheim.media },
    highlights.length > 0 && { id: "nyx-highlights", label: t.nyxheim.highlights },
    stackItems.length > 0 && { id: "nyx-stack", label: t.nyxheim.stack },
    links.length > 0 && { id: "nyx-links", label: t.nyxheim.links },
  ].filter((chip): chip is { id: string; label: string } => Boolean(chip));
  // White-label child of another project (presence of parentSlug):
  // today Zermat, child of Duplica. The chip text is generic.
  const isWhiteLabel = project.parentSlug !== undefined;

  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto p-4 pb-16 md:p-5">
      {jumpChips.length > 0 && (
      <div className="flex flex-wrap gap-2">
        {jumpChips.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => scrollToSection(s.id)}
            className="hud-focus-ring rounded-full border border-hud-border/60 px-3 py-1.5 font-mono text-xs text-muted-foreground transition-colors hover:border-hud-cyan/50 hover:text-hud-cyan"
          >
            {s.label}
          </button>
        ))}
      </div>
      )}

      <div className={`${jumpChips.length > 0 ? "mt-4" : ""} space-y-5`}>
        {hasMedia && (
          <Reveal id="nyx-media">
            <MissionMediaViewer
              images={(project.images ?? []).filter((src) => src.trim())}
              video={project.video?.trim() ? project.video : undefined}
              title={copy.title}
            />
          </Reveal>
        )}

        {project.metrics && project.metrics.length > 0 && (
          <Reveal>
            <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-hud-border/70 bg-gradient-to-br from-hud-cyan/10 via-hud-bg/70 to-transparent sm:grid-cols-4">
              {project.metrics.map((m, i) => (
                <div key={m.value + m.label.es} className={`px-4 py-3 ${i % 2 === 1 ? "border-l border-hud-border/50" : ""} ${i >= 2 ? "border-t border-hud-border/50 sm:border-t-0" : ""} ${i > 0 ? "sm:border-l sm:border-hud-border/50" : ""}`}>
                  <p className="font-mono text-2xl font-bold tracking-tight text-white">{m.value}</p>
                  <p className="mt-0.5 font-mono text-[11px] tracking-wide text-hud-cyan uppercase">{locale === "en" ? m.label.en : m.label.es}</p>
                </div>
              ))}
            </div>
          </Reveal>
        )}

        {hasSummary && (
        <Reveal>
          <SectionTitle>{t.nyxheim.summary}</SectionTitle>
          {copy.description?.trim() && (
            <p className="text-base leading-relaxed text-pretty text-muted-foreground">
              {copy.description}
            </p>
          )}
          {copy.period && (
            <p className="font-mono text-sm text-muted-foreground">{copy.period}</p>
          )}
          {project.ratings && (project.ratings.ios !== undefined || project.ratings.android !== undefined) && (
            <p className="flex flex-wrap gap-2">
              {project.ratings.ios !== undefined && (
                <Chip>★ {project.ratings.ios.toFixed(1)} App Store</Chip>
              )}
              {project.ratings.android !== undefined && (
                <Chip>★ {project.ratings.android.toFixed(1)} Google Play</Chip>
              )}
            </p>
          )}
          {isWhiteLabel && (
            <p>
              <Chip>{t.nyxheim.whiteLabel}</Chip>
            </p>
          )}
        </Reveal>
        )}

        {highlights.length > 0 && (
          <Reveal id="nyx-highlights">
            <SectionTitle>{t.nyxheim.highlights}</SectionTitle>
            <ul className="space-y-2">
              {highlights.map((h, i) => (
                <li key={i} className="flex gap-2 text-base leading-relaxed text-pretty text-foreground">
                  <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-hud-cyan" />
                  {h}
                </li>
              ))}
            </ul>
          </Reveal>
        )}

        {stackItems.length > 0 && (
        <Reveal id="nyx-stack">
          <SectionTitle>{t.nyxheim.stack}</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {stackItems.map((item, i) => {
              const skillId = skillIdForStackItem(item);
              const chip = (
                <>
                  <SkillIcon skill={{ icon: item.icon, sprite: item.sprite, uiIcon: undefined }} size={16} />
                  {item.title}
                </>
              );
              // A technology is a destination: click it and the camera flies
              // to its star in Sinistra (only when it maps to a skill).
              return skillId ? (
                <button
                  key={`${item.title}-${i}`}
                  type="button"
                  onClick={() => useNyxheimStore.getState().focusSkill(skillId)}
                  title={t.nyxheim.goToStar}
                  aria-label={`${item.title} — ${t.nyxheim.goToStar}`}
                  className="hud-focus-ring inline-flex items-center gap-1.5 rounded-full border border-hud-border/70 bg-hud-bg/70 px-2.5 py-1 text-sm text-foreground transition-colors hover:border-hud-cyan/60 hover:bg-hud-cyan/10 hover:text-hud-cyan"
                >
                  {chip}
                </button>
              ) : (
                <Chip key={`${item.title}-${i}`}>{chip}</Chip>
              );
            })}
          </div>
        </Reveal>
        )}

        {links.length > 0 && (
          <Reveal id="nyx-links">
            <SectionTitle>{t.nyxheim.links}</SectionTitle>
            <div className="flex flex-wrap gap-2">
              {links.map((link) => (
                <OutLink key={link.href + link.label} href={link.href}>
                  {link.label}
                </OutLink>
              ))}
            </div>
          </Reveal>
        )}

        {siblings.length > 0 && (
          <Reveal>
            <SectionTitle>{t.nyxheim.alsoInOrbit}</SectionTitle>
            <div className="flex flex-wrap gap-2">
              {siblings.map((s) => {
                const target = getProjectBodyBySlug(s.slug);
                if (!target) return null;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => focus(target.id)}
                    className="hud-focus-ring rounded-full border border-hud-border/60 px-3 py-1.5 text-sm text-foreground transition-colors hover:border-hud-cyan/50 hover:text-hud-cyan"
                  >
                    {getSubMissionCopy(locale, s).title}
                  </button>
                );
              })}
            </div>
          </Reveal>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-hud-border/50 pt-3">
          <button
            type="button"
            onClick={() => prev && focus(prev.id)}
            className="hud-focus-ring inline-flex min-h-11 items-center gap-1 rounded-lg px-2 py-2 font-mono text-sm text-muted-foreground transition-colors hover:text-hud-cyan"
          >
            <ChevronLeft size={16} aria-hidden />
            {t.nyxheim.prevBody}
          </button>
          <button
            type="button"
            onClick={() => next && focus(next.id)}
            className="hud-focus-ring inline-flex min-h-11 items-center gap-1 rounded-lg px-2 py-2 font-mono text-sm text-muted-foreground transition-colors hover:text-hud-cyan"
          >
            {t.nyxheim.nextBody}
            <ChevronRight size={16} aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Skills panel (the constellation) ──────────────────────── */

const SKILL_GROUP_LABEL: Record<string, "frontend" | "backend" | "mobile" | "databases" | "graphics" | "environment"> = {
  frontend: "frontend",
  backend: "backend",
  mobile: "mobile",
  database: "databases",
  graphics: "graphics",
  tools: "environment",
};

function SkillsPanel() {
  const { t } = useTranslation();
  const hoveredSkillId = useNyxheimStore((s) => s.hoveredSkillId);
  const focusedSkillId = useNyxheimStore((s) => s.focusedSkillId);
  const setHoveredSkill = useNyxheimStore((s) => s.setHoveredSkill);
  const focusSkill = useNyxheimStore((s) => s.focusSkill);

  const groups = useMemo(() => {
    const map = new Map<string, Skill[]>();
    for (const skill of buildSkills) {
      const list = map.get(skill.category) ?? [];
      list.push(skill);
      map.set(skill.category, list);
    }
    return [...map.entries()];
  }, []);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-5">
      <div className="space-y-5">
        {groups.map(([category, skills]) => (
          <Reveal key={category}>
            <SectionTitle>{t.skills[SKILL_GROUP_LABEL[category] ?? "environment"]}</SectionTitle>
            <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {skills.map((skill) => (
                <li key={skill.id} className="flex items-stretch gap-1.5">
                  <button
                    type="button"
                    onClick={() => focusSkill(skill.id)}
                    title={t.nyxheim.goToStar}
                    aria-label={`${skill.name}, ${t.nyxheim.goToStar}`}
                    onPointerEnter={() => setHoveredSkill(skill.id)}
                    onPointerLeave={() => setHoveredSkill(null)}
                    onFocus={() => setHoveredSkill(skill.id)}
                    onBlur={() => setHoveredSkill(null)}
                    className={`hud-focus-ring flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-base transition-colors ${
                      hoveredSkillId === skill.id || focusedSkillId === skill.id
                        ? "border-hud-cyan/60 bg-hud-cyan/10 text-foreground"
                        : "border-hud-border/50 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <SkillIcon skill={skill} size={20} />
                    <span className="min-w-0 truncate">{skill.name}</span>
                  </button>
                  {skill.url && (
                    <a
                      href={skill.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${skill.name}, ${t.missionsUI.live}`}
                      title={t.missionsUI.live}
                      className="hud-focus-ring inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-hud-border/50 text-hud-cyan hover:border-hud-cyan/60 hover:bg-hud-cyan/10"
                    >
                      <ExternalLink size={16} aria-hidden />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </div>
  );
}

/* ── Certifications panel ──────────────────────────────────── */

function CertificationsPanel() {
  const { t, locale } = useTranslation();
  const certs = getCertifications(locale);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-5">
      <div className="space-y-3">
        {certs.map((cert) => (
          <Reveal key={cert.id}>
            <div className="flex items-start gap-3 rounded-lg border border-hud-border/60 bg-hud-bg/40 p-3">
              <span
                aria-hidden
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold"
                style={{ backgroundColor: `${cert.color}22`, color: cert.color }}
              >
                {cert.emblem}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-base leading-snug font-medium text-foreground">{cert.name}</p>
                <p className="font-mono text-sm text-muted-foreground">
                  {cert.issuer}
                  {cert.date?.trim() ? ` — ${cert.date}` : ""}
                </p>
                {cert.url && (
                  <a
                    href={cert.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hud-focus-ring mt-1 inline-flex items-center gap-1 font-mono text-sm text-hud-cyan hover:underline"
                  >
                    {t.certifications.link}
                    <ExternalLink size={13} aria-hidden />
                  </a>
                )}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}

/* ── CV panel ──────────────────────────────────────────────── */

function CvPanel() {
  const { t, locale } = useTranslation();
  const cv = getCvContent(locale);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-5">
      <div className="space-y-5">
        <Reveal>
          <SectionTitle>{t.nyxheim.summary}</SectionTitle>
          <p className="text-base leading-relaxed text-pretty text-muted-foreground">{cv.summary}</p>
          <p className="font-mono text-sm text-muted-foreground">{cv.location}</p>
        </Reveal>
        <Reveal>
          <SectionTitle>{cv.titles.experience}</SectionTitle>
          <div className="space-y-4">
            {cv.roles.map((role, i) => (
              <div key={i} className="space-y-1.5">
                <p className="text-base leading-snug font-medium text-foreground">{role.title}</p>
                <p className="font-mono text-sm text-muted-foreground">
                  {role.org}
                  {role.period?.trim() ? ` — ${role.period}` : ""}
                </p>
                <ul className="space-y-1.5">
                  {role.bullets.map((b, j) => (
                    <li key={j} className="flex gap-2 text-base leading-relaxed text-pretty text-muted-foreground">
                      <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-hud-cyan" />
                      <span>
                        {b.label && <strong className="text-foreground">{b.label}: </strong>}
                        {b.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Reveal>
        <Reveal>
          <SectionTitle>{cv.titles.skills}</SectionTitle>
          <div className="space-y-3">
            {cv.skillGroups.map((g) => (
              <div key={g.label}>
                <p className="font-mono text-sm text-hud-cyan">{g.label}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {g.items.map((item) => (
                    <Chip key={item}>{item}</Chip>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Reveal>
        <Reveal>
          <SectionTitle>{cv.titles.education}</SectionTitle>
          <ul className="space-y-1.5">
            {cv.education.map((e) => (
              <li key={e.title} className="text-base text-muted-foreground">
                <span className="text-foreground">{e.title}</span>
                {e.org?.trim() ? ` — ${e.org}` : ""}
                {e.period?.trim() ? ` (${e.period})` : ""}
              </li>
            ))}
          </ul>
          <p className="mt-2 font-mono text-sm text-muted-foreground">{cv.languages.join(" / ")}</p>
        </Reveal>
        <Link
          href={CV_PATH}
          className="hud-focus-ring inline-flex min-h-11 items-center gap-2 rounded-lg border border-hud-cyan/40 bg-hud-cyan/10 px-4 py-2.5 text-base font-medium text-hud-cyan transition-colors hover:bg-hud-cyan/20"
        >
          {t.nyxheim.viewCv}
          <ExternalLink size={16} aria-hidden />
        </Link>
      </div>
    </div>
  );
}

/* ── Profile panel (Nyxheim station only — the sun does nothing) ── */


interface GitData {
  login: string;
  since?: string;
  totalContributions: number;
  currentStreak: { length: number };
  longestStreak: { length: number };
  stars: number;
  commits: number;
  prs: number;
  repos: number;
  followers: number;
  byYear: { year: number; contributions: number }[];
  commitsByLanguage: { name: string; color: string; value: number }[];
}

/** Git history, same numbers as the GitHub README cards, from /api/git. */
function GitSection() {
  const { locale } = useTranslation();
  const [git, setGit] = useState<GitData | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("https://api.g-darko.dev/api/git")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (alive && d) setGit(d as GitData); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!git) return null;
  const es = locale !== "en";
  const stats = [
    { icon: Flame, value: String(git.currentStreak.length), label: es ? "días de racha" : "day streak" },
    { icon: Flame, value: String(git.longestStreak.length), label: es ? "racha más larga" : "longest streak" },
    { icon: FolderGit2, value: String(git.repos), label: es ? "repos" : "repos" },
    { icon: GitPullRequest, value: String(git.prs), label: "PRs" },
    { icon: Users, value: String(git.followers), label: es ? "seguidores" : "followers" },
    { icon: GitPullRequest, value: git.commits.toLocaleString(), label: "commits" },
  ];
  const maxYear = Math.max(...git.byYear.map((y) => y.contributions), 1);
  const totalLang = git.commitsByLanguage.reduce((a, l) => a + l.value, 0) || 1;
  return (
    <Reveal>
      <SectionTitle>{es ? "Historia de Git" : "Git history"}</SectionTitle>
      <div className="overflow-hidden rounded-2xl border border-hud-border/70 bg-gradient-to-br from-hud-cyan/10 via-hud-bg/70 to-transparent px-4 py-3">
        <p className="font-mono text-3xl font-bold tracking-tight text-white">{git.totalContributions.toLocaleString()}</p>
        <p className="font-mono text-[11px] tracking-wide text-hud-cyan uppercase">{es ? "contribuciones en GitHub" : "GitHub contributions"}</p>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {stats.map(({ icon: Icon, value, label }) => (
          <div key={label} className="rounded-xl border border-hud-border/60 bg-hud-bg/60 px-2 py-2.5 text-center">
            <Icon size={15} className="mx-auto text-hud-cyan" aria-hidden />
            <p className="mt-1 font-mono text-lg leading-none font-bold text-white">{value}</p>
            <p className="mt-1 text-[11px] leading-tight text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 space-y-1.5">
        {git.byYear.map((y) => (
          <div key={y.year} className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <span className="w-10">{y.year}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-hud-border/40">
              <div className="h-full rounded-full bg-hud-cyan/80" style={{ width: `${(y.contributions / maxYear) * 100}%` }} />
            </div>
            <span className="w-12 text-right">{y.contributions.toLocaleString()}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex h-2.5 overflow-hidden rounded-full">
        {git.commitsByLanguage.slice(0, 6).map((l) => (
          <div key={l.name} style={{ width: `${(l.value / totalLang) * 100}%`, backgroundColor: l.color }} title={l.name} />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
        {git.commitsByLanguage.slice(0, 4).map((l) => (
          <span key={l.name} className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
            <span className="size-2 rounded-full" style={{ backgroundColor: l.color }} />
            {l.name}
          </span>
        ))}
      </div>
    </Reveal>
  );
}

function ProfilePanel() {
  const { t, locale } = useTranslation();
  const focus = useNyxheimStore((s) => s.focus);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-5">
      <div className="space-y-5">
        <Reveal>
          <div className="flex items-center gap-3">
            <AvatarImg size={56} />
            <div className="min-w-0">
              <p className="truncate text-lg leading-snug font-bold text-foreground">{t.profile.name}</p>
              <p className="font-mono text-sm text-hud-cyan">{t.profile.role}</p>
              <p className="mt-1.5 inline-flex items-center gap-2 rounded border border-hud-border/60 bg-hud-bg/60 px-2.5 py-1 font-mono text-[11px] tracking-[0.12em] text-hud-cyan uppercase">
                <span className="size-1.5 rounded-full bg-hud-green shadow-[0_0_8px_var(--hud-green)]" />
                {t.nyxheim.openToWork}
              </p>
            </div>
          </div>
        </Reveal>
        <Reveal>
          <SectionTitle>{t.nyxheim.summary}</SectionTitle>
          <p className="text-base leading-relaxed text-pretty text-muted-foreground">{t.profile.about}</p>
          <p className="font-mono text-sm text-muted-foreground">
            {t.nyxheim.location} — {t.nyxheim.coordinates}
          </p>
        </Reveal>
        <Reveal>
          <SectionTitle>{t.nyxheim.experience}</SectionTitle>
          <ul className="space-y-2">
            {missions.map((mission) => {
              const copy = getMissionCopy(locale, mission);
              return (
                <li key={mission.id} className="text-base text-muted-foreground">
                  <span className="text-foreground">{copy.title}</span>
                  {copy.role ? ` — ${copy.role}` : ""}
                  {/* No period in the data (Ni Tan Tan Studios): no empty
                      parentheses, and no invented dates. */}
                  {copy.period?.trim() ? ` (${copy.period})` : ""}
                </li>
              );
            })}
          </ul>
        </Reveal>
        <GitSection />
        <Reveal>
          <SectionTitle>{t.nyxheim.links}</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {profileSnapshot.socials.map((s) => (
              <a
                key={s.id}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hud-focus-ring inline-flex min-h-10 items-center gap-2 rounded-lg border border-hud-border/70 bg-hud-cyan/5 px-3 py-2 text-sm font-medium text-hud-cyan transition-colors hover:bg-hud-cyan/15"
              >
                <FaviconImg src={s.icon} alt={s.title} />
                {s.title}
              </a>
            ))}
          </div>
        </Reveal>
        <button
          type="button"
          onClick={() => focus("contacto")}
          className="hud-focus-ring inline-flex min-h-11 items-center rounded-lg border border-hud-cyan/40 bg-hud-cyan/10 px-4 py-2.5 text-base font-medium text-hud-cyan transition-colors hover:bg-hud-cyan/20"
        >
          {t.header.contact}
        </button>
      </div>
    </div>
  );
}

/* ── Contact panel ─────────────────────────────────────────── */

function ContactPanel() {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const items = getContactItems();

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      playSuccess();
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable: the mailto link below still works.
    }
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-5">
      <div className="space-y-5">
        <Reveal>
          <p className="text-base leading-relaxed text-pretty text-muted-foreground">{t.contact.desc}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="hud-focus-ring inline-flex min-h-11 items-center rounded-lg border border-hud-cyan/40 bg-hud-cyan/10 px-4 py-2.5 text-base font-medium break-all text-hud-cyan transition-colors hover:bg-hud-cyan/20"
            >
              {CONTACT_EMAIL}
            </a>
            <button
              type="button"
              onClick={copyEmail}
              className="hud-focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-hud-border/70 px-3 py-2.5 text-sm text-foreground transition-colors hover:border-hud-cyan/50"
            >
              {copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
              {copied ? t.nyxheim.copied : t.nyxheim.copyEmail}
            </button>
          </div>
        </Reveal>
        <Reveal>
          <SectionTitle>{t.contact.channels}</SectionTitle>
          <ul className="space-y-2">
            {/* No "Portafolio" (it links to this same site) and no email
                entry: the address is already the mailto button above. */}
            {profileSnapshot.socials
              .filter((s) => s.id !== "portfolio" && s.id !== "email")
              .map((s) => (
              <li key={s.id}>
                <a
                  href={s.url}
                  target={s.url.startsWith("http") ? "_blank" : undefined}
                  rel={s.url.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="hud-focus-ring inline-flex items-center gap-2.5 rounded-lg border border-hud-border/60 bg-hud-bg/40 px-3 py-2 text-base text-foreground transition-colors hover:border-hud-cyan/50 hover:text-hud-cyan"
                >
                  <FaviconImg src={s.icon} alt={s.title} size={20} />
                  <span className="min-w-0 truncate">{s.label ?? s.title}</span>
                </a>
              </li>
            ))}
            {items
              .filter((item) => item.kind === "phone")
              .map((item) => (
                <li key={item.kind}>
                  <a
                    href={item.href}
                    className="hud-focus-ring inline-flex items-center gap-2.5 rounded-lg border border-hud-border/60 bg-hud-bg/40 px-3 py-2 font-mono text-base text-muted-foreground transition-colors hover:border-hud-cyan/50 hover:text-hud-cyan"
                  >
                    <Phone size={18} aria-hidden className="shrink-0" />
                    <span className="min-w-0 truncate">{item.label}</span>
                  </a>
                </li>
              ))}
          </ul>
        </Reveal>
        <Reveal>
          <SectionTitle>{t.contact.send}</SectionTitle>
          <ContactForm />
        </Reveal>
      </div>
    </div>
  );
}

/* ── Erebo panel (the black hole at the edge of Exordia) ─────── */

function EreboPanel() {
  const { t } = useTranslation();
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-5">
      <div className="space-y-5">
        <Reveal>
          <p className="text-base leading-relaxed text-pretty text-muted-foreground">{t.nyxheim.ereboAbout}</p>
        </Reveal>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("gdarko:open-era-dial"))}
            className="hud-focus-ring inline-flex min-h-11 items-center rounded-lg bg-[#ffb347]/90 px-4 py-2.5 text-base font-bold text-black transition-colors hover:bg-[#ffb347]"
          >
            {t.eras.title}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Panel shell ───────────────────────────────────────────── */

export function NyxheimDetailPanel({ body }: { body: NyxheimBody }) {
  const { t, locale } = useTranslation();
  const goOverview = useNyxheimStore((s) => s.goOverview);
  const focus = useNyxheimStore((s) => s.focus);
  const closeRef = useRef<HTMLButtonElement>(null);
  const narrow = useNarrowViewport();

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    return () => {
      if (previous && document.contains(previous) && previous.getClientRects().length > 0) {
        previous.focus();
      } else {
        document.getElementById("exordia-welcome-toggle")?.focus();
      }
    };
  }, [body.id]);

  const { title, subtitle } = (() => {
    const project = getBodyProject(body);
    if (project) {
      const copy = getSubMissionCopy(locale, project);
      return { title: copy.title, subtitle: copy.tagline };
    }
    switch (body.kind) {
      case "station":
        // Nyxheim is the station: Gael's profile, living in the system.
        // (The sun does nothing: it is not a destination and never opens a panel.)
        return { title: t.nyxheim.base, subtitle: t.nyxheim.station };
      case "certs":
        return { title: t.header.certifications, subtitle: t.nyxheim.certsLead };
      case "cv":
        return { title: "CV", subtitle: t.profile.name };
      case "contact":
        return { title: t.header.contact, subtitle: t.contact.channels };
      case "constellation":
        return { title: t.nyxheim.sinistra, subtitle: `${NYXHEIM_STATS.skills} ${t.nyxheim.technologies}` };
      case "blackhole":
        return { title: t.nyxheim.erebo, subtitle: t.nyxheim.ereboRole };
      default:
        return { title: body.id, subtitle: "" };
    }
  })();

  const content = (() => {
    const project = getBodyProject(body);
    if (project) return <ProjectPanel body={body} project={project} />;
    switch (body.kind) {
      case "station":
        return <ProfilePanel />;
      case "certs":
        return <CertificationsPanel />;
      case "cv":
        return <CvPanel />;
      case "contact":
        return <ContactPanel />;
      case "constellation":
        return <SkillsPanel />;
      case "blackhole":
        return <EreboPanel />;
      default:
        return null;
    }
  })();

  // Footer arrows walk the full cycle (every body except the sun), so
  // the school projects and CPMX are reachable instead of being skipped.
  // Both arrows wrap: from Nyxheim, "previous" goes back to Erebo.
  const navIdx = NAV_CYCLE.findIndex((b) => b.id === body.id);
  const navPrev = navIdx >= 0 ? NAV_CYCLE[(navIdx - 1 + NAV_CYCLE.length) % NAV_CYCLE.length] : undefined;
  const navNext = navIdx >= 0 ? NAV_CYCLE[(navIdx + 1) % NAV_CYCLE.length] : undefined;

  return (
    <motion.aside
      // Same entry and exit, from the edge the panel lives on: the right
      // on desktop, the bottom sheet edge on a phone.
      initial={narrow ? { opacity: 0, y: 24 } : { opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={narrow ? { opacity: 0, y: 24 } : { opacity: 0, x: 24 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      role="dialog"
      aria-modal={narrow}
      aria-labelledby="nyx-panel-title"
      // Below the top bar at every width: on a phone the bar wraps to two
      // rows (safe area + title row + section row), so the sheet height
      // is capped to leave it clear; on desktop the bar can also wrap
      // until xl, hence the taller offset before that. z-10 keeps the
      // bar (z-20) above the panel even mid-transition.
      className="pointer-events-auto absolute z-10 flex flex-col overflow-hidden rounded-2xl border border-hud-border/80 bg-hud-bg shadow-[0_0_40px_oklch(0.65_0.18_255/0.18)] max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[min(calc(55dvh+2.75rem),calc(100dvh-8.75rem))] max-md:rounded-b-none max-md:[padding-bottom:env(safe-area-inset-bottom)] md:top-[calc(max(0.75rem,env(safe-area-inset-top))+6.5rem)] md:right-4 md:bottom-24 md:w-[min(30rem,44vw)] xl:top-[calc(max(0.75rem,env(safe-area-inset-top))+4rem)]"
      style={{
        boxShadow: `0 0 48px ${body.color}30, 0 0 40px oklch(0.65 0.18 255 / 0.15)`,
        // Fully opaque base: a translucent panel let the bright canvas
        // show through while fading, which read as a flash on open/close.
        background: `radial-gradient(120% 320px at 50% -60px, ${body.color}38, transparent 70%), linear-gradient(180deg, ${body.color}12, transparent 260px), oklch(0.15 0.02 260)`,
      }}
    >
      {/* Orbit accent: the panel is part of the world — its top edge glows
          with the focused body's own color. */}
      <div
        aria-hidden
        className="h-1 w-full shrink-0"
        style={{
          background: `linear-gradient(90deg, transparent, ${body.color} 35%, ${body.color} 65%, transparent)`,
        }}
      />
      {/* Bottom-sheet grab handle, mobile only. */}
      <div aria-hidden className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-hud-border md:hidden" />
      <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* Shared element: the dock chip flies here. */}
          <motion.span
            layoutId={`nyx-chip-${body.id}`}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-mono text-base font-bold ring-1 ring-white/15"
            style={{ backgroundColor: `${body.color}22`, color: body.color }}
          >
            {body.projectSlug ? (
              <ProjectLogo slug={body.projectSlug} label={title} color={body.color} size={40} />
            ) : (
              title.charAt(0)
            )}
          </motion.span>
          <div className="min-w-0">
            <span className="block font-mono text-xs tracking-[0.2em] text-hud-cyan uppercase">
              {t.nyxheim.systemName}
            </span>
            <h2 id="nyx-panel-title" className="truncate text-xl leading-tight font-bold tracking-tight text-white">
              {title}
            </h2>
            {subtitle && (
              <p className="font-mono text-sm leading-snug text-pretty text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={goOverview}
          className="hud-focus-ring flex h-11 w-11 shrink-0 items-center justify-center rounded font-mono text-sm text-muted-foreground transition-colors hover:bg-hud-cyan/10 hover:text-hud-red"
          aria-label={t.nyxheim.close}
        >
          <X size={16} aria-hidden />
        </button>
      </div>

      <GuiaNotaMovil bodyId={body.id} />
      {content}

      <div aria-hidden className="h-2 shrink-0 bg-hud-bg/95" />
      <div className="relative z-10 flex shrink-0 items-center justify-between gap-2 border-t border-hud-border/50 bg-hud-bg/95 px-3 py-2">
        <button
          type="button"
          onClick={() => goOverview()}
          className="hud-focus-ring min-h-10 rounded-lg px-2 py-2 font-mono text-sm text-muted-foreground transition-colors hover:text-hud-cyan"
        >
          {t.nyxheim.backToOverview}
        </button>
        <div className="flex gap-1">
          {navPrev && (
            <button
              type="button"
              onClick={() => focus(navPrev.id)}
              aria-label={t.nyxheim.prevBody}
              className="hud-focus-ring flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-hud-cyan/10 hover:text-hud-cyan"
            >
              <ChevronLeft size={16} aria-hidden />
            </button>
          )}
          {navNext && (
            <button
              type="button"
              onClick={() => focus(navNext.id)}
              aria-label={t.nyxheim.nextBody}
              className="hud-focus-ring flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-hud-cyan/10 hover:text-hud-cyan"
            >
              <ChevronRight size={16} aria-hidden />
            </button>
          )}
        </div>
      </div>
    </motion.aside>
  );
}
