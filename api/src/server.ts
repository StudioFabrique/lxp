import http from "node:http";
import https from "node:https";
import { Server } from "socket.io";
import mongoConnect from "./utils/services/db/mongo-connect.ts";
import syncAnalyticsIndexes from "./utils/services/db/sync-analytics-indexes.ts";
import removeLegacyInterfaceRbac from "./utils/services/db/remove-legacy-interface-rbac.ts";
import syncTeacherContentRbac from "./utils/services/db/sync-teacher-content-rbac.ts";
import normalizeUserRoles from "./utils/services/db/normalize-user-roles.ts";
import removeUserDescription from "./utils/services/db/remove-user-description.ts";
import app from "./app.ts";
import { socket } from "./socket/socket.ts";
import { corsOrigins, isDemoMode, PORT } from "./config/config.ts";
import { authenticateSession } from "./utils/services/auth/authenticate-session.ts";
import {
  initializeContentAvailabilityNotifications,
  startContentAvailabilityWorker,
} from "./services/content-availability-notifications.ts";
import { initializeDropoutAnalysis } from "./services/dropout-analysis.ts";

// Couleurs du bandeau de démarrage, désactivées quand NO_COLOR est défini.
const ansi = (code: string, text: string) =>
  process.env.NO_COLOR ? text : `\x1b[${code}m${text}\x1b[0m`;

let server: http.Server | https.Server;

// Node comme SERVEUR (pour le frontend)
server = http.createServer(app);

export const io = new Server(server, {
  cors: { origin: corsOrigins, credentials: true },
  cookie: true,
});

io.use(async (socket, next) => {
  try {
    const cookies = Object.fromEntries(
      (socket.request.headers.cookie || "")
        .split(";")
        .map((part) => part.trim().split("="))
        .filter(([key, value]) => key && value)
        .map(([key, value]) => [key, decodeURIComponent(value)]),
    );
    socket.data.accessToken = cookies.accessToken;
    socket.data.auth = await authenticateSession(cookies.accessToken);
    next();
  } catch {
    next(new Error("unauthorized"));
  }
});

mongoInit();

async function mongoInit() {
  await mongoConnect();
  await normalizeUserRoles();
  await removeUserDescription();
  await removeLegacyInterfaceRbac();
  await syncTeacherContentRbac();
  await syncAnalyticsIndexes();
  await initializeDropoutAnalysis();
  await initializeContentAvailabilityNotifications();

  server.listen(PORT, () => {
    const technologies = "Express / TypeScript / PostgreSQL / MongoDB";
    const border = ansi("2", "─".repeat(technologies.length));
    console.log(
      [
        "",
        `  ${ansi("1;30;42", " API ")} ${ansi("32", "données et authentification")}`,
        "",
        `  ${border}`,
        `  ${ansi("2", technologies)}`,
        `  ${border}`,
        "",
        `  ${ansi("1;32", "http://localhost:" + PORT + "/")}`,
        `  ${ansi("2", "Cmd/Ctrl + clic sur le lien pour vérifier que l'API répond")}`,
        "",
      ].join("\n"),
    );
  });

  // Le temps réel est coupé en démonstration : ses gestionnaires écrivent en
  // base (suivi de connexion, feedbacks apprenants) sans passer par le verrou
  // HTTP, et tous les visiteurs partageant un même compte se retrouveraient
  // dans les mêmes salons.
  if (isDemoMode()) {
    console.log("Mode démonstration : temps réel désactivé.");
  } else {
    socket(io);
    startContentAvailabilityWorker();
  }
}
