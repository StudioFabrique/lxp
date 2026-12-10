/** Pastille posée sur l'image d'un parcours non publié. */
const ParcoursDraftNotice = () => (
  <span
    role="status"
    className="absolute right-4 top-4 z-20 flex h-11 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-content shadow-md"
  >
    Non publié
  </span>
);

export default ParcoursDraftNotice;
