import findFollowUpForms from "./find-follow-up-forms.ts";

export default async function getFollowUpForm(formId: number) {
  const [form] = await findFollowUpForms({ id: formId });
  if (!form) {
    throw { statusCode: 404, message: "Le formulaire de suivi n'existe pas." };
  }
  return form;
}
