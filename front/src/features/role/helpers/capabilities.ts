import type { Change } from "../../../components/UI/changes-confirmation/describe-changes";

/**
 * Droits présentés en langage métier. Chaque capacité regroupe des permissions
 * `<action>:<ressource>` vérifiées par l'API. Une permission n'appartient qu'à
 * une seule capacité, pour que cocher l'une ne modifie jamais une autre.
 */
export type Capability = {
  id: string;
  label: string;
  description?: string;
  permissions: readonly string[];
};

export type CapabilityGroup = {
  title: string;
  capabilities: readonly Capability[];
};

export type CapabilityState = "granted" | "partial" | "denied";

const permissionsFor = (actions: string[], resources: string[]) =>
  resources.flatMap((resource) =>
    actions.map((action) => `${action}:${resource}`),
  );

const MANAGE = ["write", "update", "delete"];

const courseResources = [
  "module",
  "course",
  "lesson",
  "activity",
  "objective",
  "bonusSkill",
];

export const capabilityGroups: readonly CapabilityGroup[] = [
  {
    title: "Contenus pédagogiques",
    capabilities: [
      {
        id: "viewContent",
        label: "Consulter les formations, parcours et cours",
        permissions: permissionsFor(
          ["read"],
          [
            "formation",
            "parcours",
            "module",
            "course",
            "lesson",
            "bonusSkill",
            "tag",
          ],
        ),
      },
      {
        id: "editCourses",
        label: "Créer et modifier des modules, cours et leçons",
        description:
          "Inclut les activités, les objectifs, les compétences et la correction des devoirs.",
        permissions: [
          "read:activity",
          "read:objective",
          ...permissionsFor(["write", "update"], courseResources),
        ],
      },
      {
        id: "deleteCourses",
        label: "Supprimer des modules, cours et leçons",
        permissions: permissionsFor(["delete"], courseResources),
      },
      {
        id: "editParcours",
        label: "Modifier et publier des parcours",
        permissions: ["update:parcours"],
      },
      {
        id: "createParcours",
        label: "Créer et supprimer des parcours",
        permissions: ["write:parcours", "delete:parcours"],
      },
      {
        id: "manageFormations",
        label: "Gérer les formations",
        description: "Donne aussi accès aux réglages de la plateforme.",
        permissions: permissionsFor(MANAGE, ["formation"]),
      },
      {
        id: "viewResources",
        label: "Consulter les ressources supplémentaires",
        permissions: ["read:resource"],
      },
      {
        id: "manageResources",
        label: "Gérer les ressources supplémentaires",
        permissions: permissionsFor(MANAGE, ["resource"]),
      },
      {
        id: "viewMediaLibrary",
        label: "Accéder à la médiathèque",
        permissions: ["read:mediatheque"],
      },
      {
        id: "manageTags",
        label: "Gérer les étiquettes",
        permissions: permissionsFor(MANAGE, ["tag"]),
      },
    ],
  },
  {
    title: "Suivi des apprenants",
    capabilities: [
      {
        id: "viewStats",
        label: "Voir la progression et les statistiques",
        permissions: ["read:stats"],
      },
      {
        id: "viewAiDashboard",
        label: "Suivre le décrochage et l'usage de l'IA",
        permissions: ["read:dashboardIa"],
      },
      {
        id: "viewFeedback",
        label: "Lire les retours des apprenants",
        permissions: ["read:feedback"],
      },
    ],
  },
  {
    title: "Apprentissage",
    capabilities: [
      {
        id: "followCourses",
        label: "Suivre ses formations et gérer son profil",
        permissions: permissionsFor(["read", ...MANAGE], ["cursus"]),
      },
      {
        id: "takeQuizzes",
        label: "Répondre aux quiz",
        permissions: ["read:quiz", "write:quiz"],
      },
      {
        id: "useAssistant",
        label: "Utiliser l'assistant pédagogique",
        permissions: ["read:chatbot", "write:chatbot"],
      },
    ],
  },
  {
    title: "Organisation",
    capabilities: [
      {
        id: "viewPeople",
        label: "Consulter les utilisateurs et les groupes",
        permissions: ["read:user", "read:group"],
      },
      {
        id: "manageGroups",
        label: "Gérer les groupes",
        permissions: permissionsFor(MANAGE, ["group"]),
      },
      {
        id: "manageUsers",
        label: "Gérer les comptes utilisateurs",
        permissions: permissionsFor(MANAGE, ["user"]),
      },
      {
        id: "viewRoles",
        label: "Consulter les rôles",
        permissions: ["read:role"],
      },
      {
        id: "manageRoles",
        label: "Gérer les rôles et leurs droits",
        permissions: permissionsFor(MANAGE, ["role"]),
      },
    ],
  },
];

/**
 * Droits qu'un apprenant (modèle de rang 3) peut recevoir au plus ; reprend
 * `resourcesRbacByRank[3]` de l'API. Au-delà, la capacité n'a aucun effet pour lui.
 */
const LEARNER_MODEL_RANK = 3;
const learnerCeiling: ReadonlySet<string> = new Set([
  ...permissionsFor(
    ["read"],
    [
      "tag",
      "user",
      "group",
      "formation",
      "parcours",
      "module",
      "course",
      "bonusSkill",
      "lesson",
      "cursus",
      "quiz",
      "chatbot",
      "resource",
      "stats",
    ],
  ),
  ...permissionsFor(["write"], ["cursus", "quiz", "chatbot", "feedback"]),
  "update:cursus",
  "delete:cursus",
]);

/** Groupes de capacités pertinentes pour le modèle d'un rôle ; ceux sans capacité sont omis. */
export function getCapabilityGroupsForRank(
  rank: number,
): readonly CapabilityGroup[] {
  if (rank < LEARNER_MODEL_RANK) return capabilityGroups;
  return capabilityGroups
    .map((group) => ({
      ...group,
      capabilities: group.capabilities.filter(({ permissions }) =>
        permissions.every((permission) => learnerCeiling.has(permission)),
      ),
    }))
    .filter((group) => group.capabilities.length > 0);
}

export const capabilities: readonly Capability[] = capabilityGroups.flatMap(
  (group) => group.capabilities,
);

export function getCapabilityState(
  capability: Capability,
  rolePermissions: ReadonlySet<string>,
): CapabilityState {
  const owned = capability.permissions.filter((permission) =>
    rolePermissions.has(permission),
  ).length;
  if (owned === 0) return "denied";
  return owned === capability.permissions.length ? "granted" : "partial";
}

export function getCapabilityStates(
  rolePermissions: readonly string[],
): Record<string, CapabilityState> {
  const owned = new Set(rolePermissions);
  return Object.fromEntries(
    capabilities.map((capability) => [
      capability.id,
      getCapabilityState(capability, owned),
    ]),
  );
}

/**
 * Permissions à ajouter et à retirer pour les seules capacités modifiées :
 * une capacité partielle non touchée reste telle quelle.
 */
export function getPermissionChanges(
  initial: Record<string, CapabilityState>,
  next: Record<string, CapabilityState>,
): { grant: string[]; revoke: string[] } {
  const changed = capabilities.filter(
    ({ id }) => next[id] !== initial[id],
  );
  const permissionsWithState = (state: CapabilityState) =>
    changed
      .filter(({ id }) => next[id] === state)
      .flatMap(({ permissions }) => permissions);

  return {
    grant: permissionsWithState("granted"),
    revoke: permissionsWithState("denied"),
  };
}

const stateLabels: Record<CapabilityState, string> = {
  granted: "Accordé",
  partial: "Partiel",
  denied: "Refusé",
};

/** Capacités dont l'état diffère, présentées avant et après pour confirmation. */
export function describeCapabilityChanges(
  before: Record<string, CapabilityState>,
  after: Record<string, CapabilityState>,
): Change[] {
  return capabilities
    .filter(({ id }) => before[id] !== after[id])
    .map(({ id, label }) => ({
      label,
      before: stateLabels[before[id]],
      after: stateLabels[after[id]],
    }));
}
