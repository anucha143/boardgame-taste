import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CatalogFreshness } from "./catalog-freshness";

describe("CatalogFreshness", () => {
  it("announces stale catalog data and its source refresh time", () => {
    render(
      <CatalogFreshness
        cache="stale"
        fetchedAt="2026-07-17T08:30:00.000Z"
        locale="en"
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "This information may not be up to date",
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Saved data last refreshed",
    );
  });

  it("keeps fresh catalog metadata visually quiet", () => {
    render(
      <CatalogFreshness
        cache="fresh"
        fetchedAt="2026-07-17T08:30:00.000Z"
        locale="en"
      />,
    );

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByText(/^Updated /)).toBeInTheDocument();
  });
});
