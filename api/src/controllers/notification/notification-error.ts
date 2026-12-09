import { serverIssue } from "../../utils/constantes.ts";
import { logger } from "../../utils/logs/logger.ts";

/** Les erreurs métier gardent leur message ; les erreurs internes sont journalisées sans être exposées. */
export default function notificationError(error: unknown) {
  const { statusCode, message } = (error ?? {}) as {
    statusCode?: number;
    message?: string;
  };
  if (statusCode && statusCode < 500) return { statusCode, message };
  logger.error({ error });
  return { statusCode: 500, message: serverIssue };
}
