import { useState } from "react";
import { createPortal } from "react-dom";
import { Check, LayoutTemplate, Mail, Pencil } from "lucide-react";
import Modal from "../../../components/UI/modal/modal";
import ModalSubject from "../../../components/UI/modal/modal-subject";
import BoxWrapper from "../../../components/wrappers/BoxWrapper";
import { cn } from "../../../utils/cn";
import { emailTemplates } from "./email-template-settings.utils";
import { EmailPreview } from "./email-preview";

export type EmailTemplateId = (typeof emailTemplates)[number]["id"];

type Props = {
  selectedTemplate: EmailTemplateId;
  draftTemplate: EmailTemplateId;
  instanceName: string;
  website: string;
  hasInstanceLogo: boolean;
  instanceColor: string;
  instanceLogoUrl?: string;
  disabled?: boolean;
  /** Renseigné : les actions sont désactivées et cette raison s'affiche au survol. */
  blockedReason?: string;
  isOpen: boolean;
  isSaving: boolean;
  isSendingTest?: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSelect: (template: EmailTemplateId) => void;
  onSave: () => void;
  onSendTest?: () => void;
};

// Selon la largeur de la carte (et non de l’écran), les boutons se réduisent à leur icône ; le libellé reste lisible par les lecteurs d’écran.
const actionButtonClassName = "@max-xl:btn-square";
const actionLabelClassName = "sr-only @xl:not-sr-only";

const templateName = (id: EmailTemplateId) =>
  emailTemplates.find((template) => template.id === id)?.name ?? id;

export default function EmailTemplateSettings(props: Props) {
  const [isTestConfirmOpen, setIsTestConfirmOpen] = useState(false);

  return (
    <>
      <BoxWrapper className="@container w-full shrink-0 overflow-visible">
        {/* Même disposition que la carte voisine : titre en haut, actions en bas à droite. */}
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <span className="shrink-0 rounded-xl bg-primary/10 p-3 text-primary">
              <LayoutTemplate className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold">Template de l’e-mail</h2>
              <p className="text-sm text-base-content/70">
                Modèle sélectionné : <span className="font-semibold text-base-content">{templateName(props.selectedTemplate)}</span>
              </p>
            </div>
          </div>
          <div
            className={cn("flex shrink-0 flex-wrap justify-end gap-2 self-end", props.blockedReason && "tooltip tooltip-left")}
            data-tip={props.blockedReason}
          >
            {props.blockedReason && <span className="sr-only">{props.blockedReason}</span>}
            {props.onSendTest && <button type="button" className="btn btn-outline btn-primary normal-case" onClick={() => setIsTestConfirmOpen(true)} disabled={props.disabled || Boolean(props.blockedReason) || props.isSaving || props.isSendingTest}>
              <Mail className={cn("size-4", props.isSendingTest && "animate-pulse")} aria-hidden="true" />
              <span>{props.isSendingTest ? "Envoi…" : "Envoyer un e-mail de test"}</span>
            </button>}
            <button type="button" className={cn("btn btn-primary normal-case", actionButtonClassName)} onClick={props.onOpen} disabled={props.disabled || Boolean(props.blockedReason) || props.isSaving}>
              <Pencil className="size-4" aria-hidden="true" />
              <span className={actionLabelClassName}>Modifier le template</span>
            </button>
          </div>
        </div>
      </BoxWrapper>

      {isTestConfirmOpen && createPortal(
        <Modal
          title="Envoyer un e-mail de test"
          leftLabel="Annuler"
          rightLabel="Envoyer"
          onLeftClick={() => setIsTestConfirmOpen(false)}
          onRightClick={() => {
            setIsTestConfirmOpen(false);
            props.onSendTest?.();
          }}
        >
          <p className="py-4">
            Un e-mail utilisant le modèle «&nbsp;<ModalSubject>{templateName(props.selectedTemplate)}</ModalSubject>&nbsp;»
            sera envoyé à l’adresse de votre compte.
          </p>
        </Modal>,
        document.body,
      )}

      {props.isOpen && createPortal(
        <Modal
          title="Choisir un template d’e-mail"
          leftLabel="Annuler"
          rightLabel="Appliquer le template"
          onLeftClick={props.onClose}
          onRightClick={props.onSave}
          isSubmitting={props.isSaving}
          rightDisabled={props.draftTemplate === props.selectedTemplate}
rightDisabledReason={"Choisissez un autre template"}
          rightClassName="btn-primary"
          modalBoxStyle="w-11/12 max-w-3xl"
        >
          <p className="mt-2 text-sm text-base-content/65">
            Sélectionnez le style utilisé pour les e-mails envoyés par votre instance.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
            {emailTemplates.map((template) => {
              const selected = props.draftTemplate === template.id;
              return (
                <button
                  key={template.id}
                  type="button"
                  aria-label={template.name}
                  aria-pressed={selected}
                  onClick={() => props.onSelect(template.id)}
                  className={cn("group overflow-hidden rounded-2xl border-2 bg-base-100 text-left transition hover:-translate-y-0.5 hover:shadow-lg", selected ? "border-primary ring-2 ring-primary/20" : "border-base-300")}
                >
                  {/* zoom réduit l’aperçu en conservant ses proportions internes et sa hauteur dans le flux. */}
                  <div className="[zoom:0.5]">
                    <EmailPreview
                      template={template}
                      instanceName={props.instanceName}
                      website={props.website}
                      hasInstanceLogo={props.hasInstanceLogo}
                      instanceColor={props.instanceColor}
                      instanceLogoUrl={props.instanceLogoUrl}
                    />
                  </div>
                  <span className="flex items-center justify-between px-3 py-2 text-sm font-bold">
                    {template.name}
                    <span className={cn("flex size-6 items-center justify-center rounded-full", selected ? "bg-primary text-primary-content" : "bg-base-200 text-transparent")}>
                      <Check className="size-4" aria-hidden="true" />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </Modal>,
        document.body,
      )}
    </>
  );
}
