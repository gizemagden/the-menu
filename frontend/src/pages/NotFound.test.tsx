import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NotFound from "./NotFound";
import type { User } from "../types";

const auth = vi.hoisted(() => ({
  value: { user: null as User | null, loading: false },
}));
vi.mock("../auth", () => ({ useAuth: () => auth.value }));

function renderPage() {
  return render(
    <MemoryRouter>
      <NotFound />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  auth.value = { user: null, loading: false };
});

describe("NotFound", () => {
  it("shows no auth-dependent link while the session is restoring", () => {
    auth.value = { user: null, loading: true };
    renderPage();
    expect(screen.getByText("We can’t find that page")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("links back to log in when signed out", () => {
    renderPage();
    expect(screen.getByRole("link", { name: "Back to log in" })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("links back to home when signed in", () => {
    auth.value = { user: { id: "u" } as unknown as User, loading: false };
    renderPage();
    expect(screen.getByRole("link", { name: "Back to Home" })).toHaveAttribute(
      "href",
      "/home",
    );
  });
});
