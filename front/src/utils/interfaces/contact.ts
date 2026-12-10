export default interface Contact {
  id?: number;
  idMdb: string;
  firstname: string;
  lastname: string;
  role: string;
  /** Fourni par la liste des modules d'un parcours. */
  avatar?: string | null;
  isSelected?: boolean;
}

export interface ContactWithMail extends Contact {
  email: string;
  phone: string;
}
