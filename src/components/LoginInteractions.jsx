import { useEffect } from "react";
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

export default function LoginInteractions() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // If already logged in (e.g., browser back or visiting /login directly for same role), redirect to portal.
  useEffect(() => {
    if (loading || !user) return;
    const requestedRole = new URLSearchParams(location.search).get("role");
    if (!requestedRole || requestedRole === user.role) {
      const target = location.state?.from || `/${user.role}`;
      navigate(target, { replace: true });
    }
  }, [user, loading, location.search, location.state, navigate]);

  useEffect(() => {
    const password = document.getElementById("password");
    const toggle = document.getElementById("togglePassword");
    const form = document.getElementById("loginForm");
    const identifierInput = document.getElementById("phone");
    const tabs = [...document.querySelectorAll(".role-tab")];
    const initialRole = new URLSearchParams(window.location.search).get("role") || "student";
    let currentRole = roleCopy[initialRole] ? initialRole : "student";

    const setRole = (nextRole) => {
      const normalized = roleCopy[nextRole] ? nextRole : "student";
      currentRole = normalized;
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
        create.href = `/join?role=${normalized}`;
      }
    };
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
        const from = location.state?.from;
        if (from && from.startsWith("/learn") && loggedUser.role === "student") {
          navigate(from, { replace: true });
        } else {
          window.location.assign(`/${loggedUser.role}`);
        }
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
      handlers.forEach(([tab, handler]) => tab.removeEventListener("click", handler));
      helpLinks.forEach((lnk) => lnk.removeEventListener("click", onHelpClick));
      chatBtn?.removeEventListener("click", onChatClick);
      toggle?.removeEventListener("click", onToggle);
      form?.removeEventListener("submit", onSubmit);
    };
  }, [login, location.state, navigate]);

  return null;
}
