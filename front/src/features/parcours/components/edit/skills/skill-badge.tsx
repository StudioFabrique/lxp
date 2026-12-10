import { FC } from "react";

import TrophyIcon from "../../../../../../src/components/UI/svg/trophy-icon.component";

type Props = {
  badge?: string;
};

/** Illustration d'une compétence, à défaut un trophée. */
const SkillBadge: FC<Props> = ({ badge }) =>
  badge ? (
    <img
      className="size-full object-contain p-1"
      src={badge}
      alt="illustration badge"
    />
  ) : (
    <div className="size-7">
      <TrophyIcon />
    </div>
  );

export default SkillBadge;
