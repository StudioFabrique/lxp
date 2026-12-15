import SidebarLogo from "../sidebar/SidebarLogo";
import { cn } from "../../utils/cn";

type Props = {
  /** Glisse depuis la gauche en apparaissant, au rythme de la colonne de droite de la connexion (0,8 s, même courbe) ; sinon posée sans mouvement. */
  animated?: boolean;
  className?: string;
};

/** Squelette de la barre latérale de bureau, aux dimensions de la vraie barre. */
export default function SidebarSkeleton({ animated = false, className }: Props) {
  return (
    <aside
      aria-hidden="true"
      className={cn(
        "hidden h-full w-[calc(4rem+2px)] shrink-0 flex-col justify-between rounded-xl border border-(--sidebar-border) bg-(--sidebar-bg) p-4 shadow-sm md:flex 2xl:w-[20rem]",
        animated && "animate-[app-sidebar-enter_0.8s_cubic-bezier(0.65,0,0.35,1)_both]",
        className,
      )}
    >
      <div>
        <div className="space-y-1">
          {Array.from({ length: 12 }, (_, index) => (
            <div key={index} className="flex h-8 w-8 items-center justify-center gap-3 2xl:w-full 2xl:justify-start 2xl:px-2">
              <div className="skeleton size-4 shrink-0 rounded opacity-60" />
              <div className="skeleton hidden h-3 w-1/2 opacity-60 2xl:block" />
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-1">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex h-8 w-8 items-center justify-center gap-3 2xl:w-full 2xl:justify-start 2xl:px-2">
            <div className="skeleton size-4 shrink-0 rounded opacity-60" />
            <div className="skeleton hidden h-3 w-1/2 opacity-60 2xl:block" />
          </div>
        ))}
        {/* Logo ANDRIA en bas, comme dans la vraie barre, en état de chargement. */}
        <div className="flex size-8 items-center justify-center opacity-60 motion-safe:animate-pulse 2xl:w-16" role="img" aria-label="logo ANDRIA">
          <SidebarLogo />
        </div>
      </div>
    </aside>
  );
}
