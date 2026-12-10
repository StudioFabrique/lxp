import { Sparkles } from "lucide-react";
import EmptyStatePlaceholder from "../../../../components/UI/empty-state-placeholder";
import { localeDate } from "../../../../utils/helpers/locale-date";
import type { TokenStat } from "./UserConnection";
import VerticalBars from "./VerticalBars";

type Props = {
  tokenStats: TokenStat[];
};

/**
 * Consommation de tokens IA par jour.
 *
 * Reste alimenté par `GET /user/data/:id` : les tokens relèvent du coût
 * d'exploitation, pas du suivi pédagogique, et ne font donc pas partie des
 * indicateurs apprenant.
 */
export default function TokensUsed({ tokenStats }: Readonly<Props>) {
  if (!tokenStats.some((item) => item.tokensUsed > 0)) {
    return (
      <EmptyStatePlaceholder
        compact
        withBorder={false}
        icon={Sparkles}
        title="Aucun token utilisé pour le moment"
      />
    );
  }

  return (
    <div className="w-full h-full">
      <VerticalBars
        categories={tokenStats.map((item) => localeDate(item.date))}
        series={[
          { name: "tokens", data: tokenStats.map((item) => item.tokensUsed) },
        ]}
        label="Qté de tokens utilisés"
        type="bar"
        width="100%"
        height="200px"
      />
    </div>
  );
}
