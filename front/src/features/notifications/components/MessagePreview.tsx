import { renderPreview, type NotificationVariable } from "../notification-variables";

type Props = {
  subject: string;
  body: string;
  values: Partial<Record<NotificationVariable, string>>;
};

const MessagePreview = ({ subject, body, values }: Props) => (
  <section className="card bg-base-200" aria-label="Aperçu du message">
    <div className="card-body max-h-96 overflow-y-auto">
      <p className="font-bold break-words">{renderPreview(subject, values)}</p>
      <hr className="border-base-300" />
      <p className="break-words whitespace-pre-wrap">{renderPreview(body, values)}</p>
    </div>
  </section>
);

export default MessagePreview;
