import { useEffect } from "react";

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
  useEffect(() => {
    const password = document.getElementById("password");
    const toggle = document.getElementById("togglePassword");
    const form = document.getElementById("loginForm");
    const tabs = [...document.querySelectorAll(".role-tab")];
    const role = new URLSearchParams(window.location.search).get("role") || "student";

    const setRole = (nextRole) => {
      const copy = roleCopy[nextRole] || roleCopy.student;
      tabs.forEach((tab) => {
        const active = tab.dataset.role === nextRole;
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
        create.href = `/join?role=${nextRole}`;
      }
    };
    const onToggle = () => {
      if (password) password.type = password.type === "password" ? "text" : "password";
    };
    const onSubmit = (event) => {
      event.preventDefault();
      window.alert("Welcome to BridgeX!");
    };
    const handlers = tabs.map((tab) => {
      const handler = () => setRole(tab.dataset.role);
      tab.addEventListener("click", handler);
      return [tab, handler];
    });
    toggle?.addEventListener("click", onToggle);
    form?.addEventListener("submit", onSubmit);
    setRole(role);
    return () => {
      handlers.forEach(([tab, handler]) => tab.removeEventListener("click", handler));
      toggle?.removeEventListener("click", onToggle);
      form?.removeEventListener("submit", onSubmit);
    };
  }, []);
  return null;
}
