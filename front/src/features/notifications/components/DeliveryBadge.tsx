import { cn } from "../../../utils/cn";
import type { DeliveryStatus } from "../notification.types";

const labels: Record<DeliveryStatus, string> = {
  pending: "En attente",
  sent: "Envoyé",
  failed: "Échec",
};

const variants: Record<DeliveryStatus, string> = {
  pending: "badge-warning",
  sent: "badge-success",
  failed: "badge-error",
};

const DeliveryBadge = ({ status }: { status: DeliveryStatus }) => (
  <span className={cn("badge badge-sm", variants[status])}>{labels[status]}</span>
);

export default DeliveryBadge;
