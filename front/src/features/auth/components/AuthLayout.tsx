import AuthChatbotProvider from "./AuthChatbotProvider";
import AuthLogoCaption from "./AuthLogoCaption";
import AuthHeaderSpacer from "./AuthHeaderSpacer";
import { motion, useReducedMotion } from "motion/react";
import AuthAnimatedLogo from "./AuthAnimatedLogo";
import AndriaLogoLightMode from "../../../assets/andria-logo/logo-lightmode.svg";
import AndriaLogoDarkMode from "../../../assets/andria-logo/logo-darkmode.svg";
import { useCallback, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from "react";
import { Sun, Moon, LogOut } from "lucide-react";
import { ThemeContext } from "../../../store/ThemeProvider";
import { AuthContext } from "../../../store/AuthProvider";
import { useDemoMode } from "../../../store/DemoContext";
import { useAuthBackground } from "../hooks/useAuthBackground";
import LoginRightColumn from "./LoginRightColumn";
import LoginGuard from "../../../components/guards/LoginGuard";
import { useLocation, useNavigate } from "react-router";
import { profileApi } from "../../profile/api/profile.api";
import { INSTANCE_LOGO, INSTANCE_LOGO_COLOR } from "../../../config/urls";
import { cn } from "../../../utils/cn";
import ReleaseNotesModal from "../../../components/UI/ReleaseNotesModal";
import { currentRelease } from "../../../config/release-notes";
import { AuthHeaderActionContext } from "./AuthHeaderActionContext";
import { AuthIntroContext } from "./AuthIntroContext";
import { AuthExitContext } from "./AuthExitContext";
import SidebarSkeleton from "../../../components/loaders/SidebarSkeleton";
import { markSidebarSkeletonShown } from "../../../components/loaders/sidebar-skeleton-handoff";
import { isIntroStillPending } from "../../intro-presentation/intro-presentation-status";
import { setIntroFirstRunHint } from "../../intro-presentation/intro-first-run-hint";
import { AuthChatbotTransitionContext, type ChatbotMemory, type ChatbotMemoryAccess } from "./AuthChatbotTransitionContext";

/** Le panneau de droite glisse hors de l'écran, puis la partie gauche s'efface. */
const EXIT_DURATION_MS = 1400;
const EXIT_COLUMN_TRANSITION =
  "translate 1.1s cubic-bezier(0.65, 0, 0.35, 1), opacity 0.7s ease 0.6s";

const AuthLayout = ({ children, setupStyle = false }: PropsWithChildren<{ setupStyle?: boolean }>) => {
  const reduceMotion = useReducedMotion();
  const chatbotPosition = useRef<ChatbotMemory>({ position: null, gesture: null, introAvatar: null });
  const chatbotMemory = useMemo<ChatbotMemoryAccess>(() => ({
    getPosition: () => chatbotPosition.current.position,
    setPosition: position => { chatbotPosition.current.position = position; },
    getGesture: () => chatbotPosition.current.gesture,
    setGesture: gesture => { chatbotPosition.current.gesture = gesture; },
    getIntroAvatar: () => chatbotPosition.current.introAvatar,
    setIntroAvatar: rect => { chatbotPosition.current.introAvatar = rect; },
  }), []);
  const { theme, toggleTheme } = useContext(ThemeContext);
  const { isLoggedIn, isAppInitialized, logout, user } = useContext(AuthContext);
  const { isConfigLoaded, demoMode } = useDemoMode();
  const isSessionLoading = !(isAppInitialized && isConfigLoaded);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showReleaseNotes, setShowReleaseNotes] = useState(false);
  const [headerActionHost, setHeaderActionHost] = useState<HTMLDivElement | null>(null);
  const { pathname } = useLocation();
  const [introActive, setIntroActive] = useState(() => pathname === "/init" || pathname === "/student/onboarding" || pathname === "/staff/onboarding");
  // Le glissement de fin d'intro n'est joué que si l'intro a réellement été affichée : au rechargement en cours de parcours, l'état initial est seulement une hypothèse.
  const [introPlayed, setIntroPlayed] = useState(false);
  const updateIntroActive = useCallback((active: boolean) => {
    if (active) setIntroPlayed(true);
    setIntroActive(active);
  }, []);
  const { background, isFailed } = useAuthBackground(theme);
  // Toute connexion joue la sortie ; LoginGuard la coupe quand un onboarding suit.
  const isExitAnimated = !reduceMotion && !demoMode && Boolean(user);
  const isIntroPending = isIntroStillPending(user?.onboarding?.status ?? "pending");
  const [isLeaving, setIsLeaving] = useState(false);
  const exitRef = useRef<Promise<void> | null>(null);
  const playExit = useCallback(() => {
    if (!isExitAnimated) return Promise.resolve();
    exitRef.current ??= new Promise<void>((resolve) => {
      setIsLeaving(true);
      // L'écran de chargement qui peut suivre reste uni, comme la séquence qu'il précède.
      if (isIntroPending) setIntroFirstRunHint(true);
      window.setTimeout(resolve, EXIT_DURATION_MS);
    });
    return exitRef.current;
  }, [isExitAnimated, isIntroPending]);
  const authExit = useMemo(
    () => ({ isAnimated: isExitAnimated, play: playExit }),
    [isExitAnimated, playExit],
  );
  // La barre latérale de l'application glisse en squelette depuis la gauche pendant que la page s'efface ;
  // à la première présentation, la barre est masquée sur bureau : rien à annoncer.
  const showsSidebarSkeleton = isLeaving && !isIntroPending;
  useEffect(() => {
    if (showsSidebarSkeleton) markSidebarSkeletonShown();
  }, [showsSidebarSkeleton]);
  // L'assistant virtuel est posé hors de la page : il s'efface avec la partie gauche.
  useEffect(() => {
    if (!isLeaving) return;
    document
      .querySelectorAll<HTMLElement>('[data-chatbot-placement="page"]')
      .forEach((element) => {
        element.animate?.([{ opacity: 1 }, { opacity: 0 }], {
          duration: 600,
          delay: 500,
          fill: "forwards",
        });
      });
  }, [isLeaving]);
  const navigate = useNavigate();
  const isStudentOnboarding = pathname === "/student/onboarding";
  const isStaffOnboarding = pathname === "/staff/onboarding";
  const isOnboarding = isStudentOnboarding || isStaffOnboarding;
  const isInstanceSetup = pathname === "/instance-setup";
  const isAccountActivation = pathname === "/register";
  const isAdminInit = pathname === "/init";
  const hasSetupLayout = isAdminInit || pathname === "/confirm-email" || setupStyle;
  const isOnboardingLayout = isOnboarding || isInstanceSetup || isAccountActivation || hasSetupLayout;
  const usesSetupWidth = isInstanceSetup || isAccountActivation || hasSetupLayout;
  const fullIntro = introActive && (isAdminInit || isOnboarding) && !reduceMotion;
  const showOrganizationName =
    pathname === "/login" || pathname === "/reset-password";
  const shouldLoadBranding = showOrganizationName || isOnboarding;
  const [organizationName, setOrganizationName] = useState<string | null>(null);
  const [hasOrganizationLogo, setHasOrganizationLogo] = useState(false);
  const [organizationLogoBackground, setOrganizationLogoBackground] = useState("#ffffff");

  useEffect(() => {
    if (!shouldLoadBranding) return;
    let active = true;

    profileApi.queries
      .getInstanceSettings()
      .then(({ name, hasLogo }) => {
        if (!active) return;
        setOrganizationName(name.trim() || "ANDRIA");
        setHasOrganizationLogo(hasLogo);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [shouldLoadBranding]);

  useEffect(() => {
    if (!isOnboarding || !hasOrganizationLogo) return;
    const controller = new AbortController();
    fetch(INSTANCE_LOGO_COLOR, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Couleur du logo indisponible");
        return response.text();
      })
      .then((color) => {
        const savedColor = color.trim();
        if (/^#[0-9a-f]{6}$/i.test(savedColor)) {
          setOrganizationLogoBackground(savedColor);
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [isOnboarding, hasOrganizationLogo]);

  return (
    <div className={cn("relative min-h-screen w-full font-inter bg-base-100 flex", isOnboardingLayout ? "py-4 lg:items-center lg:py-0" : "py-12")}>
      <div className={cn("grid grid-cols-1 lg:grid-cols-2 w-full overflow-x-clip", isOnboardingLayout && "lg:h-[85vh] lg:min-h-[600px]")}>
        <div
          data-auth-column
          className={cn("relative flex flex-col items-center px-8 w-full h-full ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none", introPlayed && "transition-transform duration-1100", fullIntro || isLeaving ? "lg:translate-x-1/2" : "lg:translate-none", isOnboardingLayout ? "min-h-[calc(100vh-2rem)] lg:min-h-0 lg:h-full" : "min-h-[calc(100vh-6rem)]", isLeaving && "pointer-events-none opacity-0")}
          // À la sortie, la colonne rejoint le centre et s'efface une fois bien engagée.
          style={isLeaving ? { transition: EXIT_COLUMN_TRANSITION } : undefined}
        >
          <div className={cn("absolute right-4 z-10 flex flex-col-reverse items-end gap-1 lg:right-8 lg:flex-row lg:items-center", isStudentOnboarding ? "top-6" : "top-0")}>
            <div ref={setHeaderActionHost} className="contents" />
            {isOnboardingLayout && isLoggedIn && (
              <button
                type="button"
                className="btn btn-circle btn-ghost text-base-content/70 transition-colors hover:text-base-content"
                aria-label="Se déconnecter"
                title="Se déconnecter"
                disabled={isLoggingOut}
                onClick={async () => {
                  setIsLoggingOut(true);
                  await logout();
                  navigate("/login", { replace: true });
                }}
              >
                <LogOut className="size-5" />
              </button>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              className="btn btn-circle btn-ghost text-base-content/70 transition-colors hover:text-base-content"
              aria-label="Changer le thème"
            >
              {theme === "light" ? (
                <Moon className="size-5" />
              ) : (
                <Sun className="size-5" />
              )}
            </button>
          </div>

          <div
            className={cn(
              "relative mx-auto flex h-full min-h-0 w-full flex-col",
              isOnboarding && "max-w-2xl",
              !isOnboarding && usesSetupWidth && "max-w-xl",
              !isOnboarding && !usesSetupWidth && "max-w-100",
            )}
          >
            {!isOnboarding && !hasSetupLayout && (
              <div
                className={cn("flex select-none flex-col items-center gap-2", isAdminInit ? "mb-10" : "mb-8")}
              >
                {isSessionLoading ? (
                  <AuthHeaderSpacer />
                ) : (
                  <div className={isOnboardingLayout ? "mt-0" : "mt-6 sm:mt-20"}><AuthAnimatedLogo /></div>
                )}
                {isSessionLoading ? null : <AuthLogoCaption />}
              </div>
            )}

            <motion.div
              className="relative flex min-h-0 w-full flex-1 flex-col"
              initial={pathname === "/login" && !reduceMotion ? { opacity: 0, y: 24 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : 0.15 }}
            >
              <AuthHeaderActionContext value={headerActionHost}>
                <AuthIntroContext value={updateIntroActive}>
                  <AuthChatbotTransitionContext value={chatbotMemory}>
                  <AuthExitContext value={authExit}>
                    <AuthChatbotProvider>{children ?? <LoginGuard />}</AuthChatbotProvider>
                  </AuthExitContext>
                  </AuthChatbotTransitionContext>
                </AuthIntroContext>
              </AuthHeaderActionContext>
            </motion.div>

            {isOnboarding && (
              <div className="absolute inset-x-0 top-full mt-2 flex min-h-8 select-none items-center justify-center gap-4" aria-label="Partenaires de la plateforme">
                <img
                  className="h-6 w-auto"
                  src={theme === "light" ? AndriaLogoLightMode : AndriaLogoDarkMode}
                  alt="ANDRIA"
                  draggable={false}
                />
                {hasOrganizationLogo && (
                  <>
                    <span className="h-5 w-px bg-base-content/20" aria-hidden="true" />
                    <span
                      className="flex min-h-8 items-center rounded-md px-2 py-1"
                      style={{ backgroundColor: organizationLogoBackground }}
                    >
                      <img
                        className="max-h-8 max-w-28 object-contain"
                        src={INSTANCE_LOGO}
                        alt={organizationName ? `Logo ${organizationName}` : "Logo de l’organisme"}
                        draggable={false}
                      />
                    </span>
                  </>
                )}
              </div>
            )}

            {showOrganizationName && (organizationName || pathname === "/login") && (
              <div className="mt-auto flex items-center justify-center gap-2 pt-6 text-center text-xs text-base-content/60">
                {organizationName && <p>{organizationName}</p>}
                {pathname === "/login" && (
                  <>
                    {organizationName && <span className="h-3 border-l border-current opacity-40" aria-hidden="true" />}
                    <button
                      type="button"
                      onClick={() => setShowReleaseNotes(true)}
                      className="link"
                      aria-label={`Voir les notes de version ${currentRelease.version}`}
                    >
                      ANDRIA v{currentRelease.version} - {currentRelease.status}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Colonne Droite */}
        <motion.div
          className="hidden min-w-0 overflow-hidden lg:block"
          initial={false}
          animate={{ opacity: fullIntro || isLeaving ? 0 : 1, x: fullIntro || isLeaving ? "100%" : "0%" }}
          transition={
            isLeaving
              ? { duration: 0.8, ease: [0.65, 0, 0.35, 1] }
              : { duration: reduceMotion || fullIntro || !introPlayed ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] }
          }
          inert={fullIntro}
          aria-hidden={fullIntro || undefined}
        >
          <LoginRightColumn background={background} isFailed={isFailed} alignTop={isOnboardingLayout} />
        </motion.div>
      </div>
      {showsSidebarSkeleton && (
        <SidebarSkeleton animated className="fixed bottom-2 left-2 top-2 z-30 h-auto" />
      )}
      {showReleaseNotes && (
        <ReleaseNotesModal onClose={() => setShowReleaseNotes(false)} />
      )}
    </div>
  );
};

export default AuthLayout;
