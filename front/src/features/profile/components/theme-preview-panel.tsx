import {
  BookOpen,
  LayoutDashboard,
  Plus,
  Upload,
  Users,
} from "lucide-react";
import { themeLabels } from "../../../config/themes";
import { cn } from "../../../utils/cn";
import Header from "../../../components/headers/Header";
import ButtonAdd from "../../../components/UI/button-add/button-add";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import StatBlock from "../../../components/UI/stat-block";
import LastParcoursItem from "../../dashboard-admin/components/last-parcours-item";
import type { FormationParcoursSummary } from "../../dashboard-admin/interfaces/parcours-summary";

const currentYear = new Date().getFullYear();
const sampleStartDate = `${currentYear}-01-05`;
const sampleEndDate = `${currentYear}-12-31`;

const sampleFormation: FormationParcoursSummary = {
  id: 1,
  title: "Formation numérique",
  level: "",
  parcours: [
    { id: 1, title: "Découvrir la plateforme", startDate: sampleStartDate, endDate: sampleEndDate, isPublished: true, thumb: null },
    { id: 2, title: "Créer des contenus", startDate: sampleStartDate, endDate: sampleEndDate, isPublished: false, thumb: null },
  ],
};

type Props = {
  /** Thème prévisualisé ; `null` montre le thème actuel. */
  theme: string | null;
};

/** Échantillon de composants de la plateforme pour juger un thème avant de l’ajouter. */
export default function ThemePreviewPanel({ theme }: Readonly<Props>) {
  return (
    <section
      aria-label="Aperçu du thème"
      data-theme={theme ?? undefined}
      className="pointer-events-auto flex max-h-[calc(100dvh-3rem)] w-full max-w-3xl flex-col gap-4 overflow-y-auto rounded-2xl border border-base-300 bg-base-100 p-5 text-base-content shadow-2xl"
    >
      <div>
        <h3 className="text-lg font-bold">
          {theme ? `Aperçu : ${themeLabels[theme] ?? theme}` : "Aperçu du thème actuel"}
        </h3>
        {/* Masquée mais conservée : la hauteur de l’aperçu ne change pas d’un thème à l’autre. */}
        <p
          className={cn(
            "mt-1 truncate text-sm text-base-content/60",
            theme && "invisible",
          )}
        >
          Choisissez « Prévisualiser » sur un thème pour le voir ici.
        </p>
      </div>

      {/* Les exemples réagissent au survol, mais un clic ne doit ni naviguer ni agir. */}
      <div
        className="flex flex-col gap-4"
        onClickCapture={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        <Header
          title="Tableau de bord"
          description="Retrouvez vos formations et vos parcours."
          icon={LayoutDashboard}
          sticky={false}
          keepActionsInPage
        >
          <button type="button" className="btn btn-secondary btn-sm">
            <Upload className="size-4" aria-hidden="true" />
            Importer
          </button>
          <ButtonAdd small label="Créer un parcours" icon={<Plus className="size-4" />} />
        </Header>

        <div className="grid grid-cols-2 gap-3">
          <StatBlock label="Apprenants" value={128} icon={<Users className="size-5" />} />
          <StatBlock label="Parcours" value={12} icon={<BookOpen className="size-5" />} />
        </div>

        <LastParcoursItem formation={sampleFormation} fullWidth disableHoverScale />

        <EmptyStatePlaceholder
          compact
          title="Aucune ressource"
          description="Les ressources ajoutées apparaîtront ici."
        />
      </div>
    </section>
  );
}
