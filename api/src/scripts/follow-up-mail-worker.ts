import mongoose from "mongoose";
import { isDemoMode } from "../config/config.ts";
import { startFollowUpMailWorker } from "../services/follow-up-invitations.ts";
import { startNotificationMailWorker } from "../services/notification-deliveries.ts";
import { logger } from "../utils/logs/logger.ts";
import mongoConnect from "../utils/services/db/mongo-connect.ts";

// Aucun envoi sur l'instance de démonstration.
if (isDemoMode()) {
  logger.info("Mode démonstration : worker des e-mails inactif");
  process.exit(0);
}

await mongoConnect();
const stops = [startFollowUpMailWorker(), startNotificationMailWorker()];

async function shutdown() {
  await Promise.all(stops.map((stop) => stop()));
  await mongoose.disconnect();
  process.exit(0);
}

const onSignal = () =>
  void shutdown().catch((error) => {
    logger.error("Arrêt du worker des e-mails impossible", error);
    process.exit(1);
  });
process.once("SIGTERM", onSignal);
process.once("SIGINT", onSignal);
