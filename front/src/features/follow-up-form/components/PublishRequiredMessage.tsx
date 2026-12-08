type Props = {
  onPublish: () => void;
};

/** Contenu du message affiché quand un parcours non publié ne peut pas recevoir de formulaire. */
const PublishRequiredMessage = ({ onPublish }: Props) => (
  <div className="flex items-center gap-3">
    <span>Publiez le parcours avant de créer son formulaire de suivi.</span>
    <button type="button" className="btn btn-sm btn-primary shrink-0" onClick={onPublish}>
      Publier
    </button>
  </div>
);

export default PublishRequiredMessage;
