import { Extension, InputRule, Node, nodePasteRule } from "@tiptap/core";
import { cn } from "../../../utils/cn";
import {
  allVariables,
  notificationVariables,
  variableLabel,
} from "../notification-variables";

type VariableChipOptions = {
  multipleRecipients: boolean;
  /** Variables utilisables dans ce message ; les autres s'affichent en erreur. */
  available: readonly string[];
};

const FIND_TYPED = /\{\{\s*([^{}]*?)\s*\}\}$/;
const FIND_PASTED = /\{\{\s*([^{}]*?)\s*\}\}/g;

const knownName = (match: RegExpMatchArray) =>
  allVariables.some((variable) => variable === match[1]) ? { name: match[1] } : false;

/** Pastille inline qui remplace `{{nom}}` dans le message, sans compteur d'utilisation. */
export const VariableChip = Node.create<VariableChipOptions>({
  name: "variable",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addOptions: () => ({ multipleRecipients: false, available: allVariables }),

  addAttributes: () => ({ name: { default: "" } }),

  parseHTML: () => [
    {
      tag: "span[data-variable]",
      getAttrs: (element) => ({ name: element.getAttribute("data-variable") }),
    },
  ],

  renderHTML({ node }) {
    const name = String(node.attrs.name);
    const variable = notificationVariables.find((item) => item.name === name);
    const usable = this.options.available.includes(name);
    return [
      "span",
      {
        "data-variable": name,
        class: cn(
          "badge badge-sm mx-0.5 select-none whitespace-nowrap align-middle font-semibold",
          usable ? "badge-primary" : "badge-error",
        ),
      },
      variable ? variableLabel(variable, this.options.multipleRecipients) : name,
    ];
  },

  renderText: ({ node }) => `{{${String(node.attrs.name)}}}`,

  addInputRules() {
    // `nodeInputRule` créerait une pastille vide pour un nom inconnu : on ne remplace que les variables connues.
    const { type } = this;
    return [
      new InputRule({
        find: FIND_TYPED,
        handler: ({ state, range, match }) => {
          const attributes = knownName(match);
          if (!attributes) return null;
          state.tr.replaceWith(range.from, range.to, type.create(attributes));
        },
      }),
    ];
  },

  addPasteRules() {
    return [nodePasteRule({ find: FIND_PASTED, type: this.type, getAttributes: knownName })];
  },
});

/** Champ sur une seule ligne : Entrée ne fait rien (le formulaire n'est pas soumis par erreur). */
export const EnterIgnored = Extension.create({
  name: "enterIgnored",
  addKeyboardShortcuts: () => ({ Enter: () => true }),
});

/** Entrée insère un retour à la ligne : le message reste un texte brut sur un seul paragraphe. */
export const EnterAsLineBreak = Extension.create({
  name: "enterAsLineBreak",
  addKeyboardShortcuts() {
    return { Enter: () => this.editor.commands.setHardBreak() };
  },
});
