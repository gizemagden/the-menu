import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GuestRoute, ProtectedRoute } from "./ProtectedRoute";
import type { User } from "../types";

const auth = vi.hoisted(() => ({
  value: { user: null as User | null, loading: false },
}));
vi.mock("../auth", () => ({ useAuth: () => auth.value }));

function renderGuard(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>login page</p>} />
        <Route path="/home" element={<p>home page</p>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/secret" element={<p>secret page</p>} />
        </Route>
        <Route element={<GuestRoute />}>
          <Route path="/guest" element={<p>guest page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  auth.value = { user: null, loading: false };
});

describe("route guards", () => {
  it("renders nothing and does not redirect while loading", () => {
    auth.value = { user: null, loading: true };
    const { container } = renderGuard("/secret");
    expect(screen.queryByText("login page")).toBeNull();
    expect(screen.queryByText("secret page")).toBeNull();
    expect(container).toBeEmptyDOMElement();
  });

  it("redirects to login once loading ends signed out", () => {
    renderGuard("/secret");
    expect(screen.getByText("login page")).toBeInTheDocument();
  });

  it("renders the page for a signed-in user", () => {
    auth.value = { user: { id: "u" } as unknown as User, loading: false };
    renderGuard("/secret");
    expect(screen.getByText("secret page")).toBeInTheDocument();
  });

  it("guest route waits while loading instead of showing the form", () => {
    auth.value = { user: null, loading: true };
    const { container } = renderGuard("/guest");
    expect(container).toBeEmptyDOMElement();
  });
});
