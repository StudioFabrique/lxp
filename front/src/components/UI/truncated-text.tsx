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
};

/**
 * Texte sur une ligne qui n'affiche un tooltip (`TooltipLayer`) que s'il est réellement coupé.
 * Coupé, il reçoit le survol, y compris dans un conteneur `pointer-events-none` placé sur un lien ou un bouton :
 * il reprend alors leur destination ou leur action. Le clavier passe toujours par l'élément recouvert.
 */
const TruncatedText = ({
  as: Tag = "div",
  className,
  to,
  state,
  onClick,
  children,
}: PropsWithChildren<Props>) => {
  const ref = useRef<HTMLElement | null>(null);
  const [tip, setTip] = useState<string>();

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () =>
      setTip(
        element.scrollWidth > element.clientWidth
          ? (element.textContent ?? undefined)
          : undefined,
      );

    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [children]);

  const isTruncated = tip !== undefined;

  return (
    <Tag
      ref={(element: HTMLElement | null) => {
        ref.current = element;
      }}
      className={cn(
        "truncate",
        className,
        // `block` : la classe `tooltip` de DaisyUI passerait le texte en `inline-block`, qui ne se coupe plus.
        isTruncated && "tooltip pointer-events-auto relative z-10 block",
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
