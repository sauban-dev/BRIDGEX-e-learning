import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const roleCopy = {
  student: {
    eyebrow: "// STUDENT PORTAL",
    heading: "Welcome Back.",
    intro: "Sign in as a Student to continue your learning journey.",
    button: "Login as Student",
    create: "Create a Student account →"
  },
  instructor: {
    eyebrow: "// INSTRUCTOR PORTAL",
    heading: "Welcome Back.",
    intro: "Sign in as an Instructor to manage your learning programs.",
    button: "Login as Instructor",
    create: "Create an Instructor account →"
  },
  admin: {
    eyebrow: "// ADMIN PORTAL",
    heading: "Welcome Back.",
    intro: "Sign in as an Admin to manage the BridgeX platform.",
    button: "Login as Admin",
    create: "Create an Admin account →"
  }
};

function resolvePostAuthDestination(loggedUser, search, stateFrom) {
  const params = new URLSearchParams(search);
  const enrollId = params.get("enroll");
  const redirect = params.get("redirect") || stateFrom;

  if (loggedUser.role === "student") {
    if (enrollId) {
      return `/courses/${encodeURIComponent(enrollId)}?autoEnroll=1`;
    }
    if (redirect && redirect.startsWith("/") && !redirect.startsWith("/login") && !redirect.startsWith("/join")) {
      return redirect;
    }
  }
  return `/${loggedUser.role}`;
}

export default function LoginInteractions() {
  const { user, loading, login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const currentRoleRef = useRef("student");

  // If already logged in for the requested role (and not explicitly switching), redirect to destination.
  useEffect(() => {
    if (loading || !user) return;
    const params = new URLSearchParams(location.search);
    const requestedRole = params.get("role");
    const forceSwitch = params.get("switch") === "1";
    if (forceSwitch) return;
    if (!requestedRole || requestedRole === user.role) {
      const target = resolvePostAuthDestination(user, location.search, location.state?.from);
      navigate(target, { replace: true });
    }
  }, [user, loading, location.search, location.state, navigate]);

  useEffect(() => {
    const password = document.getElementById("password");
    const toggle = document.getElementById("togglePassword");
    const form = document.getElementById("loginForm");
    const identifierInput = document.getElementById("phone");
    const banner = document.getElementById("authContextBanner");
    const googleSection = document.getElementById("googleAuthSection");
    const googleSlot = document.getElementById("googleSignInContainer");
    const tabs = [...document.querySelectorAll(".role-tab")];

    const params = new URLSearchParams(location.search);
    const enrollId = params.get("enroll");
    const redirectParam = params.get("redirect");
    const initialRole = params.get("role") || (enrollId ? "student" : "student");
    let currentRole = roleCopy[initialRole] ? initialRole : "student";
    currentRoleRef.current = currentRole;

    if (banner) {
      if (enrollId) {
        banner.style.display = "block";
        banner.textContent = "Sign in as a Student to complete enrollment in your selected course.";
      } else if (redirectParam) {
        banner.style.display = "block";
        banner.textContent = "Please sign in to continue to your requested page.";
      } else {
        banner.style.display = "none";
      }
    }

    const buildExtraQuery = () => {
      const q = new URLSearchParams();
      if (redirectParam) q.set("redirect", redirectParam);
      if (enrollId) q.set("enroll", enrollId);
      const qs = q.toString();
      return qs ? `&${qs}` : "";
    };

    const setRole = (nextRole) => {
      const normalized = roleCopy[nextRole] ? nextRole : "student";
      currentRole = normalized;
      currentRoleRef.current = normalized;
      const copy = roleCopy[normalized];
      tabs.forEach((tab) => {
        const active = tab.dataset.role === normalized;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
      });
      const eyebrow = document.getElementById("loginEyebrow");
      const heading = document.getElementById("loginHeading");
      const intro = document.getElementById("loginIntro");
      const submit = document.getElementById("loginSubmitBtn");
      const create = document.getElementById("loginCreateLink");
      if (eyebrow) eyebrow.textContent = copy.eyebrow;
      if (heading) heading.textContent = copy.heading;
      if (intro) intro.textContent = copy.intro;
      if (submit) submit.firstChild.textContent = copy.button + " ";
      if (create) {
        create.textContent = copy.create;
        create.href = `/join?role=${normalized}${buildExtraQuery()}`;
      }
    };

    const navigateAfterAuth = (loggedUser) => {
      const dest = resolvePostAuthDestination(loggedUser, location.search, location.state?.from);
      if (dest.startsWith("/courses/") || dest.startsWith("/learn/")) {
        navigate(dest, { replace: true });
      } else {
        window.location.assign(dest);
      }
    };

    // Initialize Google Identity Services button when configured
    const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    let pollTimer = null;
    const initGoogleButton = () => {
      if (!googleClientId || !googleSection || !googleSlot || !window.google?.accounts?.id) {
        return false;
      }
      googleSection.style.display = "block";
      googleSlot.innerHTML = "";
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        auto_select: false,
        ux_mode: "popup",
        callback: async (response) => {
          if (!response?.credential) return;
          try {
            const loggedUser = await loginWithGoogle({
              credential: response.credential,
              role: currentRoleRef.current,
              mode: "login"
            });
            navigateAfterAuth(loggedUser);
          } catch (err) {
            window.alert(err.message || "Google sign-in failed.");
          }
        }
      });
      window.google.accounts.id.renderButton(googleSlot, {
        theme: "outline",
        size: "large",
        width: 340,
        text: "continue_with",
        shape: "rectangular"
      });
      return true;
    };

    if (googleClientId && !initGoogleButton()) {
      let tries = 0;
      pollTimer = setInterval(() => {
        tries += 1;
        if (initGoogleButton() || tries > 20) {
          clearInterval(pollTimer);
        }
      }, 250);
    }

    const onToggle = () => {
      if (password) password.type = password.type === "password" ? "text" : "password";
    };
    const onSubmit = async (event) => {
      event.preventDefault();
      const identifier = identifierInput?.value.trim() || "";
      const pwd = password?.value || "";
      const submitBtn = document.getElementById("loginSubmitBtn");
      if (submitBtn) submitBtn.disabled = true;

      try {
        const loggedUser = await login({ identifier, password: pwd, role: currentRole });
        navigateAfterAuth(loggedUser);
      } catch (err) {
        window.alert(err.message || "Login failed.");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    };
    const handlers = tabs.map((tab) => {
      const handler = () => setRole(tab.dataset.role);
      tab.addEventListener("click", handler);
      return [tab, handler];
    });
    const helpLinks = [...document.querySelectorAll(".help-links a")];
    const chatBtn = document.querySelector(".visual-side .chat");
    const onHelpClick = (event) => {
      event.preventDefault();
      window.alert("Please contact support@bridgex.com or your administrator for password recovery / OTP assistance.");
    };
    const onChatClick = () => navigate("/talk");

    helpLinks.forEach((lnk) => lnk.addEventListener("click", onHelpClick));
    chatBtn?.addEventListener("click", onChatClick);
    toggle?.addEventListener("click", onToggle);
    form?.addEventListener("submit", onSubmit);
    setRole(currentRole);
    return () => {
      if (pollTimer) clearInterval(pollTimer);
      handlers.forEach(([tab, handler]) => tab.removeEventListener("click", handler));
      helpLinks.forEach((lnk) => lnk.removeEventListener("click", onHelpClick));
      chatBtn?.removeEventListener("click", onChatClick);
      toggle?.removeEventListener("click", onToggle);
      form?.removeEventListener("submit", onSubmit);
    };
  }, [login, loginWithGoogle, location.search, location.state, navigate]);

  return null;
}
