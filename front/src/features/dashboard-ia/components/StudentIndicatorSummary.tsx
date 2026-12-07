import type { DropoutStudent } from "../api/dashboardIA.api";
import { Indicator } from "../views/Indicator";

const PERIOD_DAYS = 30;

export default function StudentIndicatorSummary({
  student: { indicators, coverage },
}: Readonly<{ student: DropoutStudent }>) {
  if (indicators === null && coverage === null) {
    return (
      <p className="text-sm text-base-content/65">
        Indicateurs non enregistrés pour ce traitement.
      </p>
    );
  }

  const passRate = indicators?.pass_rate ?? null;
  const connections = indicators?.monthly_connection_days ?? null;
  const inactivity = indicators?.days_since_last_activity ?? null;

  return (
    <div className="grid grid-cols-2 gap-x-2 gap-y-3">
      <Indicator
        label="Réussite"
        value={passRate === null ? null : passRate * 100}
        detail={passRate === null ? "Donnée absente" : "Évaluations réussies"}
      />
      <Indicator
        label="Connexions"
        value={connections === null ? null : (connections / PERIOD_DAYS) * 100}
        detail={
          connections === null
            ? "Donnée absente"
            : `${connections} j / ${PERIOD_DAYS} j`
        }
      />
      <Indicator
        label="Inactivité"
        value={inactivity === null ? null : (inactivity / PERIOD_DAYS) * 100}
        reverse
        detail={
          inactivity === null
            ? "Donnée absente"
            : `${inactivity} jour(s) / ${PERIOD_DAYS} j`
        }
      />
      <Indicator
        label="Données disponibles"
        value={
          coverage?.total ? (coverage.available / coverage.total) * 100 : null
        }
        detail={
          coverage
            ? `${coverage.available} / ${coverage.total} indicateurs`
            : "Donnée absente"
        }
      />
    </div>
  );
}
