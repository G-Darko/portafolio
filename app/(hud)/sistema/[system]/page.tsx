import { buildMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import { listSystemParams } from "@/lib/nyxheim/routes";
import { getSystemBySlug } from "@/lib/nyxheim/systems";

type PageProps = {
  params: Promise<{ system: string }>;
};

/**
 * System routes of the Exordia universe (`/sistema/black-sheep-labs`,
 * `/sistema/ni-tan-tan`, `/sistema/genesis`): the shell lives in
 * (hud)/layout and the camera flies into the system from the URL.
 * These pages only validate + set metadata, like the panel routes.
 */
export function generateStaticParams() {
  return listSystemParams();
}

const DESCRIPTIONS: Record<string, string> = {
  "black-sheep-labs":
    "Sistema Black Sheep Labs en Exordia: Duplica, Skool, KRKN, Black Sync y los productos que Gael Uribe construye en el lab.",
  "ni-tan-tan":
    "Sistema Ni Tan Tan Studios en Exordia: el estudio de videojuegos de Gael Uribe con Luis Gasca y Alfredo Jones, su landing, Number Rush y Última Emisión.",
  genesis:
    "Sistema Génesis en Exordia: la trayectoria de estudio de Gael Uribe, Aerial Depot, YIZA, LEAMSI y los proyectos de CECyTEM y UPVM.",
};

export async function generateMetadata({ params }: PageProps) {
  const { system } = await params;
  const found = getSystemBySlug(system);
  if (!found) return buildMetadata({ title: system, path: `sistema/${system}` });
  return buildMetadata({
    title: found.name.es,
    description: DESCRIPTIONS[system],
    path: `sistema/${system}`,
  });
}

export default async function SystemPage({ params }: PageProps) {
  const { system } = await params;
  if (!getSystemBySlug(system)) {
    notFound();
  }
  return null;
}
