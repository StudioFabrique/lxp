import {
  Cat,
  Coffee,
  Ghost,
  Palette,
  Popcorn,
  Rocket,
  Sprout,
  Telescope,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import EmptyStatePlaceholder from "../../../../components/UI/empty-state-placeholder";

const ICONS: LucideIcon[] = [
  Cat,
  Coffee,
  Ghost,
  Palette,
  Popcorn,
  Rocket,
  Sprout,
  Telescope,
];

const pickIcon = () => ICONS[Math.floor(Math.random() * ICONS.length)];

/** Leçon sans activité, illustrée par une icône tirée au hasard à chaque affichage. */
export default function NoActivityPlaceholder() {
  // Tirée une seule fois : l'icône ne doit pas changer à chaque rendu.
  const [icon] = useState(pickIcon);

  return <EmptyStatePlaceholder fill icon={icon} title="Aucune activité" />;
}
