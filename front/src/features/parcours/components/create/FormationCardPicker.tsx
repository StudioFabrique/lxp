import { AnimatePresence } from "motion/react";
import { useEffect, useRef, useState } from "react";
import TablePagination from "../../../../components/table/TablePagination";
import { formatNumber } from "../../../../utils/helpers/format-number";
import CollapsiblePanel from "./CollapsiblePanel";
import FormationChoiceCard from "./FormationChoiceCard";
import SelectedFormationCard from "./SelectedFormationCard";
import { SELECTION_DELAY_MS } from "./selection-delay";

export type FormationChoice = {
  id: number;
  title: string;
  parcours?: Array<{ id: number; title: string }>;
};

type Props = {
  formations: FormationChoice[];
  selectedId: number;
  onSelect: (formationId: number) => void;
};

const FORMATIONS_PER_PAGE = 3;

/** Choix d'une formation sous forme de cartes, avec les parcours qu'elle contient déjà. */
const FormationCardPicker = ({ formations, selectedId, onSelect }: Props) => {
  const [chosenPage, setChosenPage] = useState<number>();
  const maxPage = Math.max(
    1,
    Math.ceil(formations.length / FORMATIONS_PER_PAGE),
  );
  // Tant que l'utilisateur n'a pas paginé, on ouvre la page de la formation sélectionnée.
  const selectedIndex = formations.findIndex(
    (formation) => formation.id === selectedId,
  );
  const defaultPage =
    Math.floor(Math.max(selectedIndex, 0) / FORMATIONS_PER_PAGE) + 1;
  const currentPage = Math.min(chosenPage ?? defaultPage, maxPage);
  const pageStart = (currentPage - 1) * FORMATIONS_PER_PAGE;
  const [isChanging, setIsChanging] = useState(false);
  const selected = formations[selectedIndex];
  const choicesRef = useRef<HTMLDivElement>(null);
  const [isHolding, setIsHolding] = useState(false);
  const holdTimer = useRef<number>(undefined);
  const showSummary = selected && !isChanging && !isHolding;

  useEffect(() => () => window.clearTimeout(holdTimer.current), []);

  // Le bouton « Changer de formation » disparaît : le focus passe sur la carte choisie.
  useEffect(() => {
    if (!isChanging) return;
    choicesRef.current
      ?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
      ?.focus({ preventScroll: true });
  }, [isChanging]);

  const startChanging = () => {
    window.clearTimeout(holdTimer.current);
    setIsHolding(false);
    setChosenPage(undefined);
    setIsChanging(true);
  };

  const handleSelect = (formationId: number) => {
    setIsChanging(false);
    setIsHolding(true);
    window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(
      () => setIsHolding(false),
      SELECTION_DELAY_MS,
    );
    onSelect(formationId);
  };

  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 font-bold">
        {showSummary
          ? "Formation choisie"
          : "À quelle formation souhaitez-vous attacher ce parcours ? *"}
      </legend>
      <AnimatePresence initial={false}>
        {showSummary ? (
          <CollapsiblePanel key="selected">
            <SelectedFormationCard
              formation={selected}
              onChange={startChanging}
            />
          </CollapsiblePanel>
        ) : (
          <CollapsiblePanel key="choices">
            <div ref={choicesRef}>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {formations
                  .slice(pageStart, pageStart + FORMATIONS_PER_PAGE)
                  .map((formation) => (
                    <FormationChoiceCard
                      key={formation.id}
                      formation={formation}
                      isSelected={formation.id === selectedId}
                      onSelect={handleSelect}
                    />
                  ))}
              </div>
              {maxPage > 1 && (
                <div className="mt-3">
                  <TablePagination
                    currentPage={currentPage}
                    maxPage={maxPage}
                    leftText={`Formations : ${formatNumber(formations.length)}`}
                    scrollToTopOnChange={false}
                    onSetCurrentPage={setChosenPage}
                    onSetPreviousPage={() => setChosenPage(currentPage - 1)}
                    onSetNextPage={() => setChosenPage(currentPage + 1)}
                  />
                </div>
              )}
            </div>
          </CollapsiblePanel>
        )}
      </AnimatePresence>
    </fieldset>
  );
};

export default FormationCardPicker;
