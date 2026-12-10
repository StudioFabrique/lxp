import { Info } from "lucide-react";
import BoxWrapper from "../../../../../src/components/wrappers/BoxWrapper";
import { localeDate } from "../../../../../src/utils/helpers/locale-date";
import { useParams } from "react-router";
import { useParcoursQuery } from "../../hooks/useParcoursQuery";
import PreviewField from "../../../../components/preview/preview-field";

const Informations = () => {
  const { id } = useParams();
  const { data: parcours } = useParcoursQuery(Number(id));

  return (
    <BoxWrapper>
      <h2 className="flex items-center gap-2 text-xl font-bold text-primary">
        <Info className="size-5 shrink-0" aria-hidden="true" />
        Informations
      </h2>
      {/* La carte est étroite : chaque valeur passe sous son libellé. */}
      <dl className="flex flex-col gap-3">
        <PreviewField label="Diplôme" value={parcours?.formation.title} />
        <PreviewField
          label="Date de début de parcours"
          value={localeDate(parcours?.startDate ?? "")}
        />
        <PreviewField
          label="Date de fin de parcours"
          value={localeDate(parcours?.endDate ?? "")}
        />
      </dl>
    </BoxWrapper>
  );
};

export default Informations;
