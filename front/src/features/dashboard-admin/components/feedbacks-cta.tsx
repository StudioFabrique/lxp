import { ArrowUpRight, MessageSquareText } from "lucide-react";
import { Link } from "react-router";
import CursorGlowCard from "../../../components/UI/cursor-glow-card";
import BoxWrapper from "../../../components/wrappers/BoxWrapper";
import { formatNumber } from "../../../utils/helpers/format-number";
import { usePendingFeedbacks } from "../../feedbacks/hooks/usePendingFeedbacks";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";

export default function FeedbacksCta() {
  const { data, isPending, isError } = usePendingFeedbacks();
  const total = data?.total ?? 0;

  return (
    <CursorGlowCard glowColor="primary" glowSize={2} className="w-full rounded-lg">
      <Link
        to="/admin/feedbacks"
        className="block h-full rounded-lg focus-visible:outline-2 focus-visible:outline-primary"
      >
        <BoxWrapper className="gap-2 p-4">
          <h2 className="flex items-center gap-2 font-bold">
            <MessageSquareText className="size-5 shrink-0 text-primary" aria-hidden="true" />
            Feedbacks apprenants
            <ArrowUpRight className="ml-auto size-4 shrink-0 text-base-content/60" aria-hidden="true" />
          </h2>
          {isPending ? (
            <LoadingSkeleton variant="rows" label="Chargement des feedbacks" />
          ) : isError ? (
            <p role="alert" className="text-sm">Impossible de charger les feedbacks.</p>
          ) : total ? (
            <p className="flex items-baseline gap-2">
              <strong className="text-3xl">{formatNumber(total)}</strong>
              <span className="text-sm">à traiter</span>
            </p>
          ) : (
            <p className="text-sm">Aucun feedback à traiter.</p>
          )}
        </BoxWrapper>
      </Link>
    </CursorGlowCard>
  );
}
