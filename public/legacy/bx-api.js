(function () {
  const TOKEN_KEY = "token";
  const USER_KEY = "user";

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || "";
  }

  function getUser() {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || "null");
    } catch {
      return null;
    }
  }

  function setAuth(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearAuth() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function requireRole(role, redirectUrl) {
    const token = getToken();
    const user = getUser();
    if (!token || !user) {
      clearAuth();
      window.location.replace(redirectUrl || `/login?role=${role || "student"}`);
      return null;
    }
    if (role && user.role !== role) {
      window.location.replace(`/${user.role}`);
      return null;
    }
    return { token, user };
  }

  async function api(method, path, body, options = {}) {
    const token = getToken();
    const headers = {};
    if (token && !options.skipAuth) {
      headers.Authorization = `Bearer ${token}`;
    }
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    const res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });

    // Only treat 401 (invalid/expired token) as session expiration; 403 business errors should surface cleanly.
    if (res.status === 401 && options.redirectOnAuth) {
      clearAuth();
      window.location.replace(options.redirectOnAuth);
      throw new Error("Your session has expired. Please sign in again.");
    }

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || `Request failed (${res.status})`);
    }

    return res.status === 204 ? {} : res.json();
  }

  window.BX = {
    auth: {
      getToken,
      getUser,
      setAuth,
      clearAuth,
      requireRole
    },
    api
  };
})();
