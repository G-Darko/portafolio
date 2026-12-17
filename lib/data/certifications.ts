import type { Locale } from "@/lib/store/useLocaleStore";
import { formatPeriodPart } from "@/lib/data/api";
import { profileSnapshot } from "@/lib/data/snapshot";

/** Certifications come from the API snapshot (Credly badges + manual entries); nothing is hardcoded here. */
export interface Certification {
  id: string;
  name: string;
  issuer: string;
  date: string;
  url?: string;
  emblem: string;
  color: string;
}

/** CONOCER's registry portal is offline, so that credential stays unlinked. */
function isPublicCredentialUrl(url?: string): url is string {
  if (!url) return false;
  try {
    const host = new URL(url).host;
    return host !== "conocer.gob.mx" && !host.endsWith(".conocer.gob.mx");
  } catch {
    return false;
  }
}

const initials = (text: string) =>
  text
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

export function getCertifications(locale: Locale): Certification[] {
  return [...profileSnapshot.certifications]
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
    .map((c) => ({
      id: c.id,
      name: c.name,
      issuer: c.issuer,
      // yearOnly (flag del API): la certificación muestra solo el año, sin mes.
      date: c.yearOnly ? c.issuedAt.slice(0, 4) : formatPeriodPart(c.issuedAt, locale),
      url: isPublicCredentialUrl(c.url) ? c.url : undefined,
      emblem: c.emblem ?? initials(c.issuer),
      color: c.color ?? "var(--hud-cyan)",
    }));
}
