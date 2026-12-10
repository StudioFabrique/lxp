import {
  formatModelIndicatorLabel,
  formatModelIndicatorValue,
} from "../../helpers/format-prediction";
import { formatNumber } from "../../../../utils/helpers/format-number";
import { type PredictionPanelProps } from "./PredictionPanel.types";

/** Les données de la période sur lesquelles l'analyse s'est appuyée. */
export function AnalysedData({ prediction }: Readonly<PredictionPanelProps>) {
  const entries = Object.entries(prediction.indicators);
  const measured = entries.filter(([, value]) => value !== null);
  const missing = entries.filter(([, value]) => value === null);

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-base-300 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-bold text-base-content/70">
          Données utilisées
        </h3>
        <p className="text-xs text-base-content/60">
          Données disponibles : {formatNumber(measured.length)} sur{" "}
          {formatNumber(entries.length)}
        </p>
      </div>

      {measured.length > 0 ? (
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {measured.map(([key, value]) => (
            <div
              key={key}
              className="flex flex-col justify-between gap-1 rounded-lg border border-base-300 p-3"
            >
              <dt className="text-xs text-base-content/70">
                {formatModelIndicatorLabel(key)}
              </dt>
              <dd className="text-xl font-bold">
                {formatModelIndicatorValue(key, value)}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      {missing.length > 0 ? (
        <section className="flex flex-col gap-1">
          <h4 className="text-sm font-bold text-base-content/70">
            Sans donnée ({formatNumber(missing.length)})
          </h4>
          <ul className="divide-y divide-base-300">
            {missing.map(([key]) => (
              <li
                key={key}
                className="grid grid-cols-1 gap-x-4 gap-y-0.5 py-2 sm:grid-cols-2"
              >
                <span className="text-sm font-medium">
                  {formatModelIndicatorLabel(key)}
                </span>
                <span className="text-xs text-base-content/60 sm:self-center">
                  {prediction.missing[key] ?? "Aucune donnée sur la période."}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
