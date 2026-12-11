import { Building2, Globe } from "lucide-react";

import { readableTextColor } from "../../utils/helpers/color-helpers";

type Props = {
  /** Nom de l'organisme, affiché en grand au-dessus du cadre. */
  name: string;
  /** Site de l'organisme, `null` quand il n'est pas renseigné. */
  websiteUrl: string | null;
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
 * et disparaît avec lui, d'où la couleur du texte de remplacement, choisie selon
 * ce fond.
 */
const IntroOrganisationFrame = ({
  name,
  websiteUrl,
  logoUrl,
  backgroundColor,
}: Props) => {
  // Seul élément cliquable du cadre. Affiché comme on l'écrit, sans protocole.
  const websiteLink = websiteUrl ? (
    <a
      href={websiteUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="link link-hover pointer-events-auto flex max-w-full items-center gap-2 text-xl text-base-content/80 hover:text-primary"
    >
      <Globe className="size-5 shrink-0" aria-hidden="true" />
      <span className="truncate">
        {websiteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
      </span>
      <span className="sr-only">(nouvel onglet)</span>
    </a>
  ) : null;
  const textColor = backgroundColor ? readableTextColor(backgroundColor) : undefined;

  return (
    <div
      className="intro-organisation pointer-events-none absolute left-1/2 top-1/2 h-[600px] w-[860px] -translate-x-1/2 -translate-y-1/2"
    >
      <div className="intro-organisation-fade relative size-full">
        {/* Cadre en tirets autour de la pyramide, de la même couleur que celui du logo. */}
        <div className="size-full rounded-3xl border-[3px] border-dashed border-primary/60" />
        {/* En-tête relevé au-dessus du cadre : titre, puis identité de l'organisme.
            Sa hauteur est comptée : plus haut, le titre passe sous l'en-tête de la page. */}
        <div className="absolute inset-x-0 bottom-full mb-4 flex flex-col items-center gap-3">
          <span className="flex items-center gap-3 whitespace-nowrap text-base-content">
            <Building2 className="size-8 shrink-0" aria-hidden="true" />
            <b className="text-3xl leading-tight">Organisme de formation</b>
          </span>
          {logoUrl ? (
            // Le cadre est coupé en deux : le logo à gauche, le nom et le site à droite.
            <div className="flex h-32 w-full gap-4">
              <div
                style={{ backgroundColor, color: textColor }}
                className="flex w-1/3 shrink-0 items-center justify-center rounded-3xl border-[3px] border-dashed border-primary/60 px-6 text-base-content"
              >
                <img
                  src={logoUrl}
                  alt=""
                  className="h-24 w-full object-contain"
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-2 rounded-3xl border-[3px] border-dashed border-primary/60 px-6">
                <p className="line-clamp-2 text-center text-4xl font-extrabold leading-tight text-primary">
                  {name}
                </p>
                {websiteLink}
              </div>
            </div>
          ) : (
            // Sans logo, le nom et le site seuls, sans fond ni bordure.
            <div className="flex h-28 flex-col items-center justify-center gap-1 px-8">
              <p className="text-center text-7xl font-extrabold leading-none text-primary">
                {name}
              </p>
              {websiteLink}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default IntroOrganisationFrame;
