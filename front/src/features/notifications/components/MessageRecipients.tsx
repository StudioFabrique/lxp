import { formatNumber } from "../../../utils/helpers/format-number";
import type { MessageDetails } from "../notification.types";
import DeliveryBadge from "./DeliveryBadge";

const MessageRecipients = ({ message }: { message: MessageDetails }) => (
  <section className="card bg-base-100 shadow-sm" aria-label="Destinataires">
    <div className="card-body">
      <h3 className="card-title text-base">
        Destinataires : {formatNumber(message.recipients.length)}
      </h3>
      <ul className="max-h-96 divide-y divide-base-300 overflow-y-auto">
        {message.recipients.map((recipient) => (
          <li key={recipient.id} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0 truncate">{recipient.name}</span>
            <DeliveryBadge status={recipient.status} />
          </li>
        ))}
      </ul>
      {message.hiddenRecipientCount > 0 && (
        <p className="text-sm text-base-content/70">
          Destinataires hors de votre périmètre : {formatNumber(message.hiddenRecipientCount)}
        </p>
      )}
    </div>
  </section>
);

export default MessageRecipients;
