import User from "../../interfaces/db/user.ts";

/**
 * Efface la présentation (« Qui suis-je ? ») des comptes existants : le champ a
 * été retiré. Passe par la collection, le schéma ne le connaissant plus.
 * Rejouable sans effet une fois les comptes nettoyés.
 */
export default async function removeUserDescription() {
  await User.collection.updateMany(
    { description: { $exists: true } },
    { $unset: { description: "" } },
  );
}
