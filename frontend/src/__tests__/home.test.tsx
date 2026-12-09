import { render, screen } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const pushMock = vi.fn();
const replaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({
    firebaseUser: null,
    me: null,
    loading: false,
    authError: null,
    clearAuthError: vi.fn(),
    setAuthError: vi.fn(),
    refreshMe: vi.fn(),
    signOutUser: vi.fn(),
  }),
}));

import HomePage from "@/app/page";

describe("HomePage", () => {
  beforeEach(() => {
    pushMock.mockReset();
    replaceMock.mockReset();
  });

  it("renders all four sign-in options in the exact required order", () => {
    render(<HomePage />);

    const optionLabels = [
      "Continue with Google",
      "Continue with Microsoft",
      "Continue with phone number",
      "Create account with email",
    ];

    const elements = optionLabels.map((label) => screen.getByText(label));
    for (let i = 0; i < elements.length - 1; i += 1) {
      const relation = elements[i].compareDocumentPosition(elements[i + 1]);
      expect(relation & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }

    expect(screen.getByText(/already have an account\?/i)).toBeTruthy();
    const signInLinks = screen.getAllByRole("link", { name: "Sign in" });
    expect(signInLinks.length).toBeGreaterThanOrEqual(1);
  });

  it("renders the sample ranking card in final rank order and disables animation under reduced motion", () => {
    render(<HomePage />);

    expect(screen.getByText("Sample")).toBeTruthy();
    const list = screen.getByRole("list", { name: /sample ranked candidates/i });
    const items = list.querySelectorAll("li");
    expect(items).toHaveLength(5);

    const names = Array.from(items).map((li) => li.textContent ?? "");
    expect(names[0]).toContain("#1");
    expect(names[0]).toContain("Ananya Rao");
    expect(names[0]).toContain("92%");
    expect(names[4]).toContain("#5");
    expect(names[4]).toContain("Neha Iyer");
    expect(names[4]).toContain("64%");

    // Verify CSS includes prefers-reduced-motion override showing final bars & zero offset
    const cssPath = path.resolve(process.cwd(), "src/app/globals.css");
    const css = fs.readFileSync(cssPath, "utf8");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("animation: none");
    expect(css).toContain("transform: translateY(0px)");
    expect(css).toContain("width: var(--bar-target, 0%)");
  });
});
