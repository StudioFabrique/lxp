import { type NextFunction, type Response } from "express";
import type { NotificationActor } from "../../models/notification/perimeter.ts";
import type CustomRequest from "../../utils/interfaces/express/custom-request.ts";
import notificationError from "./notification-error.ts";

/** Adapte une opération métier à HTTP : identité tirée de la session, erreurs homogènes. */
export default function notificationAction(
  statusCode: 200 | 201,
  run: (actor: NotificationActor, req: CustomRequest) => Promise<unknown>,
) {
  return async (req: CustomRequest, _res: Response, next: NextFunction) => {
    try {
      next({ statusCode, data: await run(req.auth!, req) });
    } catch (error) {
      next(notificationError(error));
    }
  };
}
