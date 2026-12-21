import { buildMetadata } from "@/lib/seo";
import RecruiterView from "@/components/RecruiterView";

export const metadata = buildMetadata({
  path: "reclutador",
  title: "Gael Uribe, Full-Stack Developer",
  description:
    "Vista rápida para reclutadores: proyectos en producción, métricas, experiencia y contacto de Gael Uribe.",
});

export default function RecruiterPage() {
  return <RecruiterView />;
}
