import { describe, expect, it } from "vitest";

import type StudentFeedback from "../../../utils/interfaces/student-feedback";
import { sortFeedbacks } from "./sort-feedbacks";

const feedback = (_id: string, name: string, feedbackAt: string) =>
  ({ _id, name, feedbackAt }) as StudentFeedback;

const list = [
  feedback("a", "Zoé", "2026-01-01"),
  feedback("b", "Alice", "2026-02-01"),
];
const ids = (items: StudentFeedback[]) => items.map((item) => item._id);

describe("sortFeedbacks", () => {
  it("trie par date, du plus récent au plus ancien", () => {
    expect(ids(sortFeedbacks(list, { id: "feedbackAt", desc: true }))).toEqual([
      "b",
      "a",
    ]);
  });

  it("trie par nom", () => {
    expect(ids(sortFeedbacks(list, { id: "name", desc: false }))).toEqual([
      "b",
      "a",
    ]);
  });
});
