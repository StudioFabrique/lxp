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

/** Choix d'une formation sous forme de cartes, avec les parcours qu'elle contient déjà. */
const FormationCardPicker = ({ formations, selectedId, onSelect }: Props) => (
  <fieldset>
    <legend className="mb-3 font-bold">
      À quelle formation souhaitez-vous attacher ce parcours ?
    </legend>
    <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {formations.map((formation) => (
        <FormationChoiceCard
          key={formation.id}
          formation={formation}
          isSelected={formation.id === selectedId}
          onSelect={onSelect}
        />
      ))}
    </div>
  </fieldset>
);

export default FormationCardPicker;
