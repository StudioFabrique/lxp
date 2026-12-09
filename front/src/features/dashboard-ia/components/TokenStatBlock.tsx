import StatBlock from "../../../components/UI/stat-block";

type Props = {
  label: string;
  value: number;
  /** Précision sous le libellé. */
  hint?: string;
};

/** Total de tokens : le bloc de statistique commun de l'application. */
export default function TokenStatBlock({ label, value, hint }: Readonly<Props>) {
  return <StatBlock label={label} hint={hint} value={value} />;
}
