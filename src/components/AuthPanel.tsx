"use client";

import { useState } from "react";
import { t, type Locale } from "@/lib/i18n";
import type { AuthUser } from "@/lib/types";

type Mode = "login" | "register";

type Props = {
  locale: Locale;
  user: AuthUser | null;
  onAuth: (user: AuthUser | null) => void;
  compact?: boolean;
};

export default function AuthPanel({ locale, user, onAuth, compact }: Props) {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(
        mode === "login" ? "/api/auth/login" : "/api/auth/register",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            mode === "login"
              ? { email, password }
              : { email, password, displayName },
          ),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "auth failed");
      onAuth(data.user as AuthUser);
      setPassword("");
      setOpen(false);
    } catch {
      setError(t(locale, "authError"));
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      onAuth(null);
    } finally {
      setBusy(false);
    }
  };

  if (user) {
    return (
      <div className={`auth-bar ${compact ? "auth-bar--compact" : ""}`}>
        <p className="auth-bar__who">
          {t(locale, "signedInAs", {
            email: user.displayName || user.email,
          })}
        </p>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={busy}
          onClick={logout}
        >
          {t(locale, "logout")}
        </button>
      </div>
    );
  }

  if (compact && !open) {
    return (
      <div className="auth-bar auth-bar--compact">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            setMode("login");
            setOpen(true);
          }}
        >
          {t(locale, "login")}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            setMode("register");
            setOpen(true);
          }}
        >
          {t(locale, "register")}
        </button>
      </div>
    );
  }

  return (
    <div className="auth-panel">
      <form className="auth-form" onSubmit={submit}>
        <h2 className="auth-form__title">
          {mode === "login" ? t(locale, "login") : t(locale, "register")}
        </h2>
        {mode === "register" && (
          <label className="auth-field">
            <span>{t(locale, "displayName")}</span>
            <input
              type="text"
              autoComplete="nickname"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </label>
        )}
        <label className="auth-field">
          <span>{t(locale, "email")}</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="auth-field">
          <span>{t(locale, "password")}</span>
          <input
            type="password"
            required
            minLength={8}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <small>{t(locale, "passwordHint")}</small>
        </label>
        {error && <p className="auth-form__error">{error}</p>}
        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={busy}
        >
          {mode === "login"
            ? t(locale, "authSubmitLogin")
            : t(locale, "authSubmitRegister")}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-block"
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setError(null);
          }}
        >
          {mode === "login"
            ? t(locale, "authSwitchToRegister")
            : t(locale, "authSwitchToLogin")}
        </button>
        {compact && (
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => setOpen(false)}
          >
            {t(locale, "closeView")}
          </button>
        )}
      </form>
    </div>
  );
}
