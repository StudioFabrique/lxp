import { useEffect, useMemo, useRef, useState } from "react";
import { SkipForward } from "lucide-react";

import {
  AuthChatbotTransitionContext,
  type ChatbotMemory,
  type ChatbotMemoryAccess,
} from "../auth/components/AuthChatbotTransitionContext";
import { introChatbotHandoffRect } from "./intro-chatbot-arrival";
import IntroChatbotHandoff from "./IntroChatbotHandoff";
import { useIntroCards } from "./useIntroCards";
import IntroMobileScene from "./IntroMobileScene";
import IntroOverviewScene from "./IntroOverviewScene";
import IntroSceneHeading from "./IntroSceneHeading";
import IntroSkipConfirmModal from "./IntroSkipConfirmModal";
import { useExitPrompt } from "../../components/UI/unsaved-changes/useExitPrompt";
import { useIntroPresentation } from "./useIntroPresentation";
import { useIntroSpaceReady } from "./useIntroSpaceReady";
import { useMediaQuery } from "../../hooks/useMediaQuery";

type Props = {
  isSaving: boolean;
  onSkip: () => void;
  onComplete: () => void;
};

/**
 * Présentation de la méthodologie, affichée dans la zone de contenu du layout :
 * découverte des niveaux par le scroll, le détail de chaque niveau se déployant
 * à côté de sa plaque, jusqu'aux activités.
 */
const IntroPresentation = ({ isSaving, onSkip, onComplete }: Props) => {
  const { setChatbotHidden, needsSkipConfirmation } = useIntroPresentation();
  const { cards, isLoading, onSelectChild, formationOptions, selectedFormationId, onSelectFormation } = useIntroCards(true);
  // Les titres réels sont attendus, mais jamais plus de quelques secondes.
  const isReady = useIntroSpaceReady(isLoading);
  // Sous `lg`, la scène du bureau n'a plus la place de ses deux colonnes : la scène à une colonne la remplace.
  const isNarrow = useMediaQuery("(max-width: 1023px)");
  const Scene = isNarrow ? IntroMobileScene : IntroOverviewScene;
  const rootRef = useRef<HTMLElement>(null);
  const [isSkipConfirmOpen, setIsSkipConfirmOpen] = useState(false);
  // Position et geste de l’assistant virtuel, conservés d'une étape à l'autre pour qu'il se déplace au lieu de réapparaître.
  // L'assistant virtuel reprend la place où la séquence 3D l'a laissé (bas à droite), puis glisse jusqu'à la sienne.
  const [handoffRect] = useState(() => introChatbotHandoffRect({ width: window.innerWidth, height: window.innerHeight }));
  const memory = useRef<ChatbotMemory>({ position: null, gesture: null, introAvatar: handoffRect });
  const chatbotMemory = useMemo<ChatbotMemoryAccess>(
    () => ({
      getPosition: () => memory.current.position,
      setPosition: (position) => { memory.current.position = position; },
      getGesture: () => memory.current.gesture,
      setGesture: (gesture) => { memory.current.gesture = gesture; },
      getIntroAvatar: () => memory.current.introAvatar,
      setIntroAvatar: (rect) => { memory.current.introAvatar = rect; },
    }),
    [],
  );

  // Quitter la page par un lien revient à passer la présentation : même confirmation que le bouton.
  useExitPrompt(
    needsSkipConfirmation
      ? ({ leave, stay }) => (
          <IntroSkipConfirmModal
            isSaving={isSaving}
            onCancel={stay}
            onConfirm={() => {
              onSkip();
              leave();
            }}
          />
        )
      : null,
  );

  // Pendant toute la présentation, son assistant virtuel remplace celui de l'application.
  useEffect(() => {
    setChatbotHidden(true);
    return () => setChatbotHidden(false);
  }, [setChatbotHidden]);

  // La page qui était affichée vient de disparaître : le focus passe ici.
  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <AuthChatbotTransitionContext value={chatbotMemory}>
    <section
      ref={rootRef}
      tabIndex={-1}
      aria-labelledby="intro-presentation-title"
      className="absolute inset-0 select-none overflow-hidden outline-none"
    >
      {isReady ? (
        <Scene
          cards={cards}
          onSelectChild={onSelectChild}
          formationOptions={formationOptions}
          selectedFormationId={selectedFormationId}
          onSelectFormation={onSelectFormation}
          isSaving={isSaving}
          onComplete={onComplete}
        />
      ) : (
        <output className="grid h-full place-items-center">
          <div className="sr-only">
            <IntroSceneHeading />
            Préparation de la présentation
          </div>
          <span
            className="loading loading-spinner loading-lg text-primary"
            aria-hidden="true"
          />
        </output>
      )}

      <IntroChatbotHandoff rect={handoffRect} />

      {/* Sur grand écran, centré sous la colonne des niveaux (18rem) de la scène, large de 90 % puis 80 %. */}
      <div className="pointer-events-none absolute bottom-4 left-4 z-10 flex justify-center lg:bottom-5 lg:left-[5%] lg:w-72 xl:left-[10%]">
        <button
          type="button"
          className="btn btn-ghost btn-xs pointer-events-auto h-6 min-h-0 gap-1 px-2 text-[0.7rem] font-normal"
          disabled={isSaving}
          onClick={() =>
            needsSkipConfirmation ? setIsSkipConfirmOpen(true) : onSkip()
          }
        >
          <SkipForward className="size-3" aria-hidden="true" />
          Passer la présentation
        </button>
      </div>
      {isSkipConfirmOpen && (
        <IntroSkipConfirmModal
          isSaving={isSaving}
          onCancel={() => setIsSkipConfirmOpen(false)}
          onConfirm={onSkip}
        />
      )}
    </section>
    </AuthChatbotTransitionContext>
  );
};

export default IntroPresentation;
