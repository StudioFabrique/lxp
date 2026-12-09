import RightSideDrawer from "../../../components/UI/right-side-drawer/right-side-drawer";
import { formatNumber } from "../../../utils/helpers/format-number";
import ChoiceFields from "./ChoiceFields";

type Props = {
  id: string;
  questionIndex: number;
  isOpen: boolean;
  onClose: () => void;
};

/** Saisie des choix d'un QCM. Le panneau reste monté fermé : les champs restent dans le formulaire. */
const QuestionChoicesDrawer = ({ id, questionIndex, isOpen, onClose }: Props) => (
  <RightSideDrawer
    id={id}
    title={`Choix de la question ${formatNumber(questionIndex + 1)}`}
    visible={false}
    isOpen={isOpen}
    onCloseDrawer={onClose}
    panelClassName="sm:w-[28rem] sm:min-w-[28rem]"
  >
    <div
      className="flex min-h-full flex-col gap-6"
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
        // Entrée dans un choix ne doit pas enregistrer tout le formulaire.
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
          event.preventDefault();
        }
      }}
    >
      <ChoiceFields questionIndex={questionIndex} />
      <button type="button" className="btn btn-primary mt-auto self-end" onClick={onClose}>
        Terminer
      </button>
    </div>
  </RightSideDrawer>
);

export default QuestionChoicesDrawer;
