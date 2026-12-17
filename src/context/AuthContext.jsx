import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const AuthContext = createContext(null);

const TOKEN_KEY = "token";
const USER_KEY = "user";

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || "");
  const [user, setUser] = useState(() => readStoredUser());
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const clearLegacyWindowCaches = useCallback(() => {
    try {
      delete window.__instQuizCache;
      delete window.__bxInstructorAbort;
      delete window.__bxStudentAbort;
      delete window.__bxAdminAbort;
    } catch {
      // Ignore non-configurable properties
    }
  }, []);

  const persistSession = useCallback(
    (nextToken, nextUser) => {
      clearLegacyWindowCaches();
      localStorage.setItem(TOKEN_KEY, nextToken);
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
      setToken(nextToken);
      setUser(nextUser);
    },
    [clearLegacyWindowCaches]
  );

  const clearSession = useCallback(() => {
    clearLegacyWindowCaches();
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken("");
    setUser(null);
  }, [clearLegacyWindowCaches]);

  const verifySession = useCallback(async () => {
    const storedToken = localStorage.getItem(TOKEN_KEY) || "";
    if (!storedToken) {
      setToken("");
      setUser(null);
      setLoading(false);
      return null;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${storedToken}` }
      });

      if (res.status === 401) {
        clearSession();
        return null;
      }

      if (res.ok) {
        const data = await res.json();
        if (data?.user) {
          localStorage.setItem(USER_KEY, JSON.stringify(data.user));
          setToken(storedToken);
          setUser(data.user);

          // Silently refresh JWT so active sessions remain valid across reloads.
          fetch("/api/auth/refresh", {
            method: "POST",
            headers: { Authorization: `Bearer ${storedToken}` }
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((refreshed) => {
              if (refreshed?.token && refreshed?.user) {
                persistSession(refreshed.token, refreshed.user);
              }
            })
            .catch(() => {});

          return data.user;
        }
      }
      return readStoredUser();
    } catch {
      // Preserve cached session during transient network errors; never auto-logout on offline hiccup.
      return readStoredUser();
    } finally {
      setLoading(false);
    }
  }, [clearSession, persistSession]);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === TOKEN_KEY || event.key === USER_KEY) {
        setToken(localStorage.getItem(TOKEN_KEY) || "");
        setUser(readStoredUser());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const login = useCallback(
    async ({ identifier, password, role }) => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password, role })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Invalid credentials");
      }
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const register = useCallback(async (payload) => {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || "Registration failed.");
    }
    return data;
  }, []);

  const loginWithGoogle = useCallback(
    async ({ credential, role, mode = "login" }) => {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential, role, mode })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Google authentication failed.");
      }
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on stateless logout.
    }
    try {
      window.google?.accounts?.id?.disableAutoSelect?.();
    } catch {
      // Ignore if Google Identity script is absent
    }
    clearSession();
  }, [clearSession]);

  const updateUser = useCallback((partial) => {
    setUser((prev) => {
      const next = prev ? { ...prev, ...partial } : partial;
      localStorage.setItem(USER_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(token && user),
      login,
      loginWithGoogle,
      register,
      logout,
      verifySession,
      updateUser
    }),
    [user, token, loading, login, loginWithGoogle, register, logout, verifySession, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
