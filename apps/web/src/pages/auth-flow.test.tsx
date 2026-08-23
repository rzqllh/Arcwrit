import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { readPendingIdea } from "../lib/pending-idea";
import { AuthCallbackPage } from "./auth-callback-page";
import { LandingPage } from "./landing-page";
import { LoginPage, type LoginAuthClient } from "./login-page";

describe("landing and authentication handoff", () => {
  beforeEach(() => {
    sessionStorage.clear();
    window.history.replaceState({}, "", "/");
  });

  afterEach(cleanup);

  it("preserves the landing idea and moves to login without a network call", () => {
    const screen = render(<LandingPage />);

    fireEvent.change(screen.getByLabelText("Punya ide software apa hari ini?"), {
      target: { value: "  POS sederhana untuk warung  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Urai Ide Sekarang" }));

    expect(readPendingIdea()).toBe("POS sederhana untuk warung");
    expect(window.location.pathname).toBe("/login");
    expect(window.location.search).toBe("?returnTo=%2Fapp%2Fnew");
  });

  it("starts Google and email passwordless login with the callback URL", async () => {
    const signInWithOAuth = vi.fn().mockResolvedValue({ error: null });
    const signInWithOtp = vi.fn().mockResolvedValue({ error: null });
    const auth: LoginAuthClient = { signInWithOAuth, signInWithOtp };
    const screen = render(<LoginPage auth={auth} />);

    fireEvent.click(screen.getByRole("button", { name: "Lanjut dengan Google" }));
    await waitFor(() => expect(signInWithOAuth).toHaveBeenCalledOnce());
    expect(signInWithOAuth.mock.calls[0][0]).toMatchObject({
      provider: "google",
    });

    screen.unmount();
    const emailScreen = render(<LoginPage auth={auth} />);

    fireEvent.change(emailScreen.getByLabelText("Email"), {
      target: { value: "user@example.com" },
    });
    fireEvent.click(
      emailScreen.getByRole("button", { name: "Kirim tautan masuk" }),
    );
    await waitFor(() => expect(signInWithOtp).toHaveBeenCalledOnce());
    expect(signInWithOtp.mock.calls[0][0]).toMatchObject({
      email: "user@example.com",
    });
  });

  it("exchanges the callback code then returns to new project", async () => {
    window.history.replaceState({}, "", "/auth/callback?code=oauth-code");
    const exchangeCodeForSession = vi.fn().mockResolvedValue({ error: null });

    render(<AuthCallbackPage auth={{ exchangeCodeForSession }} />);

    await waitFor(() =>
      expect(window.location.pathname).toBe("/app/new"),
    );
    expect(exchangeCodeForSession).toHaveBeenCalledWith("oauth-code");
  });
});
