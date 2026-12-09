import type { Auth, User } from "firebase/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockSignOut = vi.fn();

vi.mock("firebase/auth", () => ({
  signOut: (...args: unknown[]) => mockSignOut(...args),
}));

vi.mock("@/lib/firebase", () => ({
  getFirebaseAuth: () => ({ currentUser: null }),
}));

import { apiRequest } from "@/lib/api";

describe("apiRequest", () => {
  beforeEach(() => {
    mockSignOut.mockReset();
    vi.restoreAllMocks();
  });

  it("sends Bearer header, retries once with forced refresh on 401, and signs out if retry fails", async () => {
    const getIdTokenMock = vi
      .fn()
      .mockResolvedValueOnce("stale-token")
      .mockResolvedValueOnce("fresh-token");

    const fakeUser = {
      uid: "u1",
      getIdToken: getIdTokenMock,
    } as unknown as User;
    const fakeAuth = { currentUser: fakeUser } as unknown as Auth;

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: { code: "invalid_token", message: "Expired" },
          }),
          { status: 401 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), { status: 200 }),
      );

    const okResult = await apiRequest<{ ok: boolean }>("/api/v1/me/", {
      user: fakeUser,
      auth: fakeAuth,
    });

    expect(okResult).toEqual({ ok: true });
    expect(getIdTokenMock).toHaveBeenNthCalledWith(1, false);
    expect(getIdTokenMock).toHaveBeenNthCalledWith(2, true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(
      (fetchMock.mock.calls[0]?.[1]?.headers as Record<string, string>)
        .Authorization,
    ).toBe("Bearer stale-token");
    expect(
      (fetchMock.mock.calls[1]?.[1]?.headers as Record<string, string>)
        .Authorization,
    ).toBe("Bearer fresh-token");
    expect(mockSignOut).not.toHaveBeenCalled();

    // Second test: retry also returns 401 -> signs out
    getIdTokenMock.mockResolvedValue("still-bad");
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: "invalid_token", message: "Bad token" },
        }),
        { status: 401 },
      ),
    );

    await expect(
      apiRequest("/api/v1/me/", { user: fakeUser, auth: fakeAuth }),
    ).rejects.toMatchObject({ status: 401, code: "invalid_token" });
    expect(mockSignOut).toHaveBeenCalledWith(fakeAuth);
  });
});
