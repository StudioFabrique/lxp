import { CheckCircle } from "lucide-react";
import FeelingLevel from "./feeling-level";
import { localeTime } from "../../../src/utils/helpers/locale-date";
import { AvatarSmall } from "../avatar/AvatarSmall";

interface AvatarCardProps {
  _id: string;
  /** Sans photo, les initiales sont affichées. */
  avatarSrc?: string | null;
  username: string;
  message: string;
  feelingLevel: number;
  feedbackAt: string;
  hasBeenReviewed: boolean;
  studentId: string;
  onReview: (studentId: string, feedbackId: string) => void;
}

export default function AvatarCard({
  _id,
  avatarSrc,
  username,
  message,
  feelingLevel,
  feedbackAt,
  hasBeenReviewed,
  studentId,
  onReview,
}: Readonly<AvatarCardProps>) {
  const [firstname = "", ...lastname] = username.trim().split(/\s+/);
  const handleReview = () => {
    if (!hasBeenReviewed) {
      onReview(studentId, _id);
    }
  };

  return (
    <>
      <span className="text-xs flex items-start gap-x-4">
        <AvatarSmall
          user={{
            avatar: avatarSrc ?? undefined,
            firstname,
            lastname: lastname.join(" "),
          }}
          noImgClassName="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-content"
          imgClassName="size-12 shrink-0 rounded-full object-cover"
        />
        <div className="h-5/6 flex-1 flex flex-col gap-y-2">
          <h2 className="font-bold capitalize">
            {username}
            <p className="lowercase font-normal text-xs">
              à {localeTime(feedbackAt)}
            </p>
          </h2>
          <span className="flex items-center justify-between">
            <p className="text-sm">{message}</p>
          </span>
        </div>
        <div className="h-full flex items-start gap-x-2">
          <FeelingLevel value={feelingLevel} />
        </div>
      </span>{" "}
      <div className="w-full flex justify-end gap-x-2">
        <button
          type="button"
          className="btn btn-xs btn-primary"
          disabled={hasBeenReviewed}
          onClick={handleReview}
        >
          {hasBeenReviewed ? (
            <span className="flex items-center gap-x-2">
              <p>Reviewed</p>
              <CheckCircle className="w-4 h-4" />
            </span>
          ) : (
            <p>Review</p>
          )}
        </button>
      </div>
    </>
  );
}
