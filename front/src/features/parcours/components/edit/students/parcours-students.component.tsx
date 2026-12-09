import { useEffect, useMemo, useState } from "react";
import { LoaderCircle, Users } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router";

import RightSideDrawer from "../../../../../components/UI/right-side-drawer/right-side-drawer";
import BoxWrapper from "../../../../../../src/components/wrappers/BoxWrapper";
import GroupsList from "./groups-list.component";
import Group from "../../../../../../src/utils/interfaces/group";
import StudentsList from "./students-list";

import { autoSubmitTimer } from "../../../../../config/auto-submit-timer";
import toast from "react-hot-toast";
import EmptyStatePlaceholder from "../../../../../components/UI/empty-state-placeholder";
import ErrorStatePlaceholder from "../../../../../components/UI/error-state-placeholder";
import { getApiErrorMessage } from "../../../../../utils/helpers/api-error-message";
import ButtonAdd from "../../../../../components/UI/button-add/button-add";
import { useParcoursGroupsQuery } from "../../../hooks/useParcoursGroupsQuery";
import { useStudentGroupsQuery } from "../../../hooks/useStudentGroupsQuery";
import { useUpdateParcoursGroups } from "../../../hooks/useUpdateParcoursGroups";
import { useParcoursStudentsQuery } from "../../../hooks/useParcoursStudentsQuery";
import LoadingSkeleton from "../../../../../components/loaders/LoadingSkeleton";

export type GroupList = {
  _id: string;
  name: string;
  desc: string;
  formation: string;
  nbStudents: number;
  users: string[];
  isActive: boolean;
  isSelected: boolean;
  parcoursId?: number | null;
};

const ParcoursStudents = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const navigationState = location.state as Record<string, unknown> | null;
  const refreshGroupsOnReturn = navigationState?.refreshParcoursGroups === true;
  const parcoursId = Number(id);
  const {
    data: persistedGroups = [],
    isPending: areGroupsPending,
    isFetching: areGroupsFetching,
    isError: areGroupsError,
    error: groupsError,
    refetch: refetchGroups,
  } = useParcoursGroupsQuery(parcoursId);
  const {
    data: fetchedGroups = [],
    refetch: fetchGroups,
    error: availableGroupsError,
    isPending: areAvailableGroupsPending,
    isError: areAvailableGroupsError,
  } = useStudentGroupsQuery();
  const [draftGroups, setDraftGroups] = useState<Group[] | null>(null);
  const groups = draftGroups ?? persistedGroups;
  const availableGroups = useMemo(() => {
    const addedGroupIds = new Set(groups.map(({ _id }) => _id));
    return (fetchedGroups as GroupList[]).filter(
      ({ _id, parcoursId: assignedParcoursId }) =>
        !addedGroupIds.has(_id) &&
        (!assignedParcoursId || assignedParcoursId === parcoursId),
    );
  }, [fetchedGroups, groups, parcoursId]);
  const groupIds = useMemo(
    () => groups.map((group) => group._id).filter(Boolean) as string[],
    [groups],
  );
  const {
    data: fetchedStudents = [],
    isPending: areStudentsPending,
    isFetching: areStudentsFetching,
    isError: areStudentsError,
    error: studentsError,
    refetch: refetchStudents,
  } = useParcoursStudentsQuery(groupIds);
  // Pendant le rechargement, la liste précédente reste affichée : on en retire aussitôt les apprenants des groupes détachés.
  const students = useMemo(
    () =>
      fetchedStudents.filter((student) => groupIds.includes(student.group._id)),
    [fetchedStudents, groupIds],
  );
  const { mutate: updateGroups, isPending: isSavingGroups } =
    useUpdateParcoursGroups(parcoursId);
  const isUpdating = isSavingGroups || areStudentsFetching;

  useEffect(() => {
    if (!refreshGroupsOnReturn || areGroupsPending || areGroupsFetching) return;
    navigate(`${location.pathname}${location.search}`, {
      replace: true,
      state: { ...navigationState, refreshParcoursGroups: false },
    });
  }, [
    refreshGroupsOnReturn,
    areGroupsPending,
    areGroupsFetching,
    navigate,
    location.pathname,
    location.search,
    navigationState,
  ]);

  const handleDrawer = (id: string) => {
    if (fetchedGroups.length === 0) void fetchGroups();
    document.getElementById(id)?.click();
  };

  useEffect(() => {
    if (!draftGroups) return;
    const timer = setTimeout(() => {
      updateGroups(groupIds, {
        onSuccess: () => toast.success("Le parcours a été mis à jour"),
        onError: () => toast.error("Erreur lors de la mise à jour"),
      });
    }, autoSubmitTimer);
    return () => clearTimeout(timer);
  }, [draftGroups, groupIds, updateGroups]);

  /**
   * Gère l'ouverture du drawer pour ajouter des groupes au parcours
   */
  const handleAddGroup = () => {
    handleDrawer("add-group");
  };

  return (
    <div className="flex flex-col">
      {/* Section du drawer pour l'ajout de groupes */}
      <section>
        <RightSideDrawer
          visible={false}
          id="add-group"
          title="Ajouter un groupe"
          onCloseDrawer={handleDrawer}
        >
          <div className="flex min-h-full flex-col gap-y-12">
            {areAvailableGroupsError ? (
              <ErrorStatePlaceholder
                title="Les groupes disponibles n'ont pas pu être chargés"
                description={getApiErrorMessage(availableGroupsError, "Réessayez dans un instant.")}
                onRetry={() => void fetchGroups()}
                compact
              />
            ) : areAvailableGroupsPending ? (
              <LoadingSkeleton
                variant="rows"
                label="Chargement des groupes disponibles"
              />
            ) : (
              <GroupsList
                onCancel={handleDrawer}
                groups={availableGroups}
                createGroupHref={`/admin/group/add?parcours=${id}`}
                onAdd={(selectedGroups) =>
                  setDraftGroups([
                    ...groups,
                    ...selectedGroups.filter(
                      (group) =>
                        !groups.some((current) => current._id === group._id),
                    ),
                  ])
                }
              />
            )}
          </div>
        </RightSideDrawer>
      </section>
      <section id="parcours-field-groups">
        <BoxWrapper>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h4 className="text-sm font-semibold">Groupes d'apprenants</h4>
              {/* Mise à jour en cours : un témoin discret, sans remplacer la liste. */}
              {isUpdating && (
                <output
                  className="flex items-center gap-2 text-xs text-base-content/60"
                >
                  <LoaderCircle
                    className="size-3.5 animate-spin"
                    aria-hidden="true"
                  />
                  {isSavingGroups ? "Enregistrement…" : "Mise à jour…"}
                </output>
              )}
            </div>
            <ButtonAdd
              label="Ajouter un groupe d'apprenants"
              outline={true}
              onClickEvent={handleAddGroup}
            />
          </div>
          {areGroupsError ? (
            <ErrorStatePlaceholder
              title="Les groupes du parcours n'ont pas pu être chargés"
              description={getApiErrorMessage(groupsError, "Réessayez dans un instant.")}
              onRetry={() => void refetchGroups()}
              withBorder={false}
              compact
            />
          ) : areGroupsPending ||
            (refreshGroupsOnReturn && areGroupsFetching) ? (
            <LoadingSkeleton
              variant="panel"
              label="Chargement des groupes du parcours"
            />
          ) : groups.length === 0 ? (
            <EmptyStatePlaceholder
              title="Aucun groupe d'apprenants ajouté"
              icon={Users}
              withBorder={false}
            />
          ) : groupIds.length > 0 && areStudentsError ? (
            <ErrorStatePlaceholder
              title="Les apprenants n'ont pas pu être chargés"
              description={getApiErrorMessage(studentsError, "Réessayez dans un instant.")}
              onRetry={() => void refetchStudents()}
              withBorder={false}
              compact
            />
          ) : groupIds.length > 0 && areStudentsPending ? (
            <LoadingSkeleton variant="rows" label="Chargement des apprenants" />
          ) : (
            <StudentsList
              initalList={students}
              groups={groups}
              parcoursId={parcoursId}
              disabled={isSavingGroups}
              onRemoveGroup={(groupId) =>
                setDraftGroups(groups.filter((group) => group._id !== groupId))
              }
            />
          )}
        </BoxWrapper>
      </section>
    </div>
  );
};

export default ParcoursStudents;
