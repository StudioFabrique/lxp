import { Link } from "react-router";
import { formatNumber } from "../../../utils/helpers/format-number";
import { localeDate, localeTime } from "../../../utils/helpers/locale-date";
import { messagePath } from "../notification.paths";
import type { MessageSummary } from "../notification.types";
import AudienceBadge from "./AudienceBadge";

const MessageCard = ({ message }: { message: MessageSummary }) => (
  <article className="card bg-base-100 shadow-sm">
    <div className="card-body gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <AudienceBadge audience={message.audience} groupName={message.groupName} />
        {message.failedCount > 0 && (
          <span className="badge badge-error">
            Échecs : {formatNumber(message.failedCount)}
          </span>
        )}
      </div>
      <h3 className="card-title text-base break-words">{message.subject}</h3>
      <dl className="text-sm text-base-content/70">
        <div className="flex gap-1">
          <dt>Expéditeur :</dt>
          <dd>{message.senderName}</dd>
        </div>
        <div className="flex gap-1">
          <dt>Date :</dt>
          <dd>
            {localeDate(message.createdAt)} à {localeTime(message.createdAt)}
          </dd>
        </div>
        <div className="flex gap-1">
          <dt>Envoyés :</dt>
          <dd>
            {formatNumber(message.sentCount)} sur {formatNumber(message.recipientCount)}
          </dd>
        </div>
      </dl>
      <div className="card-actions justify-end">
        <Link
          className="btn btn-outline btn-primary btn-sm"
          to={messagePath(message.id)}
          aria-label={`Consulter le message « ${message.subject} »`}
        >
          Consulter
        </Link>
      </div>
    </div>
  </article>
);

export default MessageCard;
