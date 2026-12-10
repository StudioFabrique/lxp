import { useState } from "react";
import TablePagination from "../../../../components/table/TablePagination";
import { formatNumber } from "../../../../utils/helpers/format-number";
import FormationChoiceCard from "./FormationChoiceCard";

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

  return (
    <fieldset className="min-w-0">
      {/* Le titre de l'encadré nomme déjà le choix : la légende ne sert qu'aux lecteurs d'écran. */}
      <legend className="sr-only">Formation du parcours *</legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {formations
          .slice(pageStart, pageStart + FORMATIONS_PER_PAGE)
          .map((formation) => (
            <FormationChoiceCard
              key={formation.id}
              formation={formation}
              isSelected={formation.id === selectedId}
              onSelect={onSelect}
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
    </fieldset>
  );
};

export default FormationCardPicker;
