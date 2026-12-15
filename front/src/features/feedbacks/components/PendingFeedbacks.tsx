 
import { useContext, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { feedbackReviewSchema } from "../feedback.schema";
import StudentFeedback from "../../../utils/interfaces/student-feedback";
import { AuthContext } from "../../../store/AuthProvider";
import { usePendingFeedbacks } from "../hooks/usePendingFeedbacks";
import BoxWrapper from "../../../components/wrappers/BoxWrapper";
import AvatarCard from "../../../components/UI/avatar-card";
import Modal from "../../../components/UI/modal/modal";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import TablePagination from "../../../components/table/TablePagination";
import { formatNumber } from "../../../utils/helpers/format-number";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { MessageSquare } from "lucide-react";

/** Trois rangées de trois cartes. */
const FEEDBACKS_PER_PAGE = 9;

export default function PendingFeedbacks() {
  const { socket } = useContext(AuthContext);
  const { data, isPending, isError, error, refetch } = usePendingFeedbacks();
  const feedbacks = data?.response ?? [];

  const [feedbackToReview, setFeedbackToReview] = useState<StudentFeedback | null>(null);
  const form = useForm({
    resolver: zodResolver(feedbackReviewSchema),
    defaultValues: { message: "" },
  });
  const messageError = form.formState.errors.message?.message;
  const [page, setPage] = useState(1);
  const maxPage = Math.max(1, Math.ceil(feedbacks.length / FEEDBACKS_PER_PAGE));
  // Un feedback traité disparaît de la liste : la dernière page peut se vider.
  const currentPage = Math.min(page, maxPage);
  const visibleFeedbacks = feedbacks.slice(
    (currentPage - 1) * FEEDBACKS_PER_PAGE,
    currentPage * FEEDBACKS_PER_PAGE,
  );

  const reviewFeedback = (_studentId: string, feedbackId: string) => {
    const feedback = feedbacks.find((item) => item._id === feedbackId);
    if (feedback) {
      form.reset();
      setFeedbackToReview(feedback);
    }
  };

  const confirmReview = form.handleSubmit(({ message }) => {
    if (!socket || !feedbackToReview) return;
    socket.emit("feedback-reviewed", {
      studentId: feedbackToReview.studentId,
      feedbackId: feedbackToReview._id,
      message,
    });
    setFeedbackToReview(null);
  });

  return (
    <section className="flex w-full flex-1 flex-col gap-4" aria-label="Feedbacks à traiter">
      {isPending ? (
        <LoadingSkeleton variant="rows" label="Chargement des feedbacks" />
      ) : isError ? (
        <ErrorStatePlaceholder
          title="Impossible de charger les feedbacks à traiter"
          description={getApiErrorMessage(error, "Réessayez dans un instant.")}
          onRetry={() => void refetch()}
        />
      ) : feedbacks.length > 0 ? (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {visibleFeedbacks.map((item) => (
            <li key={item._id}>
              <BoxWrapper className="justify-between">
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
        <EmptyStatePlaceholder fill icon={MessageSquare} title="Aucun feedback à traiter" />
      )}
      {feedbacks.length > FEEDBACKS_PER_PAGE ? (
        <TablePagination
          leftText={`À traiter : ${formatNumber(feedbacks.length)}`}
          currentPage={currentPage}
          maxPage={maxPage}
          scrollToTopOnChange={false}
          onSetCurrentPage={setPage}
          onSetPreviousPage={() => setPage(Math.max(1, currentPage - 1))}
          onSetNextPage={() => setPage(Math.min(maxPage, currentPage + 1))}
        />
      ) : null}
      {feedbackToReview && (
        <Modal
          title={`Reviewer le feedback de ${feedbackToReview.name}`}
          leftLabel="Annuler"
          rightLabel="Valider la review"
          rightClassName="btn-primary"
          rightDisabled={!socket?.connected}
          onLeftClick={() => setFeedbackToReview(null)}
          onRightClick={() => confirmReview()}
        >
          <label className="flex flex-col gap-2 py-4">
            <span className="text-sm font-semibold">Note interne de review (facultative)</span>
            <textarea
              className="textarea textarea-bordered w-full min-h-28"
              maxLength={1000}
              {...form.register("message")}
              aria-invalid={Boolean(messageError)}
              placeholder="Votre note de review"
              autoFocus
            />
            {messageError ? (
              <span role="alert" className="text-sm text-error">{messageError}</span>
            ) : null}
          </label>
        </Modal>
      )}
    </section>
  );
}
