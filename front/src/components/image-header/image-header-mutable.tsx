/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * pour la mise à jour de l'image en bdd, ne pas provoquer de rerender durant la requête,
 * en utilisant un loader par exemple. Sinon la requête sera bien effectuée (sauf problème coté réseau
 * ou serveur) mais l'image ne sera pas mise à jour dans la vue
 */

import { FC, Fragment, useEffect, useRef, useState } from "react";

import { compressImage } from "../../utils/helpers/compress-image";
import { headerImageMaxSize } from "../../config/images-sizes";
import FileUpload from "../UI/file-upload/FileUpload";
import { GraduationCap, ImageUp, RocketIcon } from "lucide-react";
import ImageHeader from "./image-header";

type Props = {
  image?: string;
  defaultImage: string;
  onUpdateImage: (image: File) => void;
  title: string;
  parentTitle: string;
};

const ImageHeaderMutable: FC<Props> = ({
  defaultImage,
  image,
  title,
  parentTitle,
  onUpdateImage,
}) => {
  const [bgImage, setBgImage] = useState<any>(null);
  const [file, setFile] = useState<File | null>(null);
  const isInitialRender = useRef(true);

  // en l'absence de props affiche une image par défaut
  useEffect(() => {
    if (isInitialRender.current) {
      if (!image) {
        setBgImage(defaultImage);
      } else {
        setBgImage(image);
      }
    } else {
      isInitialRender.current = false;
    }
  }, [defaultImage, image]);

  // récupération du fichier image choisit par l'utilisateur
  const setNewFile = async (newFile: File) => {
    const compressedFile = await compressImage(newFile, 1920);
    if (compressedFile) {
      setFile(compressedFile);
    }
  };

  // affichage de la nouvelle image
  useEffect(() => {
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const imageString = reader.result as string;
        setBgImage(imageString);
      };
      reader.readAsDataURL(file);
      onUpdateImage(file);
    }
  }, [file, onUpdateImage]);

  if (!bgImage || !parentTitle || !title) return null;

  return (
    <ImageHeader
      imageUrl={bgImage}
      title={title}
      titleIcon={<RocketIcon className="w-5 stroke-white" />}
      subTitle={parentTitle}
      subTitleIcon={<GraduationCap className="w-5 stroke-white" />}
      hidePublished
      reserveActionSpace
    >
      {[
        <Fragment key="leading" />,
        <div key="image-upload" className="absolute bottom-6 right-6 z-10">
          <FileUpload
            compact
            fileType="image"
            maxSize={headerImageMaxSize}
            buttonLabel="Changer l'image"
            preserveButtonLabel
            icon={<ImageUp className="h-5 w-5" />}
            onFileSelect={setNewFile}
          />
        </div>,
      ]}
    </ImageHeader>
  );
};

export default ImageHeaderMutable;
