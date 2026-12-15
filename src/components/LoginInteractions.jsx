import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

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
  const navigate = useNavigate();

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
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifier, password: pwd, role: currentRole })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || "Invalid credentials");
        }
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        navigate(`/${data.user.role}`, { replace: true });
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
    toggle?.addEventListener("click", onToggle);
    form?.addEventListener("submit", onSubmit);
    setRole(currentRole);
    return () => {
      handlers.forEach(([tab, handler]) => tab.removeEventListener("click", handler));
      toggle?.removeEventListener("click", onToggle);
      form?.removeEventListener("submit", onSubmit);
    };
  }, [navigate]);
  return null;
}
