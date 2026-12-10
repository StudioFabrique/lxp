import { formatTitle } from "../../../utils/helpers/text-helpers";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { Fragment, useContext, useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import FadeWrapper from "../../../../src/components/wrappers/FadeWrapper";
import Loader from "../../../../src/components/loaders/Loader";
import Error404 from "../../../components/error404";
import Contenu from "../components/display/contenu/contenu";
import Informations from "../components/display/informations";
import Description from "../components/display/description";
import Tags from "../components/display/tags";
import Contacts from "../components/display/contacts";
import Competences from "../components/display/competences";
import Objectifs from "../components/display/objectifs";
import QuickStatistiques from "../components/display/quick-statistiques/quick-statistiques";
import ProgressModulesStats from "../components/display/progress-stats";
import HeaderMenu from "../../../components/UI/header-menu";
import ImageHeader from "../../../../src/components/image-header/image-header";
import {
  ChartNoAxesCombined,
  ClipboardList,
  Download,
  Edit,
  GraduationCap,
  Play,
  RocketIcon,
} from "lucide-react";
import FollowUpFormMissingModal from "../../follow-up-form/components/FollowUpFormMissingModal";
import { useFollowUpFormShortcut } from "../../follow-up-form/useFollowUpFormShortcut";
import { useParcoursFollowUp } from "../../follow-up-form/useParcoursFollowUp";
import useParcoursView from "../hooks/useParcoursView";
import { usePublishParcours } from "../hooks/usePublishParcours";
import ParcoursDraftNotice from "../components/display/parcours-draft-notice";
import PublishParcoursModal from "../components/edit/preview/PublishParcoursModal";
import Header from "../../../../src/components/headers/Header";
import HeaderActions from "../../../components/headers/HeaderActions";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import PermissionGuard from "../../../components/guards/PermissionGuard";
import { AuthContext } from "../../../store/AuthProvider";
import { hasRoleRank } from "../../../utils/helpers/user-role";
import { AbilityContext } from "../../../rbac/AbilityProvider";
import { parcoursApi } from "../api/parcours.api";
import { cn } from "../../../utils/cn";
import { useDemoMode } from "../../../store/DemoContext";
import {
  learningProfileApi,
  learningProfileKey,
} from "../../learning-profile/learning-profile.api";

const ParcoursView = () => {
  const { demoMode } = useDemoMode();
  const {
    isLoading,
    error,
    errorCode,
    image,
    parcours,
    parcoursInfos,
    modules,
    studentCount,
  } = useParcoursView();

  const navigate = useNavigate();
  const { id } = useParams();
  const { pathname } = useLocation();
  const currentRoute = pathname.split("/").slice(1) ?? [];
  const learningContext = useQuery({
    queryKey: learningProfileKey,
    queryFn: learningProfileApi.get,
    enabled: currentRoute[0] === "student",
  });
  const ability = useContext(AbilityContext);
  const { user } = useContext(AuthContext);
  const canEditParcours =
    ability.can("update", "parcours") && parcours.canManage !== false;
  const isStudent = !canEditParcours;
  const hasStarted = modules?.some((module) =>
    module.courses.some((course) =>
      course.lessons.some((lesson) => Boolean(lesson.lessonsRead?.length)),
    ),
  );
  const hasDescription = Boolean(parcoursInfos?.description?.trim());
  const hasTags = (parcoursInfos?.tags.length ?? 0) > 0;
  const hasContacts = (parcoursInfos?.contacts.length ?? 0) > 0;
  const hasSupplementaryContent = hasDescription || hasTags || hasContacts;
  // Les deux premières cartes présentes (Description, Tags, Ressources) tiennent sur la même ligne : elles s'ouvrent ensemble.
  const pairedSections = (
    [
      hasDescription && "description",
      hasTags && "tags",
      hasContacts && "contacts",
    ] as const
  )
    .filter((section) => section !== false)
    .slice(0, 2);
  const [arePairedSectionsOpen, setArePairedSectionsOpen] = useState(false);
  const getPairedProps = (section: "description" | "tags" | "contacts") =>
    pairedSections.length === 2 && pairedSections.includes(section)
      ? { open: arePairedSectionsOpen, onOpenChange: setArePairedSectionsOpen }
      : {};

  const isDraft = canEditParcours && parcoursInfos?.isPublished === false;
  const canPublish = isDraft && hasRoleRank(user, [0, 1]);
  const publication = usePublishParcours(canPublish);

  const followUpForm = useFollowUpFormShortcut(Number(id));
  const satisfactionFormId = useParcoursFollowUp(
    Number(id),
    currentRoute[0] === "student" && !demoMode,
  );

  const exportParcoursMutation = useMutation({
    mutationFn: () => parcoursApi.mutations.exportParcours(Number(id)),
    onSuccess: ({ archive, contentDisposition }) => {
      const encodedFilename = contentDisposition?.match(
        /filename\*=UTF-8''([^;]+)/i,
      )?.[1];
      const plainFilename = contentDisposition?.match(
        /filename="?([^";]+)"?/i,
      )?.[1];
      const fallbackFilename = `${
        parcoursInfos?.title
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-zA-Z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .toLowerCase() || "parcours"
      }.zip`;
      const filename = encodedFilename
        ? decodeURIComponent(encodedFilename)
        : plainFilename || fallbackFilename;
      const url = URL.createObjectURL(archive);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Archive du parcours téléchargée.");
    },
    onError: () => toast.error("Le parcours n'a pas pu être exporté."),
  });

  const handleClickResume = () => {
    const unfinishedContents = modules
      ?.flatMap((module) =>
        module.courses.flatMap((course) =>
          course.lessons.map((lesson) => ({ moduleId: module.id, lesson })),
        ),
      )
      .filter(
        ({ lesson }) =>
          !lesson.lessonsRead?.some((lessonRead) => lessonRead.finishedAt),
      );
    const resumeContent = unfinishedContents
      ?.filter(({ lesson }) => lesson.lessonsRead?.length)
      .sort((first, second) => {
        const firstOpenedAt = first.lesson.lessonsRead?.[0]?.lastOpenedAt;
        const secondOpenedAt = second.lesson.lessonsRead?.[0]?.lastOpenedAt;
        return (
          new Date(secondOpenedAt ?? 0).getTime() -
          new Date(firstOpenedAt ?? 0).getTime()
        );
      })[0] ?? unfinishedContents?.[0];

    if (!resumeContent?.moduleId || !resumeContent.lesson.id) return;

    navigate(`/${currentRoute[0]}/parcours/module/${resumeContent.moduleId}`, {
      state: { lessonId: resumeContent.lesson.id },
    });
  };

  useEffect(() => {
    document.getElementById("main-scroll-container")?.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }, [pathname]);

  return (
    <PageWrapper>
      <Header
        title="Aperçu du parcours"
        description="Prévisualiser les modules qui composent ce parcours"
      >
        {canEditParcours ? (
          <HeaderActions
            actions={[
              {
                label: "Modifier le parcours",
                icon: Edit,
                to: `/admin/parcours/edit/${id}`,
              },
              {
                label: "Exporter (.zip)",
                icon: Download,
                onSelect: () => exportParcoursMutation.mutate(),
                permission: { action: "read", object: "parcours" },
                hidden: !hasRoleRank(user, [0, 1]),
                pending: exportParcoursMutation.isPending,
              },
              {
                label: "Gérer le formulaire de suivi",
                icon: ClipboardList,
                onSelect: followUpForm.open,
                hidden: !hasRoleRank(user, [0, 1]),
                pending: followUpForm.isPending,
              },
            ]}
          />
        ) : satisfactionFormId !== null ? (
          // Parcours terminé : le formulaire prend la place de « Mon avancement » jusqu'à la réponse.
          <Link to={`/student/follow-up/${satisfactionFormId}`} className="btn btn-primary">
            <ClipboardList className="size-4" aria-hidden="true" />
            Répondre au formulaire de suivi
          </Link>
        ) : currentRoute[0] === "student" && learningContext.data ? (
          <Link
            to={
              learningContext.data.onboardingRequired && !demoMode
                ? "/student/onboarding"
                : `/student/mon-avancement?parcoursId=${id}`
            }
            className={
              cn(learningContext.data.onboardingRequired && !demoMode
                ? "btn btn-primary"
                : "btn btn-outline btn-primary")
            }
          >
            {learningContext.data.onboardingRequired && !demoMode ? (
              <>
                <Play className="size-4 fill-current" aria-hidden="true" />
                Reprendre mon onboarding
              </>
            ) : (
              <>
                <ChartNoAxesCombined className="size-4" aria-hidden="true" />
                Mon avancement
              </>
            )}
          </Link>
        ) : null}
      </Header>
      {isLoading ? (
        <Loader />
      ) : error.length === 0 ? (
        <FadeWrapper>
          <div className="relative w-full">
            {isDraft ? (
              <ParcoursDraftNotice
                onPublish={canPublish ? publication.request : undefined}
                isPending={publication.isPending}
              />
            ) : null}
            <ImageHeader
              imageUrl={image ?? "/images/parcours-default.webp"}
              title={parcoursInfos?.title ?? ""}
              titleIcon={<RocketIcon className="stroke-white w-5" />}
              subTitle={formatTitle(parcours.formation?.title)}
              subTitleIcon={<GraduationCap className="stroke-white w-5" />}
              children={[
                <Fragment key="fragment" />,
                <PermissionGuard key="header" object="cursus" action="read">
                  <HeaderMenu
                    key="header"
                    groupLinkTo={`/admin/parcours/edit/${id}?step=6`}
                    onClickResume={handleClickResume}
                    hideResumeCourseButton={!(modules?.length > 0)}
                    isStudent={isStudent}
                    hasStarted={hasStarted}
                    // L'assistant virtuel désigne « Démarrer » à l'apprenant qui n'a encore rien commencé.
                    startChatbotTarget={isStudent && !hasStarted ? "start-parcours" : undefined}
                  />
                </PermissionGuard>,
              ]}
              hidePublished
            />
          </div>

          <div className="mt-4 flex flex-col gap-y-4">
            <QuickStatistiques studentCount={studentCount} />
            {isStudent && modules?.length > 0 ? (
              <ProgressModulesStats modules={modules} />
            ) : null}
            <PermissionGuard object="cursus" action="read">
              <Contenu modules={modules} />
            </PermissionGuard>
            <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-3">
              <div
                className={
                  cn(hasSupplementaryContent ? "h-full" : "h-full lg:col-span-3")
                }
              >
                <Informations />
              </div>
              {hasSupplementaryContent ? (
                <div className="flex h-full flex-wrap items-stretch gap-4 lg:col-span-2 [&>*]:min-w-0 [&>*]:basis-80 [&>*]:grow">
                  {hasDescription ? (
                    <Description {...getPairedProps("description")} />
                  ) : null}
                  {hasTags ? <Tags {...getPairedProps("tags")} /> : null}
                  {hasContacts ? (
                    <Contacts {...getPairedProps("contacts")} />
                  ) : null}
                </div>
              ) : null}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Competences />
              <Objectifs />
            </div>
          </div>
        </FadeWrapper>
      ) : errorCode === "PARCOURS_WITHOUT_PUBLISHED_CONTENT" ? (
        <Error404
          title="Pas encore de contenu"
          message="Ce parcours n’a pas encore de contenu publié. Revenez bientôt : votre équipe pédagogique le prépare."
          backTo={`/${currentRoute[0]}/dashboard`}
          backLabel="Retour à l’accueil"
        />
      ) : (
        <Error404 />
      )}
      {publication.isModalOpen ? (
        <PublishParcoursModal
          isSubmitting={publication.isPublishing}
          hasNoVisibleCourse={publication.hasNoVisibleCourse}
          onConfirm={publication.confirm}
          onCancel={publication.cancel}
        />
      ) : null}
      {followUpForm.isMissing && (
        <FollowUpFormMissingModal
          onCancel={followUpForm.close}
          onConfirm={followUpForm.create}
        />
      )}
    </PageWrapper>
  );
};

export default ParcoursView;
