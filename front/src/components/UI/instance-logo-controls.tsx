import { Trash2 } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { avatarImageMaxSize } from "../../config/images-sizes";
import ColorPicker from "./color-picker";
import ImageActionButton from "./image-action-button";
import InstanceLogoAdvice from "./instance-logo-advice";
import { cn } from "../../utils/cn";
import ImageFileUpload, {
  type TemporaryImage,
} from "./image-file-upload/image-file-upload";

type Props = {
  temporaryImage: TemporaryImage;
  onSetTemporaryImage: (image: TemporaryImage) => void;
  backgroundColor: string;
  onBackgroundColorChange: (color: string) => void;
  onPreviewAvailabilityChange?: (available: boolean) => void;
  onRemove?: () => void;
  optional?: boolean;
  helpText: string;
  /** Complément affiché à droite du libellé (point de modification). */
  labelAddon?: ReactNode;
  /** Étire la zone de dépôt sur la hauteur du parent (à partir de `sm`). */
  fillHeight?: boolean;
};

export default function InstanceLogoControls({
  temporaryImage,
  onSetTemporaryImage,
  backgroundColor,
  onBackgroundColorChange,
  onPreviewAvailabilityChange,
  onRemove,
  optional = false,
  helpText,
  labelAddon,
  fillHeight = false,
}: Readonly<Props>) {
  const [hasPreview, setHasPreview] = useState(false);
  const adviceId = useId();

  return (
    <div
      className={cn(
        "w-full min-w-0 max-w-sm text-center",
        fillHeight && "flex flex-col",
      )}
    >
      <div className="mb-2 flex items-center justify-center gap-1.5 text-center">
        <span className="text-sm font-bold text-base-content">
          Logo{" "}
          {optional && (
            <span className="font-normal text-base-content/60">
              (facultatif)
            </span>
          )}
          {labelAddon}
        </span>
        <InstanceLogoAdvice id={adviceId} formatHint={helpText} />
      </div>

      <div
        className={cn(
          "flex items-end justify-center",
          fillHeight && "sm:flex-1 sm:items-stretch",
        )}
        role="group"
        aria-describedby={adviceId}
      >
        <div
          className={cn(
            "relative w-full min-w-0 max-w-72",
            fillHeight && "sm:min-h-24",
          )}
        >
          <ImageFileUpload
            temporaryImage={temporaryImage}
            onSetTemporaryImage={(image) => {
              setHasPreview(false);
              onSetTemporaryImage(image);
            }}
            maxSize={avatarImageMaxSize}
            variant="logo"
            compact
            // Hors flux : un grand logo ne doit pas agrandir la ligne.
            className={cn(fillHeight && "sm:absolute sm:inset-0 sm:h-full")}
            previewBackgroundColor={backgroundColor}
            onPreviewAvailabilityChange={(available) => {
              setHasPreview(available);
              onPreviewAvailabilityChange?.(available);
            }}
          >
            Ajouter un logo
          </ImageFileUpload>
          {hasPreview && (
            <div className="absolute left-2 top-2 z-10">
              <ColorPicker
                compact
                defaultColor={backgroundColor}
                onColorChange={onBackgroundColorChange}
              />
            </div>
          )}
          {onRemove && (
            <div className="absolute right-2 top-2 z-10">
              <ImageActionButton
                label="Supprimer le logo"
                tooltip="Supprimer le logo"
                tone="danger"
                onClick={() => {
                  setHasPreview(false);
                  onRemove();
                }}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </ImageActionButton>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
