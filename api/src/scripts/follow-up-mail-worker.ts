import mongoose from "mongoose";
import { isDemoMode } from "../config/config.ts";
import { startFollowUpMailWorker } from "../services/follow-up-invitations.ts";
import { logger } from "../utils/logs/logger.ts";
import mongoConnect from "../utils/services/db/mongo-connect.ts";

// Aucun envoi sur l'instance de démonstration.
if (isDemoMode()) {
  logger.info("Mode démonstration : worker des formulaires de suivi inactif");
  process.exit(0);
}

await mongoConnect();
const stop = startFollowUpMailWorker();

async function shutdown() {
  await stop();
  await mongoose.disconnect();
  process.exit(0);
}

const onSignal = () =>
  void shutdown().catch((error) => {
    logger.error("Arrêt du worker des formulaires de suivi impossible", error);
    process.exit(1);
  });
process.once("SIGTERM", onSignal);
process.once("SIGINT", onSignal);
