import { useId, type PropsWithChildren } from "react";

type Props = {
  title: string;
  description: string;
};

/** Bloc titré de l'éditeur de devoir. */
export default function AssignmentSection({
  title,
  description,
  children,
}: Readonly<PropsWithChildren<Props>>) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-4 rounded-lg border border-base-300 bg-base-200 p-4 md:p-6"
    >
      <div>
        <h3 id={titleId} className="font-bold">
          {title}
        </h3>
        <p className="text-sm text-base-content/60">{description}</p>
      </div>
      {children}
    </section>
  );
}
