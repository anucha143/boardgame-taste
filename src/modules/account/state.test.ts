import { describe, expect, it } from "vitest";

import {
  INITIAL_LIBRARY,
  INITIAL_PLAYS,
  INITIAL_PROFILE,
} from "@/modules/demo/data";

import { parseAccountState } from "./state";

describe("account state", () => {
  it("keeps the complete fixture state compatible with persisted-state validation", () => {
    expect(
      parseAccountState({
        library: INITIAL_LIBRARY,
        plays: INITIAL_PLAYS,
        profile: INITIAL_PROFILE,
        hiddenRecommendations: [],
      }),
    ).toMatchObject({
      library: INITIAL_LIBRARY,
      plays: INITIAL_PLAYS,
      profile: INITIAL_PROFILE,
    });
  });
});
