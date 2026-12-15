import bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { isDemoMode } from "../config/config.ts";
import { prisma } from "../utils/db.ts";
import mongoConnect from "../utils/services/db/mongo-connect.ts";
import User from "../utils/interfaces/db/user.ts";
import Group from "../utils/interfaces/db/group.ts";
import Role from "../utils/interfaces/db/role.ts";
import { env } from "../config/env.ts";
import seedDemoIndicators from "./demo-seed-indicators.ts";

/**
 * Prépare les trois comptes empruntés par les visiteurs de la démonstration.
 *
 * Ces comptes portent les rôles ordinaires, avec toutes leurs permissions : une
 * ability réduite à la lecture ferait *disparaître* les boutons d'action plutôt
 * que les afficher inertes, `PermissionGuard` masquant ce qu'il refuse, et
 * l'interface d'administration paraîtrait amputée. C'est le verrou
 * `demo-read-only` qui interdit d'écrire, pas leurs droits.
 *
 * Idempotent : il complète et répare, il ne recrée pas. Il est fait pour tourner
 * après chaque restauration du jeu de démonstration.
 */

const PROFILES = [
  {
    variable: "DEMO_ADMIN_EMAIL",
    role: "admin",
    firstname: "Dominique",
    lastname: "Démo",
  },
  {
    variable: "DEMO_TEACHER_EMAIL",
    // Formateur et non administrateur : « Évaluations » et les alertes de
    // groupe sont réservées à ce rôle.
    role: "teacher",
    firstname: "Camille",
    lastname: "Démo",
  },
  {
    variable: "DEMO_STUDENT_EMAIL",
    role: "student",
    firstname: "Alex",
    lastname: "Démo",
  },
] as const;

async function ensureAccount(profile: (typeof PROFILES)[number]) {
  const email = env[profile.variable]?.toLowerCase();
  if (!email) {
    throw new Error(
      `${profile.variable} n'est pas renseignée : impossible de préparer le compte « ${profile.role} ».`,
    );
  }

  const role = await Role.findOne({ role: profile.role });

  if (!role) {
    throw new Error(
      `Rôle « ${profile.role} » absent : appliquez d'abord les fixtures de rôles.`,
    );
  }

  let user = await User.findOne({ email });

  if (!user) {
    // Mot de passe aléatoire jamais communiqué : on n'entre pas dans la
    // démonstration par le formulaire de connexion mais par /v1/demo/session.
    user = await User.create({
      firstname: profile.firstname,
      lastname: profile.lastname,
      email,
      password: await bcrypt.hash(`${randomUUID()}@Dm99`, 10),
      isActive: true,
      emailVerified: true,
      roles: [role._id],
    });
    console.log(`  compte créé : ${email}`);
  } else {
    console.log(`  compte existant : ${email}`);
  }

  // Un compte inactif est refusé par `authenticateSession`, et l'onboarding
  // serveur doit rester neutre : le compte étant partagé par tous les visiteurs
  // simultanés, le premier qui terminerait le tutoriel le supprimerait pour les
  // suivants. Le tour de démonstration vit côté navigateur.
  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        isActive: true,
        roles: [role._id],
        onboarding: { status: "skipped", step: "", version: 1 },
      },
    },
  );

  const idMdb = user._id.toString();

  // Miroirs PostgreSQL, sans lesquels le compte est inutilisable : c'est la
  // règle appliquée par `models/user/create-user.ts` à toute création.
  if (role.rank === 1 || role.rank === 2) {
    const existing = await prisma.orm.public.Admin.where({ idMdb }).first();
    if (!existing) await prisma.orm.public.Admin.create({ idMdb });
  }

  if (role.rank === 2) {
    const existing = await prisma.orm.public.Contact.where({ idMdb }).first();
    if (!existing) {
      await prisma.orm.public.Contact.create({
        idMdb,
        role: role.label,
        phone: "Non Renseigné",
        email,
      });
    }
  }

  if (role.rank === 3) {
    const existing = await prisma.orm.public.Student.where({ idMdb }).first();
    if (!existing) await prisma.orm.public.Student.create({ idMdb });
  }

  return { user, role };
}

/**
 * Affecte le formateur de démonstration à chaque parcours publié et à ses
 * modules : sans ces affectations, son espace serait vide.
 */
async function ensureTeaching(userId: string) {
  const contact = await prisma.orm.public.Contact.where({ idMdb: userId })
    .select("id")
    .first();
  if (!contact) throw new Error("Fiche formateur de démonstration absente.");
  const contactId = contact.id;
  const parcours = await prisma.orm.public.Parcours.where((row) =>
    row.isPublished.eq(true),
  )
    .select("id")
    .include("modules", (modules) => modules.select("id"))
    .all();

  for (const { id: parcoursId, modules } of parcours) {
    const link = { parcoursId, contactId };
    if (!(await prisma.orm.public.ContactsOnParcours.where(link).first())) {
      await prisma.orm.public.ContactsOnParcours.create(link);
    }
    for (const { id: moduleId } of modules) {
      const assignment = { moduleId, contactId };
      if (!(await prisma.orm.public.ContactsOnModule.where(assignment).first())) {
        await prisma.orm.public.ContactsOnModule.create(assignment);
      }
    }
  }
  console.log(`  formateur affecté à ${parcours.length} parcours publié(s)`);
}

/**
 * Rattache l'apprenant de démonstration à chaque parcours publié.
 *
 * L'inscription est à cheval sur les deux bases : l'appartenance au groupe vit
 * dans Mongo, le rattachement du groupe au parcours dans PostgreSQL, et les deux
 * se rejoignent par `idMdb`. Sans ce montage, `check-content-access` répond 404
 * sur tout le contenu, et la démonstration apprenant serait vide.
 *
 * Un groupe ne peut être rattaché qu'à un seul parcours (`groupId` est unique
 * dans `GroupsOnParcours`) : on ajoute donc l'apprenant aux groupes que le jeu
 * de démonstration associe déjà à chaque parcours, plutôt que d'en créer un
 * seul qu'il faudrait lier à tous.
 */
async function ensureEnrollment(userId: string) {
  const liens = await prisma.orm.public.GroupsOnParcours.include(
    "parcours",
    (parcours) => parcours.select("id", "isPublished"),
  )
    .include("group", (group) => group.select("idMdb"))
    .all();

  const groupesMongo = [
    ...new Set(
      liens
        .filter((lien) => lien.parcours?.isPublished && lien.group?.idMdb)
        .map((lien) => lien.group!.idMdb),
    ),
  ];

  if (groupesMongo.length === 0) {
    console.warn(
      "  ⚠ aucun parcours publié rattaché à un groupe : l'apprenant de démonstration ne verra aucun contenu.",
    );
    return;
  }

  const { modifiedCount } = await Group.updateMany(
    { _id: { $in: groupesMongo }, users: { $ne: userId } },
    { $addToSet: { users: userId } },
  );

  console.log(
    modifiedCount > 0
      ? `  inscription ajoutée à ${modifiedCount} groupe(s) de parcours publié(s)`
      : "  inscription déjà en place",
  );
}

async function main() {
  if (!isDemoMode()) {
    throw new Error(
      "DEMO_MODE n'est pas activé : ce script ne doit tourner que sur l'instance de démonstration.",
    );
  }

  await mongoConnect();
  console.log("Préparation des comptes de démonstration…");

  let teacherId = "";
  let studentId: string | null = null;
  for (const profile of PROFILES) {
    const { user, role } = await ensureAccount(profile);
    if (role.rank === 3) {
      studentId = user._id.toString();
      await ensureEnrollment(studentId);
    } else if (role.rank === 2) {
      teacherId = user._id.toString();
      await ensureTeaching(teacherId);
    }
  }

  // Après les inscriptions : les indicateurs portent sur les membres des groupes.
  await seedDemoIndicators(teacherId, studentId);

  console.log("\x1b[32mComptes de démonstration prêts.\x1b[0m");
}

main()
  .catch((error) => {
    console.error("\x1b[31m" + (error?.message ?? error) + "\x1b[0m");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.close();
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
