import { Building2 } from "lucide-react";

import { readableTextColor } from "../../utils/helpers/color-helpers";

type Props = {
  /** Nom de l'organisme, affiché en grand dans le cadre. */
  name: string;
  logoUrl: string | null;
  /** Fond coloré de l'instance : il appartient au cadre et disparaît avec lui. */
  backgroundColor?: string;
};

/**
 * Au palier d'introduction : un cadre en tirets entoure la pyramide, et l'en-tête
 * (titre et logo de l'organisme) est relevé au-dessus.
 *
 * L'élément extérieur (`.intro-organisation`) est masqué par le défilement ;
 * l'intérieur (`.intro-organisation-fade`) apparaît après l'animation initiale.
 * Le titre est au-dessus du cadre ; le fond coloré du logo appartient au cadre
 * et disparaît avec lui, d'où la couleur du nom, choisie selon ce fond. Le cadre
 * affiche le logo s'il existe, sinon le nom.
 */
const IntroOrganisationFrame = ({
  name,
  logoUrl,
  backgroundColor,
}: Props) => {
  const textColor = backgroundColor ? readableTextColor(backgroundColor) : undefined;

  return (
    <div
      aria-hidden="true"
      className="intro-organisation pointer-events-none absolute left-1/2 top-1/2 h-[600px] w-[860px] -translate-x-1/2 -translate-y-1/2"
    >
      <div className="intro-organisation-fade relative size-full">
        {/* Cadre en tirets autour de la pyramide, de la même couleur que celui du logo. */}
        <div className="size-full rounded-3xl border-[3px] border-dashed border-primary/60" />
        {/* En-tête relevé au-dessus du cadre : titre, puis logo (ou nom) de l'organisme.
            Sa hauteur est comptée : plus haut, le titre passe sous l'en-tête de la page. */}
        <div className="absolute inset-x-0 bottom-full mb-4 flex flex-col items-center gap-3">
          <span className="flex items-center gap-3 whitespace-nowrap text-base-content">
            <Building2 className="size-8 shrink-0" aria-hidden="true" />
            <b className="text-3xl leading-tight">Organisme de formation</b>
          </span>
          {/* Le logo porte déjà le nom de l'organisme : l'un ou l'autre, jamais les deux. */}
          {logoUrl ? (
            <div
              style={{ backgroundColor, color: textColor }}
              className="flex h-32 w-full items-center justify-center rounded-3xl border-[3px] border-dashed border-primary/60 px-8 text-base-content"
            >
              <img
                src={logoUrl}
                alt=""
                className="h-24 w-full object-contain"
              />
            </div>
          ) : (
            // Sans logo, le nom seul, sans fond ni bordure.
            <div className="flex h-28 items-center justify-center px-8">
              <p className="text-center text-7xl font-extrabold leading-none text-primary">
                {name}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default IntroOrganisationFrame;
