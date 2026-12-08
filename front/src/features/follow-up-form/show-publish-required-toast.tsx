import toast from "react-hot-toast";
import PublishRequiredMessage from "./components/PublishRequiredMessage";

/** Reste affiché assez longtemps pour atteindre le bouton « Publier ». */
export const showPublishRequiredToast = (onPublish: () => void): void => {
  toast.error(
    (t) => (
      <PublishRequiredMessage
        onPublish={() => {
          toast.dismiss(t.id);
          onPublish();
        }}
      />
    ),
    // La largeur par défaut d'un toast écraserait le texte à côté du bouton.
    { id: "follow-up-publish-required", duration: 8000, style: { maxWidth: "36rem" } },
  );
};
