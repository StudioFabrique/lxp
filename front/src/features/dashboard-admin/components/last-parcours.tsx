import { useContext, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { MoveUpRight } from "lucide-react";
import type { FormationParcoursSummary } from "../interfaces/parcours-summary";
import LastParcoursItem from "./last-parcours-item";
import QuickActions from "./quick-actions";
import FormationModal from "../../formation/components/FormationModal";
import PermissionGuard from "../../../components/guards/PermissionGuard";
import { AuthContext } from "../../../store/AuthProvider";
import { isTeacherUser } from "../../../utils/helpers/user-role";
import ParcoursCreationModal from "../../parcours/components/create/ParcoursCreationModal";
import { cn } from "../../../utils/cn";
import { formatNumber } from "../../../utils/helpers/format-number";

const PARCOURS_PER_CARD = 2;

type LastParcoursProps = {
  parcours: FormationParcoursSummary[];
  isLoading: boolean;
  showQuickActions?: boolean;
  /** La checklist « Bien démarrer » occupe le haut de la page : la carte vide réduit sa hauteur minimale d'autant, pour ne pas dépasser l'écran. */
  hasOnboarding?: boolean;
};

export default function LastParcours({
  parcours,
  isLoading,
  showQuickActions = true,
  hasOnboarding = false,
}: Readonly<LastParcoursProps>) {
  const { user } = useContext(AuthContext);
  const isTeacher = isTeacherUser(user);
  // Cinq formations au plus : la sixième case est la carte de création.
  const displayedFormations = parcours.slice(0, 5);
  // Parcours absents de la page : ceux des formations masquées et ceux au-delà de ce qu'une carte montre.
  const hiddenParcoursCount =
    parcours.reduce((total, formation) => total + formation.parcours.length, 0) -
    displayedFormations.reduce(
      (total, formation) =>
        total + Math.min(formation.parcours.length, PARCOURS_PER_CARD),
      0,
    );
  const usesFullWidthLayout = isTeacher && displayedFormations.length === 1;
  // Carte « Créer ma première formation » seule : elle remplit l'espace au lieu de flotter dans une page vide.
  const isFirstFormationAlone = !isLoading && displayedFormations.length === 0;
  // Sans titre ni actions, l'en-tête serait vide : on ne réserve ni sa place ni la marge qui le suit.
  const hasHeader = parcours.length > 0 || showQuickActions;
  const gridClassName = cn(usesFullWidthLayout || isFirstFormationAlone
    ? "grid-cols-1"
    : isTeacher && displayedFormations.length === 2
      ? "grid-cols-1 lg:grid-cols-2"
      : "grid-cols-1 lg:grid-cols-2 xl:grid-cols-3");
  const [searchParams, setSearchParams] = useSearchParams();
  const [formationModal, setFormationModal] = useState<{
    isOpen: boolean;
    formationId: number | null;
  }>({
    isOpen: searchParams.get("createFormation") === "true",
    formationId: null,
  });
  const [parcoursFormationId, setParcoursFormationId] = useState<number | null>(null);
  const isParcoursModalOpen =
    parcoursFormationId !== null || searchParams.get("createParcours") === "true";
  const requestedFormationId = Number(searchParams.get("formationId"));
  const initialFormationId = parcoursFormationId && parcoursFormationId > 0
    ? parcoursFormationId
    : Number.isInteger(requestedFormationId) && requestedFormationId > 0
      ? requestedFormationId
      : undefined;

  const closeParcoursModal = () => {
    setParcoursFormationId(null);
    if (searchParams.has("createParcours")) {
      const nextSearchParams = new URLSearchParams(searchParams);
      nextSearchParams.delete("createParcours");
      nextSearchParams.delete("formationId");
      setSearchParams(nextSearchParams, { replace: true });
    }
  };

  const openFormationModal = () => {
    setFormationModal({ isOpen: true, formationId: null });
  };

  const closeFormationModal = () => {
    setFormationModal({ isOpen: false, formationId: null });
    if (searchParams.has("createFormation")) {
      const nextSearchParams = new URLSearchParams(searchParams);
      nextSearchParams.delete("createFormation");
      setSearchParams(nextSearchParams, { replace: true });
    }
  };

  return (
    <div>
      {hasHeader && (
        <div className="flex flex-wrap justify-between items-center gap-4">
          {parcours.length > 0 && (
            <h3 className="text-xl font-bold text-primary select-none">
              Derniers parcours ajoutés
            </h3>
          )}
          {showQuickActions && (
            <QuickActions
              onCreateFormation={openFormationModal}
              onCreateParcours={() => setParcoursFormationId(-1)}
            />
          )}
        </div>
      )}

      <div className={cn(hasHeader && "mt-4", "grid grid-cols-1 gap-y-2")}>
        <div className="min-w-0">
          {isLoading ? (
            <div className={cn("grid gap-5", gridClassName)}>
              {[0, 1, 2].map((item) => (
                <div
                  className="h-72 skeleton rounded-box"
                  key={item}
                  aria-hidden="true"
                />
              ))}
            </div>
          ) : (
            <div
              className={cn(
                "grid gap-5",
                isFirstFormationAlone
                  ? cn(
                      "grid-rows-1 items-stretch",
                      hasOnboarding
                        ? "min-h-[calc(100dvh-28rem)]"
                        : "min-h-[calc(100dvh-20rem)]",
                    )
                  : "items-stretch",
                gridClassName,
              )}
            >
              {displayedFormations.map((formation) => (
                <LastParcoursItem
                  key={formation.id}
                  formation={formation}
                  fullWidth={usesFullWidthLayout}
                  maxParcoursShown={PARCOURS_PER_CARD}
                  disableHoverScale
                  isManagementView
                  onCreateParcours={setParcoursFormationId}
                />
              ))}
              <PermissionGuard action="write" object="parcours" demoLock={false}>
                <LastParcoursItem
                  onCreateFormation={openFormationModal}
                  isFirstFormation={displayedFormations.length === 0}
                />
              </PermissionGuard>
            </div>
          )}
          {parcours.length > 0 && (
            <div className="mt-2 flex justify-end">
              <Link
                className="text-sm font-semibold text-primary flex items-center gap-1 hover:underline select-none"
                to="/admin/parcours"
              >
                Voir tous les parcours
                {hiddenParcoursCount > 0
                  ? ` (+${formatNumber(hiddenParcoursCount)})`
                  : null}
                <MoveUpRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </div>
      </div>
      {formationModal.isOpen || searchParams.get("createFormation") === "true" ? (
        <FormationModal formationId={formationModal.formationId} onClose={closeFormationModal} />
      ) : null}
      {isParcoursModalOpen ? (
        <ParcoursCreationModal
          initialFormationId={initialFormationId}
          onClose={closeParcoursModal}
        />
      ) : null}
    </div>
  );
}
