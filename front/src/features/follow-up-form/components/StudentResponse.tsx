import { localeDate } from "../../../utils/helpers/locale-date";
import type { FollowUpResponse } from "../follow-up-form.types";
import { responseAuthor } from "../responses-summary";

const StudentResponse = ({ response }: { response: FollowUpResponse }) => (
  <details className="collapse collapse-arrow border border-base-300 bg-base-200">
    <summary className="collapse-title flex flex-wrap items-center justify-between gap-2">
      <span className="font-bold capitalize">{responseAuthor(response)}</span>
      <span className="text-xs text-base-content/70">
        Répondu le {localeDate(response.answeredAt)}
      </span>
    </summary>
    <div className="collapse-content">
      <dl className="flex flex-col gap-3">
        {response.answers.map((answer) => (
          <div key={answer.questionId}>
            <dt className="text-sm text-base-content/70">{answer.label}</dt>
            <dd className="whitespace-pre-line font-semibold">{answer.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  </details>
);

export default StudentResponse;
