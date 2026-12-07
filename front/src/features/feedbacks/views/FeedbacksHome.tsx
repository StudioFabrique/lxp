import { useQuery } from "@tanstack/react-query";
import { feedbacksApi } from "../api/feedbacks.api";
import FeedbacksList from "../components/FeedbacksList";
import PendingFeedbacks from "../components/PendingFeedbacks";
import BoxWrapper from "../../../../src/components/wrappers/BoxWrapper";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";

const FeedbacksHome = () => {
  const { data: feedbacks = [], isPending, isError } = useQuery({
    queryKey: ["feedbacks", "reviewed"],
    queryFn: feedbacksApi.queries.getReviewedFeedbacks,
  });

  return (
    <div className="flex flex-col gap-y-4">
      <h1 className="text-2xl font-bold">Feedbacks des apprenants</h1>
      <PendingFeedbacks />
      <section className="flex w-full flex-col gap-y-2">
        <h2 className="font-bold">Traités</h2>
        {isPending ? (
          <LoadingSkeleton variant="rows" label="Chargement des feedbacks" />
        ) : isError ? (
          <p role="alert">Impossible de charger les feedbacks.</p>
        ) : feedbacks.length > 0 ? (
          <FeedbacksList feedbacks={feedbacks} />
        ) : (
          <div className="w-full mt-2">
            <BoxWrapper>
              <p>
                Aucun feedback traité pour le moment.
              </p>
            </BoxWrapper>
          </div>
        )}
      </section>
    </div>
  );
};

export default FeedbacksHome;
