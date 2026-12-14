import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MessageSquare } from "lucide-react";

import Header from "../../../components/headers/Header";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import { feedbacksApi } from "../api/feedbacks.api";
import FeedbacksList from "../components/FeedbacksList";
import FeedbackStatusFilter, {
  type FeedbackStatus,
} from "../components/FeedbackStatusFilter";
import PendingFeedbacks from "../components/PendingFeedbacks";
import { usePendingFeedbacks } from "../hooks/usePendingFeedbacks";

const FeedbacksHome = () => {
  const [status, setStatus] = useState<FeedbackStatus>("pending");
  const pending = usePendingFeedbacks();
  const reviewed = useQuery({
    queryKey: ["feedbacks", "reviewed"],
    queryFn: feedbacksApi.queries.getReviewedFeedbacks,
  });

  return (
    <PageWrapper as="main">
      <Header
        title="Feedbacks des apprenants"
        description="Répondez aux retours de vos apprenants et retrouvez ceux déjà traités"
        icon={MessageSquare}
      />
      <FeedbackStatusFilter
        selected={status}
        onSelect={setStatus}
        counts={{
          pending: pending.data?.response.length,
          reviewed: reviewed.data?.length,
        }}
      />
      <div data-fill-page>
        {status === "pending" ? (
          <PendingFeedbacks />
        ) : reviewed.isError ? (
          <ErrorStatePlaceholder
            title="Impossible de charger les feedbacks traités"
            description={getApiErrorMessage(
              reviewed.error,
              "Réessayez dans un instant.",
            )}
            onRetry={() => void reviewed.refetch()}
          />
        ) : (
          <FeedbacksList
            feedbacks={reviewed.data ?? []}
            isLoading={reviewed.isPending}
          />
        )}
      </div>
    </PageWrapper>
  );
};

export default FeedbacksHome;
