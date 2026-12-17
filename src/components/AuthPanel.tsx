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

function mapAuthError(
  locale: Locale,
  mode: Mode,
  status: number,
  code?: string,
): string {
  if (code === "db_unavailable" || status === 503) {
    return t(locale, "authDbUnavailable");
  }
  if (mode === "register") {
    if (code === "email_taken" || status === 409) {
      return t(locale, "authEmailTaken");
    }
    if (code === "invalid_input" || status === 400) {
      return t(locale, "authInvalidInput");
    }
    return t(locale, "authRegisterFailed");
  }
  if (code === "invalid_credentials" || status === 401 || status === 400) {
    return t(locale, "authError");
  }
  return t(locale, "authLoginFailed");
}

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
    if (password.length < 8) {
      setError(t(locale, "authInvalidInput"));
      setBusy(false);
      return;
    }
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
      let data: { user?: AuthUser; error?: string; code?: string } = {};
      try {
        data = (await res.json()) as typeof data;
      } catch {
        data = {};
      }
      if (!res.ok) {
        setError(mapAuthError(locale, mode, res.status, data.code));
        return;
      }
      onAuth(data.user as AuthUser);
      setPassword("");
      setOpen(false);
    } catch {
      setError(
        mode === "register"
          ? t(locale, "authRegisterFailed")
          : t(locale, "authLoginFailed"),
      );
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
            setError(null);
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
            setError(null);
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
      <div className="auth-tabs" role="tablist" aria-label="Auth">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          className={`auth-tab ${mode === "login" ? "is-active" : ""}`}
          onClick={() => {
            setMode("login");
            setError(null);
          }}
        >
          {t(locale, "login")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "register"}
          className={`auth-tab ${mode === "register" ? "is-active" : ""}`}
          onClick={() => {
            setMode("register");
            setError(null);
          }}
        >
          {t(locale, "register")}
        </button>
      </div>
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
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <small>{t(locale, "passwordHint")}</small>
        </label>
        {error && (
          <p className="auth-form__error" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={busy}
        >
          {mode === "login"
            ? t(locale, "authSubmitLogin")
            : t(locale, "authSubmitRegister")}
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
