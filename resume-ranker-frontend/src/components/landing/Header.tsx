"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Button, LinkButton } from "@/components/ui/Button";

export function Header() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);

  /* Transition to solid background after 40 px */
  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 40);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function handleSignOut() {
    await signOut();
    router.push("/");
  }

  return (
    <header
      className={[
        "fixed inset-x-0 top-0 z-50 transition-colors duration-300",
        scrolled
          ? "bg-[var(--color-ink-deep)] border-b border-[var(--color-ink-line)]"
          : "bg-transparent",
      ].join(" ")}
    >
      <div className="content-container flex h-16 items-center justify-between gap-4">
        {/* Wordmark */}
        <Link
          href="/"
          className="display-semibold text-[var(--color-paper)] text-lg shrink-0 hover:text-white transition-colors"
          aria-label="Resume Ranker — home"
        >
          Resume Ranker
        </Link>

        {/* Desktop nav */}
        <nav
          className="hidden items-center gap-6 md:flex"
          aria-label="Site navigation"
        >
          <Link
            href="/#how-it-works"
            className="text-[var(--color-mist)] text-sm font-medium hover:text-[var(--color-paper)] transition-colors"
          >
            How it works
          </Link>
          <Link
            href="/#questions"
            className="text-[var(--color-mist)] text-sm font-medium hover:text-[var(--color-paper)] transition-colors"
          >
            Questions
          </Link>

          {user ? (
            <>
              <Link
                href="/dashboard"
                className="text-[var(--color-mist)] text-sm font-medium hover:text-[var(--color-paper)] transition-colors"
              >
                Dashboard
              </Link>
              <span className="hidden text-[var(--color-mist)] text-sm lg:inline truncate max-w-[180px]">
                {user.email ?? user.displayName}
              </span>
              <Button
                variant="secondary"
                className="!h-9 !px-4 !text-sm"
                onClick={handleSignOut}
              >
                Log out
              </Button>
            </>
          ) : (
            <LinkButton
              href="/dashboard"
              variant="secondary"
              className="!h-9 !px-4 !text-sm"
            >
              Sign in
            </LinkButton>
          )}
        </nav>

        {/* Mobile: one CTA only */}
        <div className="flex md:hidden">
          {user ? (
            <LinkButton
              href="/dashboard"
              variant="primary"
              className="!h-10 !px-4 !text-sm"
            >
              Dashboard
            </LinkButton>
          ) : (
            <LinkButton
              href="/dashboard"
              variant="primary"
              className="!h-10 !px-4 !text-sm"
            >
              Sign in
            </LinkButton>
          )}
        </div>
      </div>
    </header>
  );
}
