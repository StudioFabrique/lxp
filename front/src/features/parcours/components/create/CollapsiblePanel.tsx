import { motion, useReducedMotion } from "motion/react";
import { useState, type PropsWithChildren } from "react";
import { cn } from "../../../../utils/cn";

const collapsed = { height: 0, opacity: 0 };

type Props = PropsWithChildren<{
  /** Attente avant le mouvement, en secondes. */
  delay?: number;
  onExpanded?: () => void;
}>;

/** Panneau qui se déplie en hauteur, et se replie s'il est placé dans un `AnimatePresence`. */
const CollapsiblePanel = ({ delay = 0, onExpanded, children }: Props) => {
  const reduceMotion = useReducedMotion();
  // Le débordement n'est masqué que pendant le mouvement : sinon il rogne les anneaux et le menu de pagination.
  const [isAnimating, setIsAnimating] = useState(false);

  return (
    <motion.div
      className={cn(isAnimating && "overflow-hidden")}
      initial={collapsed}
      animate={{ height: "auto", opacity: 1 }}
      exit={collapsed}
      transition={{ delay, duration: reduceMotion ? 0 : 0.3, ease: "easeOut" }}
      onAnimationStart={() => setIsAnimating(true)}
      onAnimationComplete={() => {
        setIsAnimating(false);
        onExpanded?.();
      }}
    >
      {children}
    </motion.div>
  );
};

export default CollapsiblePanel;
