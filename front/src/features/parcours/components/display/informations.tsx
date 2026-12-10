import { Info } from "lucide-react";
import BoxWrapper from "../../../../../src/components/wrappers/BoxWrapper";
import { localeDate } from "../../../../../src/utils/helpers/locale-date";
import { useParams } from "react-router";
import { useParcoursQuery } from "../../hooks/useParcoursQuery";

const Informations = () => {
  const { id } = useParams();
  const { data: parcours } = useParcoursQuery(Number(id));

  return (
    <BoxWrapper>
      <h2 className="flex items-center gap-2 text-xl font-bold text-primary">
        <Info className="size-5 shrink-0" aria-hidden="true" />
        Informations
      </h2>
      {/* Deux colonnes : les valeurs s'alignent, quelle que soit la longueur des libellés. */}
      <dl className="grid grid-cols-[minmax(0,max-content)_minmax(0,1fr)] gap-x-5 gap-y-2">
        <dt className="font-bold">Diplôme</dt>
        <dd>{parcours?.formation.title ?? ""}</dd>
        <dt className="font-bold">Date de début de parcours</dt>
        <dd className="whitespace-nowrap">
          {localeDate(parcours?.startDate ?? "")}
        </dd>
        <dt className="font-bold">Date de fin de parcours</dt>
        <dd className="whitespace-nowrap">
          {localeDate(parcours?.endDate ?? "")}
        </dd>
      </dl>
    </BoxWrapper>
  );
};

export default Informations;
