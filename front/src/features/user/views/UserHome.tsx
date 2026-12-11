import { useCallback, useContext, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import {
  RowSelectionState,
  SortingState,
  Updater,
} from "@tanstack/react-table";
import { LoaderCircle, PlusCircle, RefreshCw, Users } from "lucide-react";

import { AuthContext } from "../../../store/AuthProvider";
import type Role from "../../../utils/interfaces/role";
import type User from "../../../utils/interfaces/user";
import { useUserActions } from "../hooks/useUserActions";
import { useUserList } from "../hooks/useUserList";
import {
  canManageUser,
  getUsersColumns,
  USER_COLUMN_BREAKPOINTS,
} from "../components/user-table-columns";
import UserStats from "../components/user-data/UserStats";

import PageHeader from "../../../components/headers/PageHeader";
import PermissionGuard from "../../../components/guards/PermissionGuard";
import BoxWrapper from "../../../../src/components/wrappers/BoxWrapper";
import { DataTable } from "../../../components/table/DataTable";
import TablePagination from "../../../components/table/TablePagination";
import TableActionsModal from "../../../components/table/TableActionsModal";
import TableActionsButtons from "../../../components/table/TableActionsButtons";
import MultiCriteriaSearch from "../../../components/UI/multi-criteria-search";
import { cn } from "../../../utils/cn";
import { formatNumber } from "../../../utils/helpers/format-number";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";

const UserHome = () => {
  const { roles, user: currentUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedRoleId = searchParams.get("role");
  const currentUserRank = useMemo(
    () => (currentUser ? (currentUser.roles[0]?.rank ?? 4) : undefined),
    [currentUser],
  );

  const currentRole = useMemo<Role | null>(() => {
    if (roles.length === 0) return null;
    return (
      (requestedRoleId
        ? roles.find((role) => role._id === requestedRoleId)
        : undefined) ?? roles[0]
    );
  }, [requestedRoleId, roles]);

  // Le rôle filtré est présélectionné dans le formulaire de création.
  const createUserPath =
    currentRole && currentRole.role !== "everything"
      ? `/admin/user/add?role=${encodeURIComponent(currentRole._id)}`
      : "/admin/user/add";

  const {
    data,
    isLoading,
    isInitialLoading,
    searchValue,
    totalItems,
    sortProperty,
    isAscDirection,
    stats,
    onRefreshData,
    onSubmitSearchValue,
    onSortProperty,
    ...pagination
  } = useUserList(currentRole);

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const selectedIds = Object.keys(rowSelection);
  const [idToDelete, setIdToDelete] = useState<string | null>(null);
  const [idToResetPassword, setIdToResetPassword] = useState<string | null>(
    null,
  );
  const [idToResendInvitation, setIdToResendInvitation] = useState<
    string | null
  >(null);

  const refreshAndClearSelection = useCallback(() => {
    setRowSelection({});
    onRefreshData();
  }, [onRefreshData]);

  const {
    onDeleteOne,
    onDeleteSelected,
    onSendInvitation,
    onSendResetPassword,
    isSendingInvitation,
    isSendingResetPassword,
    isDeleting,
    deleteError,
    resetDeleteError,
  } = useUserActions(refreshAndClearSelection);

  const userToDelete = useMemo(
    () => data.find((u) => u._id === idToDelete),
    [data, idToDelete],
  );

  const userToResetPassword = useMemo(
    () => data.find((u) => u._id === idToResetPassword),
    [data, idToResetPassword],
  );

  const userToResendInvitation = useMemo(
    () => data.find((u) => u._id === idToResendInvitation),
    [data, idToResendInvitation],
  );

  const sorting: SortingState = sortProperty
    ? [{ id: sortProperty, desc: !isAscDirection }]
    : [];

  const handleSortingChange = (updater: Updater<SortingState>) => {
    const newSorting =
      typeof updater === "function" ? updater(sorting) : updater;
    if (newSorting.length > 0) onSortProperty(newSorting[0].id);
  };

  const columns = useMemo(
    () =>
      getUsersColumns(
        (id) => {
          resetDeleteError();
          setIdToDelete(id);
        },
        (id) => setIdToResendInvitation(id),
        (id) => setIdToResetPassword(id),
        currentUser?._id,
        currentUserRank,
      ),
    [currentUser?._id, currentUserRank, resetDeleteError],
  );

  const selectedUserNames = useCallback(
    () =>
      data
        .filter((user) => user._id && rowSelection[user._id])
        .map((user) => `${user.firstname} ${user.lastname}`),
    [data, rowSelection],
  );

  const handleConfirmSingleDelete = async () => {
    if (idToDelete) {
      try {
        await onDeleteOne(idToDelete);
        setIdToDelete(null);
      } catch {
        // Le toast et le message de la modale sont alimentés par la mutation.
      }
    }
  };

  const handleCancelSingleDelete = () => {
    setIdToDelete(null);
    resetDeleteError();
  };

  const deleteWarning = useMemo(() => {
    if (!userToDelete) return undefined;

    if (userToDelete.roles[0]?.rank === 3) {
      return "Ses accomplissements, résultats de quiz et historiques de progression seront également supprimés.";
    }

    if (userToDelete.roles[0]?.rank === 2) {
      return "L'utilisateur sera détaché de ses parcours, modules et cours. Les contenus qu'il a créés seront conservés et transférés.";
    }

    if (userToDelete.roles[0]?.rank === 1) {
      return "Les contenus créés par cet administrateur seront conservés et transférés.";
    }

    return undefined;
  }, [userToDelete]);

  const handleConfirmResetPassword = () => {
    if (idToResetPassword) {
      // La modale reste ouverte, avec son loader, jusqu'à la réponse du serveur.
      onSendResetPassword(idToResetPassword, () => setIdToResetPassword(null));
    }
  };

  const handleConfirmResendInvitation = () => {
    if (idToResendInvitation) {
      onSendInvitation(idToResendInvitation, () => setIdToResendInvitation(null));
    }
  };

  // Les statistiques n'existent que pour les étudiants : les autres lignes
  // n'ouvrent rien.
  const isStudent = useCallback((user: User) => user.roles[0]?.rank === 3, []);

  const handleRowClick = useCallback(
    (user: User) => {
      if (!user._id || !isStudent(user)) return;
      navigate(`/admin/user/data/${user._id}`);
    },
    [isStudent, navigate],
  );

  const handleRoleSwitch = (role: Role) => {
    setRowSelection({});
    setSearchParams((currentParams) => {
      const nextParams = new URLSearchParams(currentParams);
      if (role.role === "everything") nextParams.delete("role");
      else nextParams.set("role", role._id);
      return nextParams;
    });
  };

  return (
    <div>
      <PageHeader
        title="Liste d'utilisateurs"
        description="Créez, modifiez et supprimez des comptes, assignez des rôles et des permissions, et mettez à jour vos utilisateurs"
      >
        <PermissionGuard object="user" action="write">
          <Link className="btn btn-outline btn-primary" to={createUserPath}>
            <PlusCircle className="mr-2 h-5 w-5" />
            Créer un utilisateur
          </Link>
        </PermissionGuard>
      </PageHeader>

      <div>
        <UserStats stats={stats} />
      </div>

      {roles.length > 0 && currentRole ? (
        <div data-chatbot-target="user-role-filter" className="mb-4 flex w-full flex-wrap items-center justify-center gap-2">
          {roles.map((role) => (
            <button
              key={role._id}
              type="button"
              onClick={() => handleRoleSwitch(role)}
              className={cn(
                "btn btn-sm cursor-pointer",
                currentRole._id === role._id ? "btn-primary" : "btn-outline",
              )}
            >
              {role.label}
            </button>
          ))}
        </div>
      ) : null}

      {isInitialLoading && !searchValue ? (
        <LoadingSkeleton variant="block" label="Chargement des utilisateurs" />
      ) : (
        <BoxWrapper
          className={cn(
            data.length > 0 || isInitialLoading || searchValue,
            "items-center",
          )}
          unstyled={!isInitialLoading && data.length === 0 && !searchValue}
        >
          {isInitialLoading || data.length > 0 || searchValue ? (
            <div className="w-full">
              <MultiCriteriaSearch
                value={searchValue ?? ""}
                onChange={onSubmitSearchValue}
                placeholder="Rechercher un utilisateur"
                criteria={["prénom", "nom", "email"]}
                actions={
                  <>
                    <button
                      type="button"
                      onClick={() => onRefreshData()}
                      disabled={isLoading}
                      className="btn btn-sm btn-ghost disabled:bg-transparent"
                      aria-label="Rafraîchir la liste des utilisateurs"
                    >
                      {isLoading ? (
                        <LoaderCircle className="size-5 animate-spin" />
                      ) : (
                        <RefreshCw />
                      )}
                    </button>
                    <PermissionGuard object="user" action="delete">
                      <TableActionsButtons<User>
                        isLoading={isLoading || isDeleting}
                        isDisabled={selectedIds.length === 0}
                        onRefreshData={onRefreshData}
                        showRefresh={false}
                        actions={[
                          {
                            title: "Supprimer les utilisateurs sélectionnés",
                            description: `${formatNumber(selectedIds.length)} utilisateur(s) vont être supprimé(s). Cette action est irréversible.`,
                            rightButtonTitle: "Supprimer",
                            alertMessageBottom:
                              "Les données liées aux comptes sélectionnés seront également supprimées ou transférées selon leur rôle.",
                            onConfirm: () => onDeleteSelected(selectedIds),
                          },
                        ]}
                        retreiveItemsProperty="lastname"
                        onRetreiveItemsValuesByPropertyFromIdList={
                          selectedUserNames
                        }
                      />
                    </PermissionGuard>
                  </>
                }
              />
            </div>
          ) : null}

          <div className="w-full">
            <DataTable
            loadingVariant="block"
              columns={columns}
              columnBreakpoints={USER_COLUMN_BREAKPOINTS}
              data={data}
              isLoading={isInitialLoading}
              isSearching={Boolean(searchValue)}
              rowSelection={rowSelection}
              setRowSelection={setRowSelection}
              sorting={sorting}
              setSorting={handleSortingChange}
              onRowClick={handleRowClick}
              isRowClickable={isStudent}
              canSelectRow={(listedUser) =>
                canManageUser(listedUser, currentUserRank)
              }
              emptyIcon={Users}
              emptyMessage={
                searchValue
                  ? "Aucun utilisateur ne correspond à votre recherche"
                  : "Aucun utilisateur disponible"
              }
              emptyDescription="Créez un compte pour inviter un apprenant ou un formateur sur la plateforme."
              emptyAction={
                <PermissionGuard object="user" action="write">
                  <Link className="btn btn-primary" to={createUserPath}>
                    <PlusCircle className="size-5" />
                    Créer un utilisateur
                  </Link>
                </PermissionGuard>
              }
            />
          </div>

          {data.length > 0 ? (
            <div className="w-full mt-5">
              <TablePagination
                leftText={`Utilisateurs : ${formatNumber(totalItems)}`}
                {...pagination}
              />
            </div>
          ) : null}
        </BoxWrapper>
      )}

      <TableActionsModal
        isOpen={!!idToDelete}
        onCancel={handleCancelSingleDelete}
        isPending={isDeleting}
        title="Confirmation de suppression"
        description="Êtes-vous sûr de vouloir supprimer cet utilisateur ? Cette action est irréversible."
        descList={
          userToDelete
            ? [`${userToDelete.firstname} ${userToDelete.lastname}`]
            : undefined
        }
        alertMessageBottom={deleteWarning}
        error={deleteError}
      >
        <button
          className="btn btn-error btn-md"
          onClick={handleConfirmSingleDelete}
          disabled={isDeleting}
        >
          {isDeleting && <LoaderCircle className="size-5 animate-spin" />}
          Confirmer
        </button>
      </TableActionsModal>

      <TableActionsModal
        isOpen={!!idToResetPassword}
        onCancel={() => setIdToResetPassword(null)}
        isPending={isSendingResetPassword}
        title="Envoi d'un mail de réinitialisation"
        description="Êtes-vous sûr de vouloir envoyer un mail de réinitialisation de mot de passe à cet utilisateur ?"
        descList={
          userToResetPassword
            ? [
                `${userToResetPassword.firstname} ${userToResetPassword.lastname}`,
              ]
            : undefined
        }
      >
        <button
          className="btn btn-warning btn-md"
          onClick={handleConfirmResetPassword}
          disabled={isSendingResetPassword}
        >
          {isSendingResetPassword && <LoaderCircle className="size-5 animate-spin" />}
          Confirmer
        </button>
      </TableActionsModal>

      <TableActionsModal
        isOpen={!!idToResendInvitation}
        onCancel={() => setIdToResendInvitation(null)}
        isPending={isSendingInvitation}
        title={
          userToResendInvitation?.invitationSent
            ? "Renvoi d'une invitation"
            : "Envoi d'une invitation"
        }
        description={
          userToResendInvitation?.invitationSent
            ? "L'invitation a déjà été envoyée. Voulez-vous la renvoyer ? Si l'envoi d'emails est désactivé, le compte sera activé directement."
            : "Voulez-vous envoyer une invitation d'activation à cet utilisateur ? Si l'envoi d'emails est désactivé, le compte sera activé directement."
        }
        descList={
          userToResendInvitation
            ? [
                `${userToResendInvitation.firstname} ${userToResendInvitation.lastname}`,
              ]
            : undefined
        }
      >
        <button
          className="btn btn-primary btn-md"
          onClick={handleConfirmResendInvitation}
          disabled={isSendingInvitation}
        >
          {isSendingInvitation && <LoaderCircle className="size-5 animate-spin" />}
          Confirmer
        </button>
      </TableActionsModal>
    </div>
  );
};

export default UserHome;
