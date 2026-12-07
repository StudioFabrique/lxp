import { formatNumber } from "../../../utils/helpers/format-number";
import { questionTypeLabels } from "../follow-up-form.schema";
import type { QuestionSummary } from "../responses-summary";

const QuestionSummaryCard = ({ summary }: { summary: QuestionSummary }) => (
  <section className="flex flex-col gap-3 rounded-box border border-base-300 bg-base-200 p-5">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs text-base-content/70">
          {questionTypeLabels[summary.type]}, {formatNumber(summary.total)} réponse(s)
        </p>
        <h3 className="text-lg font-bold">{summary.label}</h3>
      </div>
      {summary.average !== null && (
        <p className="text-right">
          <span className="block text-2xl font-extrabold text-primary">
            {formatNumber(summary.average, { maximumFractionDigits: 1 })}
          </span>
          <span className="text-xs text-base-content/70">Moyenne sur 10</span>
        </p>
      )}
    </header>
    {summary.type === "free" ? (
      <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto">
        {summary.texts.map((text) => (
          <li key={text.responseId} className="rounded-field bg-base-100 p-3">
            <p className="whitespace-pre-line text-sm">{text.value}</p>
            <p className="mt-1 text-xs text-base-content/70">{text.author}</p>
          </li>
        ))}
      </ul>
    ) : (
      <ul className="flex flex-col gap-2">
        {summary.distribution.map(({ value, count }) => (
          <li
            key={value}
            className="grid grid-cols-[minmax(0,10rem)_1fr_3rem] items-center gap-3 text-sm"
          >
            <span className="truncate" title={value}>
              {value}
            </span>
            <progress
              className="progress progress-primary w-full"
              value={count}
              max={summary.total}
              aria-label={`${value} : ${formatNumber(count)} réponse(s)`}
            />
            <span className="text-right font-bold">{formatNumber(count)}</span>
          </li>
        ))}
      </ul>
    )}
  </section>
);

export default QuestionSummaryCard;
