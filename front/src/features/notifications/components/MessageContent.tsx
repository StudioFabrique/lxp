import { localeDate, localeTime } from "../../../utils/helpers/locale-date";
import { formatTitle } from "../../../utils/helpers/text-helpers";
import type { MessageDetails } from "../notification.types";
import AudienceBadge from "./AudienceBadge";

const MessageContent = ({ message }: { message: MessageDetails }) => (
  <article className="card bg-base-100 shadow-sm">
    <div className="card-body">
      <div>
        <AudienceBadge audience={message.audience} groupName={message.groupName} />
      </div>
      <h3 className="card-title break-words">{message.subject}</h3>
      <p className="text-sm text-base-content/70">
        Par {message.senderName}, le {localeDate(message.createdAt)} à{" "}
        {localeTime(message.createdAt)}
      </p>
      {message.parcoursTitle && (
        <p className="text-sm text-base-content/70">
          Parcours : {formatTitle(message.parcoursTitle)}
        </p>
      )}
      <hr className="border-base-300" />
      {/* Les variables restent affichées : chaque destinataire a reçu ses propres valeurs. */}
      <p className="break-words whitespace-pre-wrap">{message.body}</p>
    </div>
  </article>
);

export default MessageContent;
