import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { usePathname, useSearchParams } from "./next-navigation";

describe("static-shell navigation shim", () => {
  afterEach(() => {
    window.history.replaceState(null, "", "/en/discover");
  });

  it("updates pathname and search params after history replacement", () => {
    window.history.replaceState(null, "", "/en/discover?layout=list");
    const { result } = renderHook(() => ({
      pathname: usePathname(),
      searchParams: useSearchParams(),
    }));

    expect(result.current.pathname).toBe("/en/discover");
    expect(result.current.searchParams.get("layout")).toBe("list");

    act(() => {
      window.history.replaceState(null, "", "/en/discover?q=Azul&layout=cards");
    });

    expect(result.current.searchParams.get("q")).toBe("Azul");
    expect(result.current.searchParams.get("layout")).toBe("cards");
  });
});
