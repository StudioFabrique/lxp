import { useId } from "react";
import { ExternalLink } from "lucide-react";
import { Link, createSearchParams } from "react-router";
import type Role from "../../../../utils/interfaces/role";
import BoxWrapper from "../../../../components/wrappers/BoxWrapper";
import RoleRadioCard from "../../../role/components/RoleRadioCard";
import ErrorStatePlaceholder from "../../../../components/UI/error-state-placeholder";
import ModifiedIndicator from "../../../../components/form/ModifiedIndicator";

type Props = {
  roleId: string | null;
  onSetRoleId: (v: string | null) => void;
  disabled?: boolean;
  roles: Role[];
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  onRefresh: () => void;
  studentOnly?: boolean;
  contactOnly?: boolean;
  error?: string;
};

const UserFormTypeUser = ({
  roleId,
  onSetRoleId,
  disabled,
  roles,
  isLoading,
  isFetching,
  isError,
  onRefresh,
  studentOnly,
  contactOnly,
  error,
}: Props) => {
  const fieldId = useId();

  return (
    <BoxWrapper>
      <div className="flex flex-wrap justify-between gap-3 h-fit items-center">
        <h2 id={`${fieldId}-label`} className="font-bold text-xl">
          Type d'utilisateur <span aria-hidden="true">*</span>
          <span className="sr-only">(obligatoire)</span>
          <ModifiedIndicator name="roleId" format={(id) => roles.find((role) => role._id === id)?.label} />
        </h2>
        <div className="flex gap-2 items-center">
          <Link
            className="btn btn-outline btn-sm normal-case tooltip"
            type="button"
            to={{
              pathname: "/admin/roles",
              search: createSearchParams({ callback: "true" }).toString(),
            }}
            data-tip="Ouverture dans un nouvel onglet"
            target="_blank"
          >
            Gérer les rôles
            <ExternalLink className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
      <div className="flex flex-col gap-y-5">
        {studentOnly ? (
          <p className="text-sm text-base-content/70">Seuls les apprenants peuvent être ajoutés au groupe.</p>
        ) : null}
        {contactOnly ? (
          <p className="text-sm text-base-content/70">Seuls les membres de l'équipe pédagogique peuvent être ajoutés au parcours.</p>
        ) : null}
        {isLoading ? (
          <output aria-label="Chargement des rôles" className="block space-y-3">
            <span className="sr-only">Chargement des rôles…</span>
            {[0, 1, 2].map((item) => <div key={item} className="skeleton h-8 w-full" aria-hidden="true" />)}
          </output>
        ) : isError ? (
          <ErrorStatePlaceholder
            title="Impossible de charger les rôles"
            onRetry={onRefresh}
            isRetrying={isFetching}
            compact
          />
        ) : (
          <div className="flex flex-col justify-between h-full gap-5">
            <div role="radiogroup" aria-required="true" aria-labelledby={`${fieldId}-label`} aria-describedby={error ? `${fieldId}-error` : undefined} className="flex flex-col gap-y-3">
              {roles.map((role) => (
                  <RoleRadioCard
                    key={role._id}
                    name={fieldId}
                    value={role._id}
                    rank={role.rank}
                    label={role.label}
                    onChange={() => onSetRoleId(role._id)}
                    checked={roleId === role._id}
                    disabled={disabled}
                    invalid={Boolean(error)}
                    describedBy={error ? `${fieldId}-error` : undefined}
                  />
                ))}
              {roles.length === 0 ? <p className="text-sm text-base-content/70">Aucun rôle disponible. Vérifiez les rôles et vos droits.</p> : null}
            </div>
            {error ? <p id={`${fieldId}-error`} className="text-sm text-error" role="alert">{error}</p> : null}
          </div>
        )}
      </div>
    </BoxWrapper>
  );
};

export default UserFormTypeUser;
