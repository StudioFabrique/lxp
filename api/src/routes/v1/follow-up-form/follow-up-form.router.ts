import { Router } from "express";
import httpDeleteFollowUpForm from "../../../controllers/follow-up-form/http-delete-follow-up-form.ts";
import httpGetFollowUpForm from "../../../controllers/follow-up-form/http-get-follow-up-form.ts";
import httpGetFollowUpResponses from "../../../controllers/follow-up-form/http-get-follow-up-responses.ts";
import httpGetFollowUpForms from "../../../controllers/follow-up-form/http-get-follow-up-forms.ts";
import httpGetPendingFollowUpForms from "../../../controllers/follow-up-form/http-get-pending-follow-up-forms.ts";
import httpGetStudentFollowUpForm from "../../../controllers/follow-up-form/http-get-student-follow-up-form.ts";
import httpPostFollowUpAnswers from "../../../controllers/follow-up-form/http-post-follow-up-answers.ts";
import httpGetParcoursStudentFollowUp from "../../../controllers/follow-up-form/http-get-parcours-student-follow-up.ts";
import httpGetParcoursFollowUpForm from "../../../controllers/follow-up-form/http-get-parcours-follow-up-form.ts";
import httpPostFollowUpForm from "../../../controllers/follow-up-form/http-post-follow-up-form.ts";
import httpPutFollowUpForm from "../../../controllers/follow-up-form/http-put-follow-up-form.ts";
import checkPermissions from "../../../middleware/check-permissions.ts";
import checkRoleRank from "../../../middleware/check-role-rank.ts";
import {
  formIdValidator,
  parcoursIdValidator,
  postAnswersValidator,
  postFollowUpFormValidator,
  putFollowUpFormValidator,
} from "./follow-up-form.validators.ts";

const followUpFormRouter = Router();

/** Réservé aux superadmins et administrateurs, qui encadrent tous les parcours. */
const adminOnly = [checkPermissions("parcours"), checkRoleRank([0, 1])];

/** Réponses : réservées aux apprenants, pour les seuls formulaires qui leur ont été envoyés. */
const studentOnly = [
  checkPermissions("parcours", "read"),
  checkRoleRank([3], "Cette opération est réservée aux apprenants."),
];

// Avant `/:formId`, qui capterait sinon le segment `mine`.
followUpFormRouter.get("/mine", studentOnly, httpGetPendingFollowUpForms);
followUpFormRouter.get(
  "/mine/parcours/:parcoursId",
  studentOnly,
  parcoursIdValidator,
  httpGetParcoursStudentFollowUp,
);
followUpFormRouter.get(
  "/mine/:formId",
  studentOnly,
  formIdValidator,
  httpGetStudentFollowUpForm,
);
followUpFormRouter.post(
  "/mine/:formId",
  studentOnly,
  postAnswersValidator,
  httpPostFollowUpAnswers,
);

followUpFormRouter.get("/", adminOnly, httpGetFollowUpForms);
followUpFormRouter.get(
  "/parcours/:parcoursId",
  adminOnly,
  parcoursIdValidator,
  httpGetParcoursFollowUpForm,
);
followUpFormRouter.get(
  "/:formId/responses",
  adminOnly,
  formIdValidator,
  httpGetFollowUpResponses,
);
followUpFormRouter.get(
  "/:formId",
  adminOnly,
  formIdValidator,
  httpGetFollowUpForm,
);
followUpFormRouter.post(
  "/",
  adminOnly,
  postFollowUpFormValidator,
  httpPostFollowUpForm,
);
followUpFormRouter.put(
  "/:formId",
  adminOnly,
  putFollowUpFormValidator,
  httpPutFollowUpForm,
);
followUpFormRouter.delete(
  "/:formId",
  adminOnly,
  formIdValidator,
  httpDeleteFollowUpForm,
);

export default followUpFormRouter;
