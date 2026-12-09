 
import { useContext, useState } from "react";
import StudentFeedback from "../../../utils/interfaces/student-feedback";
import { AuthContext } from "../../../store/AuthProvider";
import { usePendingFeedbacks } from "../hooks/usePendingFeedbacks";
import BoxWrapper from "../../../components/wrappers/BoxWrapper";
import AvatarCard from "../../../components/UI/avatar-card";
import Modal from "../../../components/UI/modal/modal";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import { MessageSquare } from "lucide-react";

export default function PendingFeedbacks() {
  const { socket } = useContext(AuthContext);
  const { data, isPending, isError } = usePendingFeedbacks();
  const feedbacks = data?.response ?? [];

  const [feedbackToReview, setFeedbackToReview] = useState<StudentFeedback | null>(null);
  const [reviewMessage, setReviewMessage] = useState("");

  const reviewFeedback = (_studentId: string, feedbackId: string) => {
    const feedback = feedbacks.find((item) => item._id === feedbackId);
    if (feedback) {
      setReviewMessage("");
      setFeedbackToReview(feedback);
    }
  };

  const confirmReview = () => {
    if (!socket || !feedbackToReview) return;
    socket.emit("feedback-reviewed", {
      studentId: feedbackToReview.studentId,
      feedbackId: feedbackToReview._id,
      message: reviewMessage.trim(),
    });
    setFeedbackToReview(null);
    setReviewMessage("");
  };

  return (
    <div className="flex flex-col gap-y-2 w-full">
      <h2 className="font-bold">À traiter</h2>
      {isPending ? (
        <LoadingSkeleton variant="rows" label="Chargement des feedbacks" />
      ) : isError ? (
        <p role="alert">Impossible de charger les feedbacks à traiter.</p>
      ) : feedbacks.length > 0 ? (
        <ul className="flex flex-col gap-y-2">
          {feedbacks.map((item) => (
            <li key={item._id}>
              <BoxWrapper>
                <AvatarCard
                  _id={item._id}
                  avatarSrc={item.avatar}
                  username={item.name}
                  message={item.comment ?? "Aucun commentaire."}
                  feelingLevel={+item.feelingLevel}
                  feedbackAt={item.feedbackAt}
                  hasBeenReviewed={item.hasBeenReviewed}
                  studentId={item.studentId}
                  onReview={reviewFeedback}
                />
              </BoxWrapper>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyStatePlaceholder compact icon={MessageSquare} title="Aucun feedback à traiter" />
      )}
      {feedbackToReview && (
        <Modal
          title={`Reviewer le feedback de ${feedbackToReview.name}`}
          leftLabel="Annuler"
          rightLabel="Valider la review"
          rightClassName="btn-primary"
          rightDisabled={!socket?.connected}
          onLeftClick={() => setFeedbackToReview(null)}
          onRightClick={confirmReview}
        >
          <label className="flex flex-col gap-2 py-4">
            <span className="text-sm font-semibold">Note interne de review (facultative)</span>
            <textarea
              className="textarea textarea-bordered w-full min-h-28"
              maxLength={1000}
              value={reviewMessage}
              onChange={(event) => setReviewMessage(event.target.value)}
              placeholder="Votre note de review"
              autoFocus
            />
          </label>
        </Modal>
      )}
    </div>
  );
}
