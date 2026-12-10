import UserDataCollapse from "./UserDataCollapse";
import StatsProgression from "./StatsProgression";
import TokensUsed from "./TokensUsed";
import type {
  Indicator,
  IndicatorModuleProgress,
} from "../../interfaces/indicators";
import EmptyStatePlaceholder from "../../../../components/UI/empty-state-placeholder";
import { Blocks, Sparkles } from "lucide-react";
import CircleProgress from "./CircleProgress";
import { formatNumber } from "../../../../utils/helpers/format-number";

export type TokenStat = {
  _id: string;
  date: string;
  tokensUsed: number;
};

interface UserConnectionProps {
  tokenStats?: TokenStat[];
  /** Indicateur `parcours_progression`, `null` tant qu'il n'est pas chargé. */
  progression: Indicator | null;
}

function readModules(progression: Indicator | null): IndicatorModuleProgress[] {
  const modules = progression?.meta?.modules;
  return Array.isArray(modules) ? (modules as IndicatorModuleProgress[]) : [];
}

export default function UserConnection({
  tokenStats,
  progression,
}: Readonly<UserConnectionProps>) {
  const completion =
    progression?.available && typeof progression.value === "number"
      ? progression.value
      : 0;
  const modules = readModules(progression);

  return (
    <>
      <UserDataCollapse
        title="Progression de l'apprentissage"
        description="Leçons terminées, module par module."
        aside={
          <CircleProgress value={completion} label="Progression globale de l'apprentissage" size={64} thickness={7}>
            <span className="text-sm font-bold">{formatNumber(completion)} %</span>
          </CircleProgress>
        }
      >
        {modules.length > 0 ? (
          <div className="max-h-96 overflow-y-auto pr-1">
            <StatsProgression modules={modules} />
          </div>
        ) : (
          <EmptyStatePlaceholder compact withBorder={false} icon={Blocks} title="Aucun module complété pour le moment" />
        )}
      </UserDataCollapse>

      {tokenStats ? (
        <UserDataCollapse
          title="Consommation IA"
          icon={Sparkles}
          description="Tokens utilisés par jour."
        >
          <TokensUsed tokenStats={tokenStats} />
        </UserDataCollapse>
      ) : null}
    </>
  );
}
