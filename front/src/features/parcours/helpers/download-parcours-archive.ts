/** Enregistre l'archive sous le nom fourni par le serveur, à défaut sous un nom tiré du titre du parcours. */
export function downloadParcoursArchive(
  archive: Blob,
  contentDisposition: string | undefined,
  title: string,
) {
  const encodedFilename = contentDisposition?.match(
    /filename\*=UTF-8''([^;]+)/i,
  )?.[1];
  const plainFilename = contentDisposition?.match(
    /filename="?([^";]+)"?/i,
  )?.[1];
  const fallbackFilename = `${
    title
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "parcours"
  }.zip`;
  const url = URL.createObjectURL(archive);
  const link = document.createElement("a");
  link.href = url;
  link.download = encodedFilename
    ? decodeURIComponent(encodedFilename)
    : plainFilename || fallbackFilename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
