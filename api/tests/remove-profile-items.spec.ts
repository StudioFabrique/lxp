import { afterEach, describe, expect, it, jest } from "@jest/globals";
import User from "../src/utils/interfaces/db/user.ts";
import removeProfileItems from "../src/models/user/remove-profile-items.ts";

describe("centres d'intérêt et liens modifiés par un tiers", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("retire les éléments absents sans jamais en ajouter", async () => {
    jest.spyOn(User, "findById").mockReturnValue({
      select: async () => ({ hobbies: ["h1", "h2"], links: ["l1"] }),
    } as never);
    const update = jest
      .spyOn(User, "updateOne")
      .mockResolvedValue({} as never);

    await removeProfileItems("user", {
      hobbies: [{ _id: "h2" }, { _id: "ajoute" }, {}],
      links: [],
    });

    expect(update.mock.calls[0]).toEqual([
      { _id: "user" },
      { hobbies: ["h2"], links: [] },
    ]);
  });
});
