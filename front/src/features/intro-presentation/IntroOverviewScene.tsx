import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { ArrowRight, MousePointerClick } from "lucide-react";

import { cn } from "../../utils/cn";
import type { IntroCard } from "./intro-content";
import { OPENING_ANIMATION_MS } from "./intro-dialogue";
import {
  INTRO_LEVELS,
  INTRO_PYRAMID_LEVELS,
  INTRO_PYRAMID_LEVEL_COUNT,
} from "./intro-levels";
import { ScrollTrigger, gsap, prefersReducedMotion } from "./intro-motion";
import type { IntroFormationOption } from "./intro-example-formations";
import IntroFormationSelector from "./IntroFormationSelector";
import {
  FINAL_STACK_ROTATION,
  getIntroStackScale,
  getIntroStackTilt,
  getIntroTextBoost,
} from "./intro-stack-layout";
import IntroChatbot from "./IntroChatbot";
import IntroActivityPreviewModal from "./IntroActivityPreviewModal";
import IntroChildrenStack, {
  type IntroChildrenStackHandle,
} from "./IntroChildrenStack";
import { isWideScreen } from "./is-wide-screen";
import {
  introActivityKind,
  type IntroActivityKind,
} from "./intro-activity-samples";
import IntroLevelDetail from "./IntroLevelDetail";
import IntroLevelRail from "./IntroLevelRail";
import IntroLevelStack from "./IntroLevelStack";
import IntroSceneHeading from "./IntroSceneHeading";
import { INTRO_THEME_PLATE_COLORS } from "./intro-plate-style";
import { useInstanceBranding } from "../../hooks/useInstanceBranding";
import { useIntroGuide } from "./useIntroGuide";

type Props = {
  /** Une carte par niveau : l'élément retenu, ce qu'il contient et ses composants. */
  cards: IntroCard[];
  onSelectChild?: (parentIndex: number, rowIndex: number) => void;
  formationOptions?: readonly IntroFormationOption[];
  selectedFormationId?: string;
  onSelectFormation?: (id: string) => void;
  isSaving: boolean;
  /** Appelé quand l'utilisateur poursuit la découverte après le dernier niveau. */
  onComplete: () => void;
};

/** Palier 0 : présentation et assistant virtuel ; paliers 1 à 7 : un niveau chacun. */
const LAST_STEP = INTRO_PYRAMID_LEVEL_COUNT;
/** Distance de défilement qui sépare deux paliers, en hauteurs de la zone. */
const STEP_HEIGHT_CQH = 70;
const PLATE_DEPTH = 60;
/** Attente après le dernier redimensionnement ; plus courte que celle de l'assistant virtuel, qui se replace ensuite. */
const RESIZE_SETTLE_MS = 100;

const pad = (value: number) => String(value).padStart(2, "0");
/** Décalage vers la gauche de l'assistant à l'introduction, pour qu'il reste dégagé de la pyramide. */
const INTRO_PANEL_OFFSET = 160;
/** Délai après le dernier changement de palier avant que la pyramide soit au repos. */
const SETTLE_MS = 800;
/** Délai entre deux niveaux, où seul un léger mouvement de la pile subsiste. */
const NEXT_LEVEL_MS = 120;
/** Zone réservée à l’assistant virtuel, sous le composant qu'il explique. */
const PANEL_WIDTH = 560;
const PANEL_HEIGHT = 200;
/** Largeur libre minimale, à gauche du détail, pour y loger la bulle et l'avatar de l'assistant virtuel. */
const MIN_FREE_PANEL_WIDTH = 300;
/** Largeur de la zone de placement : celle de l'assistant virtuel (420) plus ses marges. L'assistant est calé à droite de sa zone, le vide reste à gauche. */
const MIN_PANEL_BOX_WIDTH = 460;
/** Hauteur minimale sous la pyramide pour y poser l'assistant virtuel avec sa bulle et ses boutons. */
const MIN_PANEL_BELOW_STACK = 130;
/** Dépassement toléré sous la colonne : le bas de la scène laisse un peu de place avant les repères. */
const PANEL_BOTTOM_SLACK = 20;
/** Hauteur de la ligne du titre de la scène, en haut de la zone. */
const HEADING_ROW_HEIGHT = 60;
/** Largeur du détail du niveau, en part de la colonne, et son plafond en pixels. */
const DETAIL_SHARE = 0.42;
const DETAIL_MAX_WIDTH = 384;
const DETAIL_GAP = 24;
/** Taille de la pile quand la place le permet à côté du détail : celle de l'introduction, pour qu'elle ne s'éloigne pas. */
const STACK_SCALE_WITH_DETAIL = 1;
/** Largeur (px) en deçà de laquelle la pile devient peu lisible : dans une fenêtre courte, elle est agrandie jusque-là si la place le permet. */
const MIN_STACK_VISUAL_PX = 300;
/** Réduction minimale : en deçà, la pile deviendrait illisible, mieux vaut qu'elle déborde un peu. */
const MIN_STACK_SCALE_WITH_DETAIL = 0.7;
/** Largeur occupée à l'écran par la pile inclinée, en unités de la scène (la plus grande plaque en fait 700). */
const STACK_VISUAL_WIDTH = 720;

/**
 * Découverte des niveaux, palier par palier.
 *
 * Au palier 0, aucun niveau n'est sélectionné : la pyramide est vue du dessus
 * (presque en 2D) devant l'encadré « Organisme de formation », dont le nom est
 * affiché en grand, et l’assistant virtuel dialogue. La zone démarre en haut de son
 * défilement, que seuls les boutons et le clavier déplacent. Sa progression
 * pilote une timeline GSAP : la pile s'incline
 * puis se range sur le côté, et le détail du niveau se déploie depuis sa plaque
 * sans toucher aux autres plaques. L’assistant virtuel explique le niveau puis chacun de
 * ses composants.
 */
const IntroOverviewScene = ({
  cards,
  onSelectChild,
  formationOptions,
  selectedFormationId,
  onSelectFormation,
  isSaving,
  onComplete,
}: Props) => {
  const maxStep = Math.max(1, cards.length - 1);
  const maxStepRef = useRef(maxStep);
  useLayoutEffect(() => {
    maxStepRef.current = maxStep;
    ScrollTrigger.refresh();
  }, [maxStep]);
  const { logoUrl, backgroundColor, websiteUrl } = useInstanceBranding();
  // Le fond coloré n'entoure plus que le logo : les plaques reposent sur la page et gardent les couleurs du thème.
  const plateColors = INTRO_THEME_PLATE_COLORS;
  // Aperçu d'un type d'activité ouvert depuis les cartes du dernier niveau.
  const [activityPreview, setActivityPreview] = useState<{
    kind: IntroActivityKind;
    title: string;
  } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const chatbotAnchorRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const childrenStackRef = useRef<IntroChildrenStackHandle>(null);
  const [activeStep, setActiveStep] = useState(0);
  const activeStepRef = useRef(activeStep);
  useLayoutEffect(() => {
    activeStepRef.current = activeStep;
  }, [activeStep]);
  // Change après chaque redimensionnement, pour replacer la zone de l'assistant virtuel.
  const [layoutVersion, setLayoutVersion] = useState(0);
  // Repli de la pyramide en cours, avant d'enregistrer la fin de la présentation.
  const [isClosing, setIsClosing] = useState(false);
  const closeRef = useRef<((done: () => void) => void) | null>(null);
  // L'organisme n'est sélectionné dans le rail qu'à l'apparition de son encadré.
  const [isOrganisationShown, setIsOrganisationShown] = useState(false);

  const columnRef = useRef<HTMLDivElement>(null);
  const formationSelectorRef = useRef<HTMLDivElement>(null);
  // Palier une fois la pyramide immobile : l’assistant virtuel ne se déplace qu'alors,
  // vers la plaque du niveau, et non pendant le défilement.
  const [settledStep, setSettledStep] = useState(0);
  // Élément enfant survolé, dans la pile 3D ou la liste : il ne vaut que pour son palier.
  const [hover, setHover] = useState({ step: 0, row: -1 });
  const hoveredRow = hover.step === settledStep ? hover.row : -1;
  const [panelStyle, setPanelStyle] = useState<CSSProperties | undefined>();

  const settledRef = useRef(0);
  useEffect(() => {
    // Entre deux niveaux, la pyramide ne bouge presque plus : un court délai
    // suffit. Depuis ou vers l'introduction, elle se redresse : on l'attend.
    const delay =
      settledRef.current === 0 || activeStep === 0 ? SETTLE_MS : NEXT_LEVEL_MS;
    const timer = setTimeout(() => {
      settledRef.current = activeStep;
      setSettledStep(activeStep);
    }, delay);
    return () => clearTimeout(timer);
  }, [activeStep]);

  // L’assistant virtuel attend la fin de l'ouverture animée pour ne pas la saccader.
  const [isChatbotReady, setIsChatbotReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(
      () => setIsChatbotReady(true),
      prefersReducedMotion() ? 0 : OPENING_ANIMATION_MS,
    );
    return () => clearTimeout(timer);
  }, []);

  // L’assistant virtuel explique le niveau, puis chacun de ses composants l'un après l'autre.
  const settledCard = settledStep >= 1 ? cards[settledStep] : undefined;
  const guide = useIntroGuide(
    (settledCard?.details.length ?? 0) + 1,
    `level-${settledStep}-${settledCard?.title ?? ""}`,
  );
  const activeDetail = settledCard ? guide.step - 1 : -1;
  const detailMessage =
    settledCard && activeDetail >= 0
      ? settledCard.details[activeDetail]?.explanation
      : undefined;
  const isDetailShown = settledStep >= 1 && activeStep >= 1;

  // Au palier d'un niveau, la zone de l’assistant virtuel se pose sous le composant expliqué
  // ; au palier 0, elle reprend sa place de départ.
  useLayoutEffect(() => {
    const column = columnRef.current;
    const detail = detailRef.current;
    const stage = stageRef.current;
    if (!isDetailShown || !column || !detail || !stage || !settledCard) {
      const title =
        settledStep === 0
          ? stage?.querySelector<HTMLElement>(".intro-organisation-fade b")
          : null;
      const railItems = stage?.querySelectorAll<HTMLElement>(
        ".intro-rail-item:not([hidden])",
      );
      const firstItem = railItems?.[0];
      const lastItem = railItems?.[railItems.length - 1];
      if (column && title && firstItem && lastItem) {
        // L'en-tête occupe le haut de la page : l'espace libre est sous l'arborescence.
        const columnRect = column.getBoundingClientRect();
        const left =
          firstItem.getBoundingClientRect().left -
          columnRect.left -
          INTRO_PANEL_OFFSET;
        const top = Math.min(
          lastItem.getBoundingClientRect().bottom - columnRect.top + 8,
          columnRect.height - MIN_PANEL_BELOW_STACK,
        );
        setPanelStyle({
          left,
          top,
          width: PANEL_WIDTH - 40,
          height: Math.min(
            PANEL_HEIGHT,
            columnRect.height + PANEL_BOTTOM_SLACK - top,
          ),
          right: "auto",
          margin: 0,
        });
      } else if (column && title) {
        // Introduction : la zone de l’assistant virtuel occupe le vide entre la ligne du titre de
        // la scène et le titre de l'organisme, calée à droite : il démarre loin de la pyramide.
        const columnRect = column.getBoundingClientRect();
        const titleRect = title.getBoundingClientRect();
        const width = Math.min(PANEL_WIDTH, columnRect.width);
        const top = Math.max(
          (stage?.getBoundingClientRect().top ?? columnRect.top) -
            columnRect.top +
            HEADING_ROW_HEIGHT,
          0,
        );
        setPanelStyle({
          left: columnRect.width - width,
          top,
          width,
          height: Math.min(
            PANEL_HEIGHT,
            titleRect.top - columnRect.top - top - 8,
          ),
          right: "auto",
          margin: 0,
        });
      } else {
        setPanelStyle(undefined);
      }
      return;
    }
    const targetId =
      activeDetail >= 0 ? settledCard.details[activeDetail]?.id : undefined;
    const target =
      (targetId
        ? detail.querySelector<HTMLElement>(`[data-intro-detail="${targetId}"]`)
        : null) ?? detail.querySelector<HTMLElement>("header");
    // Détail plus haut que sa zone : la partie expliquée y est amenée avant de placer l'assistant.
    // Seule cette zone défile, `scrollIntoView` déplacerait aussi la scène et changerait de palier.
    const wrap = detail.parentElement;
    if (wrap && target) {
      const visible = wrap.getBoundingClientRect();
      const { top, bottom } = target.getBoundingClientRect();
      if (bottom > visible.bottom) wrap.scrollTop += bottom - visible.bottom + 12;
      else if (top < visible.top) wrap.scrollTop -= visible.top - top;
    }
    const columnRect = column.getBoundingClientRect();
    const detailRect = detail.getBoundingClientRect();
    const targetRect = (target ?? detail).getBoundingClientRect();
    const width = Math.min(PANEL_WIDTH, columnRect.width);
    const left = Math.min(
      Math.max(
        targetRect.left + targetRect.width / 2 - columnRect.left - width / 2,
        0,
      ),
      columnRect.width - width,
    );
    const below = detailRect.bottom - columnRect.top + 12;
    if (below + PANEL_HEIGHT <= columnRect.height) {
      setPanelStyle({
        left,
        top: below,
        width,
        height: PANEL_HEIGHT,
        right: "auto",
        margin: 0,
      });
      return;
    }
    // Sous un détail haut, il ne reste pas de place en bas : l'assistant prend l'espace libre à gauche du
    // détail, sous le choix de la formation, et se glisse entre les plaques et les boutons de la pyramide.
    // Le détail est mesuré comme le fait la pyramide, car son rectangle bouge pendant son apparition.
    const freeWidth =
      columnRect.width -
      Math.min(columnRect.width * DETAIL_SHARE, DETAIL_MAX_WIDTH) -
      DETAIL_GAP;
    if (isWideScreen() && freeWidth >= MIN_FREE_PANEL_WIDTH) {
      const selectorBottom =
        formationSelectorRef.current?.getBoundingClientRect().bottom ??
        columnRect.top;
      // De préférence sous la pyramide ; sans assez de hauteur, dans toute la zone libre, entre ses plaques.
      const plates = Array.from(
        stage?.querySelectorAll<HTMLElement>(
          ".intro-plate, .intro-child-plate, .intro-child-layer",
        ) ?? [],
      );
      const stackBottom = Math.max(
        selectorBottom,
        ...plates.map((plate) => plate.getBoundingClientRect().bottom),
      );
      const belowStack = Math.max(stackBottom - columnRect.top + 8, 0);
      const freeTop =
        columnRect.height + PANEL_BOTTOM_SLACK - belowStack >=
        MIN_PANEL_BELOW_STACK
          ? belowStack
          : Math.max(selectorBottom - columnRect.top + 8, 0);
      const freePanelWidth = Math.max(
        Math.min(freeWidth, PANEL_WIDTH),
        MIN_PANEL_BOX_WIDTH,
      );
      setPanelStyle({
        // Zone plus large que la place libre : elle déborde à gauche, là où il n'y a que le vide de la zone.
        left:
          freeWidth >= freePanelWidth
            ? (freeWidth - freePanelWidth) / 2
            : freeWidth - freePanelWidth,
        top: freeTop,
        width: freePanelWidth,
        height: columnRect.height + PANEL_BOTTOM_SLACK - freeTop,
        right: "auto",
        margin: 0,
      });
      return;
    }
    setPanelStyle({
      left,
      top: Math.max(detailRect.top - columnRect.top - PANEL_HEIGHT - 12, 0),
      width,
      height: PANEL_HEIGHT,
      right: "auto",
      margin: 0,
    });
  }, [isDetailShown, settledCard, settledStep, activeDetail, isChatbotReady, layoutVersion]);

  // Le détail se déploie depuis la plaque : il s'étire vers la droite, puis ses
  // parties apparaissent l'une après l'autre. Rien ne bouge dans la pyramide.
  useLayoutEffect(() => {
    const detail = detailRef.current;
    if (!detail || !isDetailShown || prefersReducedMotion()) return;
    const context = gsap.context(() => {
      gsap.fromTo(
        detail,
        { scaleX: 0.35, opacity: 0, x: -56, transformOrigin: "0% 50%" },
        { scaleX: 1, opacity: 1, x: 0, duration: 0.7, ease: "power3.out" },
      );
      gsap.from(".intro-detail-part", {
        opacity: 0,
        y: 14,
        duration: 0.45,
        delay: 0.25,
        stagger: 0.07,
        ease: "power2.out",
      });
    }, detail.parentElement ?? detail);
    return () => context.revert();
  }, [isDetailShown, settledStep]);

  useEffect(() => {
    const scroller = scrollRef.current;
    const spacer = spacerRef.current;
    const stage = stageRef.current;
    if (!scroller || !spacer || !stage) return;

    // Positions et tailles sont calculées sur les dimensions du moment : la timeline est
    // reconstruite quand la fenêtre est redimensionnée.
    const buildTimeline = () => {
      const stack = stage.querySelector<HTMLElement>(".intro-stack");
      const plates = gsap.utils.toArray<HTMLElement>(".intro-plate", stage);
      const organisation = stage.querySelector<HTMLElement>(
        ".intro-organisation",
      );
      const timeline = gsap.timeline({
        paused: true,
        defaults: { ease: "none" },
      });

        // L'encadré de l'organisme s'efface dès le premier palier ; les
        // plaques, qui reposent alors sur la page, reprennent les couleurs du thème.
        timeline.to(organisation, { autoAlpha: 0, duration: 0.5 }, 0.1);
        timeline.set(
          stage.querySelector(".intro-plate-scope"),
          {
            "--intro-glass": INTRO_THEME_PLATE_COLORS.glass,
            "--intro-plate-text": INTRO_THEME_PLATE_COLORS.text,
          },
          0.3,
        );
        // La pile se redresse vers le lecteur, d'abord vite puis doucement.
        timeline.to(stack, { rotationX: 54, rotation: -12, duration: 1 }, 0);
        // La pyramide remonte en haut de la zone et se range sur la gauche, avec une
        // réduction légère : le détail du niveau prend la place libérée à droite.
        const column = columnRef.current;
        const container = stack?.parentElement;
        const columnWidth = column?.clientWidth ?? 0;
        // Échelle réelle de la scène, calculée comme `IntroLevelStack` à partir de la zone disponible : au
        // montage, la scène n'a pas encore pris cette échelle et sa taille affichée n'est pas fiable.
        const area = container?.parentElement?.getBoundingClientRect();
        const unit =
          area && area.width > 0 && area.height > 0
            ? getIntroStackScale(area.width, area.height)
            : 1;
        // Dès que la scène est sur deux colonnes, le détail occupe la droite : la pile se range à gauche et
        // se réduit pour tenir dans la place restante, même dans une fenêtre moyenne.
        const sideBySide = isWideScreen() && unit > 0;
        const detailWidth = Math.min(
          columnWidth * DETAIL_SHARE,
          DETAIL_MAX_WIDTH,
        );
        const shift = sideBySide ? (detailWidth + DETAIL_GAP) / 2 / unit : 0;
        const freeWidth = columnWidth - detailWidth - DETAIL_GAP;
        const stackScale = sideBySide
          ? Math.min(
              Math.max(
                STACK_SCALE_WITH_DETAIL,
                MIN_STACK_VISUAL_PX / (unit * STACK_VISUAL_WIDTH),
              ),
              Math.max(
                MIN_STACK_SCALE_WITH_DETAIL,
                freeWidth / (unit * STACK_VISUAL_WIDTH),
              ),
            )
          : 1;
        const stackX = -shift;
        timeline.to(
          stack,
          {
            y: -70,
            x: stackX,
            scale: stackScale,
            duration: 1,
          },
          0,
        );
        // Le point de fuite suit la pile horizontalement : décentrée, elle serait vue de biais et ses bords
        // pencheraient. Centre de la scène : 350 px.
        timeline.to(
          stage.querySelector(".intro-plate-scope"),
          { perspectiveOrigin: `${350 + stackX}px 50%`, duration: 1 },
          0,
        );
        const pixelRatio = window.devicePixelRatio || 1;
        const visualScale = unit * stackScale;
        stage
          .querySelector<HTMLElement>(".intro-plate-scope")
          ?.style.setProperty("--intro-text-boost", String(getIntroTextBoost(visualScale, pixelRatio)));
        timeline.to(
          stack,
          {
            rotationX: getIntroStackTilt(visualScale, pixelRatio),
            rotation: FINAL_STACK_ROTATION,
            // La pile atteint sa position à l'avant-dernier niveau : elle ne tourne plus en arrivant aux activités.
            duration: LAST_STEP - 2,
          },
          1,
        );
        // La timeline garde un palier par niveau.
        timeline.set(stack, {}, LAST_STEP);
        // Dès le premier niveau, les plaques des niveaux suivants s'affaissent sur la
        // formation, qui reste visible et sert de première couche à la pile des
        // éléments du niveau, rangée au même endroit sur le côté.
        timeline.to(
          plates.slice(1),
          { autoAlpha: 0, z: 0, duration: 0.8, ease: "power2.in" },
          0.2,
        );

      return timeline;
    };
    let timeline: ReturnType<typeof buildTimeline>;

    const context = gsap.context(() => {
      const reduced = prefersReducedMotion();
      const stack = stage.querySelector<HTMLElement>(".intro-stack");
      const tilt = stage.querySelector<HTMLElement>(".intro-tilt");
      const plates = gsap.utils.toArray<HTMLElement>(".intro-plate", stage);
      const organisationFade = stage.querySelector<HTMLElement>(
        ".intro-organisation-fade",
      );
      const hint = stage.querySelector<HTMLElement>(".intro-scroll-hint");

      // Pile vue du dessus, presque en 2D, plaques posées en profondeur.
      // Légère inclinaison : à plat, les libellés des couches se chevaucheraient ; la profondeur les décale.
      gsap.set(stack, { rotationX: 20, rotation: 0 });
      plates.forEach((plate, index) =>
        gsap.set(plate, { z: index * PLATE_DEPTH }),
      );

      if (!reduced) {
        // Mouvement de caméra de bas en haut : on part du côté de la pyramide,
        // vue rasante en gradins, puis la caméra monte jusqu'à la vue du dessus.
        gsap.from(tilt, {
          rotationX: 38,
          duration: 2.4,
          delay: 0.2,
          ease: "power2.inOut",
        });
        // Séquence d'ouverture, au rythme de la vidéo de présentation : chaque
        // plaque tombe en profondeur en tournant, pendant que sa ligne de
        // l'arborescence glisse depuis le bord gauche vers son retrait en se
        // retournant, puis son icône pulse brièvement.
        const STAGGER = 0.2;
        const START = 0.2;
        // L'encadré de l'organisme apparaît en fin de séquence ; sa
        // ligne dans l'arborescence glisse en même temps que lui.
        const [organisationItem, ...levelItems] =
          gsap.utils.toArray<HTMLElement>(".intro-rail-item", stage);
        // Dans la cadence de l'arborescence, juste après le dernier niveau :
        // aucune pause entre les lignes.
        const FRAME_DELAY = START + levelItems.length * STAGGER;
        const slideIn = (
          items: HTMLElement[],
          delay: number,
          withPulse = true,
        ) => {
          // Fondu bref et mouvement continu, séparés : un fondu porté par la
          // courbe du mouvement laisse la ligne invisible puis la fait surgir.
          gsap.from(items, {
            opacity: 0,
            duration: 0.35,
            delay,
            ease: "power1.out",
            stagger: STAGGER,
          });
          gsap.from(items, {
            x: (_index: number, item: HTMLElement) =>
              -Number.parseFloat(getComputedStyle(item).marginLeft),
            force3D: true,
            lazy: false,
            duration: 0.9,
            delay,
            ease: "power3.out",
            stagger: STAGGER,
          });
          if (!withPulse) return;
          gsap.to(
            items.flatMap((item) =>
              Array.from(item.querySelectorAll(".intro-rail-icon")),
            ),
            {
              scale: 1.14,
              force3D: true,
              duration: 0.22,
              delay: delay + 0.45,
              yoyo: true,
              repeat: 1,
              ease: "sine.inOut",
              stagger: STAGGER,
            },
          );
        };
        gsap.from(plates, {
          opacity: 0,
          z: (index: number) => index * PLATE_DEPTH + 520,
          rotation: (index: number) => (index % 2 ? 24 : -24),
          x: (index: number) => (index % 2 ? 24 : -24) * 3,
          duration: 0.75,
          delay: START,
          ease: "back.out(1.3)",
          stagger: STAGGER,
        });
        slideIn(levelItems, START);
        // Pas de pulsation pour l'organisme : il glisse simplement avec son encadré.
        slideIn([organisationItem], FRAME_DELAY, false);
        gsap.from([organisationFade, hint], {
          opacity: 0,
          duration: 0.8,
          delay: FRAME_DELAY,
          ease: "power1.out",
          // L'organisme est sélectionné à l'apparition de son encadré ; le fondu
          // du rail se joue pendant celui de l'encadré.
          onStart: () => setIsOrganisationShown(true),
        });
      } else {
        setIsOrganisationShown(true);
      }

      // La zone démarre en haut : chaque palier correspond à une position plus basse.
      scroller.scrollTop = 0;

      // Repli de fin : la pile s'écrase sur la plaque de la formation, les plus hautes
      // plaques d'abord, puis la fin de la présentation est enregistrée.
      closeRef.current = (done) => {
        // La plaque de la formation reste : c'est elle qui reçoit l'écrasement, et
        // la dernière image doit être une plaque à plat, pas une pile de plaques.
        const base = stage.querySelector(".intro-plate");
        const crushed = gsap.utils
          .toArray<HTMLElement>(
            ".intro-child-layer, .intro-child-plate, .intro-layer-plate, .intro-plate",
            stage,
          )
          .filter((plate) => plate !== base);
        const stagger = { each: 0.08, from: "end" } as const;
        const closing = gsap.timeline({ onComplete: done });
        closing.to(
          crushed,
          { z: 0, duration: 0.7, ease: "power3.in", stagger },
          0,
        );
        // Chaque plaque se fond dans la formation en la touchant.
        closing.to(
          crushed,
          { opacity: 0, duration: 0.2, ease: "power1.in", stagger },
          0.5,
        );
        // Tout le reste de la scène (arborescence, détail, plaque, commandes) s'estompe
        // d'un même fondu, lancé juste avant la fin de l'écrasement pour l'enchaîner.
        closing.to(
          scroller,
          { opacity: 0, duration: 0.5, ease: "power1.inOut" },
          ">-0.35",
        );
      };

      ScrollTrigger.create({
        trigger: spacer,
        scroller,
        start: "top top",
        end: "bottom bottom",
        snap: {
          snapTo: (value: number) =>
            Math.round(value * maxStepRef.current) / maxStepRef.current,
          // Le palier le plus proche, quelle que soit la vitesse du geste.
          directional: false,
          inertia: false,
          duration: { min: 0.2, max: 0.5 },
          ease: "power1.inOut",
        },
        onUpdate: (self) => {
          const progress = (self.progress * maxStepRef.current) / LAST_STEP;
          setActiveStep(Math.round(progress * LAST_STEP));
          if (reduced) {
            timeline.progress(progress);
            return;
          }
          gsap.to(timeline, {
            progress,
            duration: 0.6,
            ease: "power1.out",
            overwrite: true,
          });
        },
      });

      timeline = buildTimeline();
    }, stage);

    let resizeTimer: number | undefined;
    let stepToKeep = 0;
    const handleResize = () => {
      // Le palier est relevé au début du geste : le redimensionnement déplace lui-même le défilement.
      if (resizeTimer === undefined) stepToKeep = activeStepRef.current;
      else window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = undefined;
        // Retour à l'état de départ, pour que les nouvelles valeurs partent des mêmes repères.
        gsap.killTweensOf(timeline);
        timeline.progress(0);
        timeline.kill();
        timeline = buildTimeline();
        const distance = scroller.scrollHeight - scroller.clientHeight;
        scroller.scrollTop = (distance / maxStepRef.current) * stepToKeep;
        timeline.progress(stepToKeep / LAST_STEP);
        setActiveStep(stepToKeep);
        setLayoutVersion((version) => version + 1);
      }, RESIZE_SETTLE_MS);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      window.clearTimeout(resizeTimer);
      closeRef.current = null;
      timeline.kill?.();
      context.revert();
    };
  }, []);

  const handleComplete = () => {
    if (isClosing) return;
    if (prefersReducedMotion() || !closeRef.current) {
      onComplete();
      return;
    }
    setIsClosing(true);
    closeRef.current(onComplete);
  };

  const goToStep = (step: number) => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const clamped = Math.min(Math.max(step, 0), maxStep);
    const distance = scroller.scrollHeight - scroller.clientHeight;
    scroller.scrollTo({
      top: (distance / maxStep) * clamped,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = {
      ArrowUp: -1,
      PageUp: -1,
      ArrowDown: 1,
      PageDown: 1,
    };
    const move = moves[event.key];
    if (move === undefined || isClosing) return;
    event.preventDefault();
    goToStep(activeStep + move);
  };

  const levelIndex = activeStep - 1;
  const level = INTRO_PYRAMID_LEVELS[levelIndex];
  const isLast = activeStep >= maxStep;

  return (
    // Le défilement n'est que programmatique (`overflow-hidden`) : la molette et le tactile ne changent pas de
    // palier. La zone reste atteignable au clavier, dont les flèches en changent.
    <div
      ref={scrollRef}
      tabIndex={0}
      role="region"
      aria-label="Découverte des niveaux, choisissez un niveau ou utilisez les flèches du clavier"
      onKeyDown={handleKeyDown}
      className={cn(
        "absolute inset-0 overflow-hidden [container-type:size]",
        // Pendant le repli, aucun clic ne doit interrompre l'animation.
        isClosing && "pointer-events-none",
      )}
    >
      <div
        ref={spacerRef}
        style={{ height: `${100 + maxStep * STEP_HEIGHT_CQH}cqh` }}
      >
        <div
          ref={stageRef}
          className={cn(
            "sticky top-0 flex h-[100cqh] flex-col px-4 pb-28 pt-10 sm:px-8",
          )}
        >
          <p className="sr-only" aria-live="polite">
            {level
              ? `${level.label} : ${level.explanation}`
              : "Comment s'organisent vos contenus ?"}
          </p>

          {/* Même largeur et même hauteur que les en-têtes des autres pages. Les explications des niveaux
              sont dites par l’assistant virtuel. */}
          <div className="absolute left-1/2 top-4 z-20 w-[90cqw] -translate-x-1/2 md:top-[8vh] xl:w-[80cqw]">
            <IntroSceneHeading>
              {/* Toujours en place, masqué au palier 0 : l'en-tête garde la même hauteur. */}
              <div
                ref={formationSelectorRef}
                className={cn(activeStep < 1 && "invisible")}
              >
                {formationOptions &&
                selectedFormationId &&
                onSelectFormation ? (
                  <IntroFormationSelector
                    compact
                    options={formationOptions}
                    selectedId={selectedFormationId}
                    onSelect={(id) => {
                      onSelectFormation(id);
                      goToStep(1);
                    }}
                  />
                ) : null}
              </div>
            </IntroSceneHeading>
          </div>

          <div className="grid min-h-0 w-[90cqw] flex-1 items-center gap-6 self-center lg:grid-cols-[18rem_1fr] xl:w-[80cqw]">
            <IntroLevelRail
              activeIndex={
                activeStep === 0 && !isOrganisationShown ? -1 : activeStep
              }
              selectableUpTo={maxStep}
              onSelect={goToStep}
            />
            <div
              ref={columnRef}
              className="relative flex min-w-0 flex-col items-center self-stretch"
            >
              {/* Place de l'en-tête, posé au-dessus sur toute la largeur de la page. */}
              <div className="min-h-24 w-full shrink-0 lg:min-h-[calc(8vh+3.25rem)]" />
              {/* Zone réservée à l’assistant virtuel : le calcul de placement de l'onboarding
                  ignore la pyramide 3D et le restreint à l'espace de ce panneau,
                  vide entre le titre et la pyramide. */}
              <div
                data-onboarding-panel
                data-onboarding-panel-fixed
                aria-hidden="true"
                style={panelStyle}
                className={cn(
                  "pointer-events-none absolute inset-x-0 mx-auto top-20 h-52 w-full max-w-xl",
                )}
              >
                <div ref={chatbotAnchorRef} />
              </div>
              {/* Sous `lg`, la zone est courte et basse : la scène est un peu remontée pour ne pas passer sous l'indication du bas, sans recouvrir le titre que son logo et son libellé surplombent. */}
              <div className="flex min-h-0 w-full flex-1 items-center justify-center max-lg:-translate-y-12">
                <IntroLevelStack
                  activeIndex={levelIndex}
                  visibleLevelCount={maxStep}
                  organisationName={cards[0].title}
                  websiteUrl={websiteUrl}
                  logoUrl={logoUrl}
                  backgroundColor={backgroundColor}
                  plateColors={plateColors}
                  onSelect={(index) => goToStep(index + 1)}
                >
                  <IntroChildrenStack
                    ref={childrenStackRef}
                    card={settledCard}
                    // Dès le retour vers l'introduction, les cartes s'effacent sans attendre
                    // que la pyramide soit au repos : elle se redresse déjà sous elles.
                    levelIndex={activeStep >= 1 ? settledStep : 0}
                    highlightedRow={hoveredRow}
                    onHighlightRow={(row) =>
                      setHover({ step: settledStep, row })
                    }
                    onSelectLevel={goToStep}
                    onSelectChild={(rowIndex) => {
                      onSelectChild?.(settledStep, rowIndex);
                      goToStep(settledStep + 1);
                    }}
                  />
                </IntroLevelStack>
              </div>
              {isDetailShown && settledCard ? (
                <>
                  <div
                    className={cn(
                      "intro-detail-wrap mt-4 w-full lg:absolute lg:right-0 lg:top-32 lg:z-10 lg:mt-0 lg:w-[min(42%,24rem)]",
                      // Fenêtre basse : le détail défile plutôt que de passer sous l'indication de défilement et le compteur.
                      "lg:max-h-[calc(100%-14rem)] lg:overflow-y-auto lg:overscroll-contain lg:pb-3 lg:pr-1 lg:[scrollbar-width:thin]",
                      // La barre de défilement ne se montre qu'au survol, ou quand le clavier est dans le détail.
                      "lg:[scrollbar-color:transparent_transparent] lg:hover:[scrollbar-color:color-mix(in_oklab,var(--color-base-content)_35%,transparent)_transparent] lg:focus-within:[scrollbar-color:color-mix(in_oklab,var(--color-base-content)_35%,transparent)_transparent]",
                    )}
                  >
                    <IntroLevelDetail
                      ref={detailRef}
                      card={settledCard}
                      index={settledStep}
                      activeDetail={activeDetail}
                      highlightedRow={hoveredRow}
                      onHighlightRow={(row) =>
                        setHover({ step: settledStep, row })
                      }
                      // Même effet qu'un clic sur la carte correspondante de la pyramide.
                      onSelectRow={(row) => {
                        if (settledStep < INTRO_LEVELS.length - 1) {
                          childrenStackRef.current?.selectRow(row);
                          return;
                        }
                        const title = settledCard.rows[row]?.title;
                        const kind = title
                          ? introActivityKind(title)
                          : undefined;
                        if (title && kind) setActivityPreview({ kind, title });
                      }}
                    />
                  </div>
                </>
              ) : null}
            </div>
          </div>

          {/* Ancrés au bas de la scène, sur la même grille que la colonne de la pyramide : ils
              restent visibles et centrés sur elle, quelle que soit la hauteur de la fenêtre. */}
          <div className="pointer-events-none absolute bottom-5 left-1/2 z-30 grid w-[90cqw] -translate-x-1/2 gap-6 lg:grid-cols-[18rem_1fr] xl:w-[80cqw]">
            <div className="col-start-1 flex flex-col items-center gap-3 lg:col-start-2">
              <p
                className={cn(
                  "intro-scroll-hint flex max-w-full items-center justify-center gap-2 text-center text-sm text-base-content/80",
                  activeStep >= maxStep && "invisible",
                )}
              >
                <MousePointerClick className="size-4 shrink-0" aria-hidden="true" />
                Cliquez sur un niveau pour le découvrir
              </p>
              {/* Numérotation du palier. */}
              <p
                className="text-sm tabular-nums"
                aria-label={`Palier ${activeStep} sur ${maxStep}`}
              >
                <span className="text-xl font-bold text-primary">
                  {pad(activeStep)}
                </span>
                <span className="text-base-content/60"> / {pad(maxStep)}</span>
              </p>
            </div>
          </div>

          <IntroActivityPreviewModal
            kind={activityPreview?.kind ?? null}
            title={activityPreview?.title ?? ""}
            onClose={() => setActivityPreview(null)}
          />

          {/* Monté dès l'ouverture : il reprend sa place de la séquence 3D, puis glisse vers la sienne une fois l'ouverture animée terminée. */}
          <IntroChatbot
            scopeRef={chatbotAnchorRef}
            step={settledStep}
            detailMessage={detailMessage}
            levelDetailMessages={settledCard?.details.map(
              (detail) => detail.explanation,
            )}
            guide={guide}
            onContinue={() =>
              settledStep >= maxStep
                ? handleComplete()
                : goToStep(settledStep + 1)
            }
          />

          {/* En bas à droite, au dernier niveau seulement : « Continuer la découverte » termine la présentation.
              Pour avancer ou reculer, l’assistant virtuel propose « Précédent », « Suivant » et « Continuer »,
              et les flèches du clavier restent disponibles. */}
          {isLast ? (
            <div className="absolute bottom-4 right-4 flex items-center gap-2 sm:right-8">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={isSaving || isClosing}
                onClick={handleComplete}
              >
                Continuer la découverte
                {isSaving || isClosing ? (
                  <span
                    className="loading loading-spinner loading-xs"
                    aria-hidden="true"
                  />
                ) : (
                  <ArrowRight className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default IntroOverviewScene;
