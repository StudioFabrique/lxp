import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { Link, useNavigate } from "react-router";
import {
  LoaderCircle,
  GraduationCap,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";

import { AuthContext } from "../../../store/AuthProvider";
import { ThemeContext } from "../../../store/ThemeProvider";
import { useDemoMode } from "../../../store/DemoContext";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import Loader from "../../../components/loaders/Loader";
import ThemeToggle from "../../../components/buttons/ThemeToggle";
import AuthLayout from "../../auth/components/AuthLayout";
import DemoCaptcha from "../components/DemoCaptcha";
import { demoApi, type DemoProfile } from "../api/demo-client";
import { useRoleLabels } from "../../role/hooks/useRoleLabels";
import { solveChallenge, type DemoSolution } from "../lib/altcha-solver";

import logoDarkMode from "../../../assets/andria-logo/logo-darkmode.svg";
import logoLightMode from "../../../assets/andria-logo/logo-lightmode.svg";

const PROFILES: {
  profile: DemoProfile;
  /** Rang du rôle dont le libellé d'instance donne son titre à la carte. */
  roleRank: number;
  description: string;
  icon: typeof Users;
}[] = [
  {
    profile: "admin",
    roleRank: 1,
    description:
      "L'ensemble de la plateforme : utilisateurs, rôles et droits, formations, parcours et réglages.",
    icon: ShieldCheck,
  },
  {
    profile: "teacher",
    roleRank: 2,
    description:
      "Le catalogue de formations, la construction des parcours et des modules, le suivi des apprenants.",
    icon: Users,
  },
  {
    profile: "student",
    roleRank: 3,
    description:
      "L'espace d'apprentissage : parcours, modules, activités et progression.",
    icon: GraduationCap,
  },
];

const DemoEntry = () => {
  const { demoMode, demoUrl, isConfigLoaded } = useDemoMode();
  const { handshake } = useContext(AuthContext);
  const { theme } = useContext(ThemeContext);
  const navigate = useNavigate();
  const { getRoleLabel } = useRoleLabels();

  const [solution, setSolution] = useState<DemoSolution | null>(null);
  const [progress, setProgress] = useState(0);
  const [captchaError, setCaptchaError] = useState("");
  const [pending, setPending] = useState<DemoProfile | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const solving = useRef(false);

  // Instance ordinaire : la démonstration vit ailleurs.
  useEffect(() => {
    if (!isConfigLoaded || demoMode) return;
    if (demoUrl) window.location.replace(demoUrl);
  }, [isConfigLoaded, demoMode, demoUrl]);

  // La vérification tourne pendant que le visiteur lit la page : quand il a
  // choisi son interface, elle est déjà prête.
  useEffect(() => {
    if (!demoMode || solving.current) return;

    solving.current = true;
    setCaptchaError("");
    setProgress(0);

    let cancelled = false;

    demoApi
      .getChallenge()
      .then((challenge) =>
        solveChallenge(challenge, (ratio) => {
          if (!cancelled) setProgress(ratio);
        }),
      )
      .then((solved) => {
        if (!cancelled) setSolution(solved);
      })
      .catch(() => {
        if (!cancelled) {
          setCaptchaError("La vérification anti-robot n'a pas abouti.");
        }
      })
      .finally(() => {
        solving.current = false;
      });

    return () => {
      cancelled = true;
    };
  }, [demoMode, attempt]);

  const enterDemo = useCallback(
    async (profile: DemoProfile) => {
      if (!solution || pending) return;

      setPending(profile);
      setError("");

      try {
        const { layout } = await demoApi.openSession(profile, solution);

        await handshake();
        navigate(`/${layout}/dashboard`, { replace: true });
      } catch (err) {
        // La solution est à usage unique : après un échec, il en faut une neuve.
        setSolution(null);
        setAttempt((current) => current + 1);
        setError(
          (isAxiosError(err)
            ? (err.response?.data as { message?: string } | undefined)?.message
            : undefined) ?? "La démonstration est momentanément indisponible.",
        );
        setPending(null);
      }
    },
    [solution, pending, handshake, navigate],
  );

  if (!isConfigLoaded || (!demoMode && demoUrl)) return <Loader />;

  if (!demoMode) {
    return (
      <AuthLayout setupStyle>
        <div className="flex min-h-0 w-full flex-1 flex-col text-center">
          <div className="mb-12 mt-[clamp(5rem,15vh,10rem)] flex flex-col items-center gap-2">
            <img
              className="h-auto w-56"
              src={theme === "light" ? logoLightMode : logoDarkMode}
              alt="logo ANDRIA"
            />
            <span className="mt-2 max-w-xs text-xs font-semibold text-base-content">
              Apprentissage Numérique & Développement Renforcé par Intelligence
              Artificielle
            </span>
          </div>
          <section className="flex w-full flex-1 flex-col">
            <div className="mx-auto max-w-md">
              <h1 className="text-2xl font-bold text-base-content">
                Démo indisponible
              </h1>
              <p className="mt-5 text-sm leading-6 text-base-content/70">
                Aucune démonstration n’est configurée pour cette instance.
              </p>
            </div>
            <Link
              to="/"
              className="btn btn-primary mx-auto mt-9 rounded-lg normal-case text-base-100"
            >
              Retour à l’accueil
            </Link>
          </section>
        </div>
      </AuthLayout>
    );
  }

  return (
    <main className="h-screen bg-base-100 px-4 py-24">
      <div className="mx-auto flex max-w-5xl flex-col h-full justify-between items-center gap-8">
        <div className="flex w-full justify-end">
          <div
            className="tooltip tooltip-left w-5"
            data-tip="Mode Clair / Mode Sombre"
          >
            <ThemeToggle />
          </div>
        </div>

        <header className="flex flex-col items-center text-center">
          <img
            className="mb-6 h-auto w-56 object-contain"
            src={theme === "light" ? logoLightMode : logoDarkMode}
            alt="logo ANDRIA"
          />
          <h1 className="text-3xl font-extrabold">Découvrir ANDRIA</h1>
          <p className="mt-3 text-base-content/70">
            Explorez la plateforme avec des données de démonstration.
          </p>
        </header>

        <DemoCaptcha
          progress={progress}
          isSolved={Boolean(solution)}
          error={captchaError}
          onRetry={() => setAttempt((current) => current + 1)}
        />

        {error && (
          <div role="alert">
            <EmptyStatePlaceholder
              icon={ShieldAlert}
              title="Démonstration indisponible"
              description={error}
              withBorder={false}
              compact
            />
          </div>
        )}

        <div className="grid grid-cols-1 w-full gap-4 sm:grid-cols-3">
          {PROFILES.map(({ profile, roleRank, description, icon: Icon }) => (
            <button
              key={profile}
              type="button"
              className="card cursor-pointer border border-base-300 bg-base-100 p-6 text-left transition hover:border-primary hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
              disabled={!solution || Boolean(pending)}
              onClick={() => void enterDemo(profile)}
            >
              <Icon className="h-8 w-8 text-primary" />
              <h2 className="mt-4 text-lg font-bold">
                {getRoleLabel(roleRank)}
              </h2>
              <p className="mt-2 text-sm text-base-content/70">{description}</p>
              <span className="mt-4 flex items-center gap-2 text-sm font-semibold text-primary">
                {pending === profile && (
                  <LoaderCircle className="size-3 animate-spin" />
                )}
                Entrer dans la démonstration
              </span>
            </button>
          ))}
        </div>
        <p className="text-sm">
          Les comptes ne disposent d'aucun droit d'écriture pendant
          l'utilisation de l'instance de démonstration.
        </p>
        <Link className="btn" to={"https://presentation.andria.step.eco/"}>
          Voir la présentation de ANDRIA
        </Link>
      </div>
    </main>
  );
};

export default DemoEntry;
