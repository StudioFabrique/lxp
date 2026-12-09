import type { IndicatorModuleProgress } from "../../interfaces/indicators";
import { formatTitle } from "../../../../utils/helpers/text-helpers";
import { formatNumber } from "../../../../utils/helpers/format-number";

type Props = {
  modules: IndicatorModuleProgress[];
};

/**
 * Avancement module par module : une carte par module, avec son titre, sa barre et son pourcentage.
 *
 * La vignette du module n'est plus affichée : elle obligeait l'endpoint
 * d'indicateurs à transporter une image en base64 par module, pour une
 * information purement décorative.
 */
export default function StatsProgression({ modules }: Readonly<Props>) {
  return (
    <ul className="flex flex-col gap-3">
      {modules.map((module) => {
        const percent = Math.min(Math.max(Math.round(module.progress), 0), 100);
        return (
          <li
            key={module.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-xl border border-base-300 bg-base-100 px-4 py-3 shadow-sm md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_3.5rem]"
          >
            <span className="min-w-0 font-semibold">{formatTitle(module.title)}</span>
            <span className="text-right font-semibold text-primary md:order-3">{formatNumber(percent)} %</span>
            <progress
              className="progress progress-primary col-span-2 h-2 w-full md:order-2 md:col-span-1"
              value={percent}
              max="100"
              aria-label={`Progression du module ${module.title}`}
            />
          </li>
        );
      })}
    </ul>
  );
}
