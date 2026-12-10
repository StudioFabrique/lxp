import {
  useLayoutEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { Link, type LinkProps } from "react-router";
import { cn } from "../../utils/cn";

type Props = {
  as?: "div" | "h4";
  className?: string;
  /** Destination de la zone cliquable que le texte recouvre, pour que le clic reste actif sur lui. */
  to?: LinkProps["to"];
  state?: LinkProps["state"];
  onClick?: () => void;
  /** Nombre de lignes affichées avant de couper. */
  lines?: 1 | 3;
};

/**
 * Texte limité en lignes qui n'affiche un tooltip (`TooltipLayer`) que s'il est réellement coupé.
 * Coupé, il reçoit le survol, y compris dans un conteneur `pointer-events-none` placé sur un lien ou un bouton :
 * il reprend alors leur destination ou leur action. Le clavier passe toujours par l'élément recouvert.
 */
const TruncatedText = ({
  as: Tag = "div",
  className,
  to,
  state,
  onClick,
  lines = 1,
  children,
}: PropsWithChildren<Props>) => {
  const ref = useRef<HTMLElement | null>(null);
  const [tip, setTip] = useState<string>();

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () =>
      setTip(
        element.scrollWidth > element.clientWidth ||
          // Sur une seule ligne, la hauteur ne dit rien : un débordement vertical n'est qu'un effet de police.
          (lines > 1 && element.scrollHeight > element.clientHeight)
          ? (element.textContent ?? undefined)
          : undefined,
      );

    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [children, lines]);

  const isTruncated = tip !== undefined;

  return (
    <Tag
      ref={(element: HTMLElement | null) => {
        ref.current = element;
      }}
      className={cn(
        lines === 1 ? "truncate" : "line-clamp-3 wrap-break-word",
        className,
        // `block` : la classe `tooltip` de DaisyUI passerait le texte en `inline-block`, qui ne se coupe plus.
        isTruncated && "tooltip pointer-events-auto relative z-10",
        // `line-clamp` a besoin de son propre mode d'affichage.
        isTruncated && (lines === 1 ? "block" : "[display:-webkit-box]"),
        isTruncated && (to || onClick) && "cursor-pointer",
      )}
      data-tip={tip}
      onClick={isTruncated ? onClick : undefined}
    >
      {isTruncated && to ? (
        <Link to={to} state={state} tabIndex={-1}>
          {children}
        </Link>
      ) : (
        children
      )}
    </Tag>
  );
};

export default TruncatedText;
