import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function FormSubmit({ mode }) {
  const navigate = useNavigate();
  const { login, loginWithGoogle } = useAuth();
  const roleRef = useRef("student");

  useEffect(() => {
    if (mode === "join") {
      const form = document.querySelector(".register-card form");
      if (!form) return undefined;

      const radios = [...form.querySelectorAll('input[name="role"]')];
      const submitBtn = form.querySelector('button[type="submit"]');
      const signInLink = form.querySelector('.signin-text a[href="/login"]');
      const banner = document.getElementById("joinContextBanner");
      const googleSection = document.getElementById("googleJoinSection");
      const googleSlot = document.getElementById("googleSignInContainerJoin");

      const params = new URLSearchParams(window.location.search);
      const paramRole = params.get("role");
      const enrollId = params.get("enroll");
      const redirectParam = params.get("redirect");
      let selectedRole = paramRole === "instructor" ? "instructor" : "student";
      roleRef.current = selectedRole;

      if (banner && enrollId) {
        banner.style.display = "block";
        banner.textContent = "Create a Student account to complete your course enrollment.";
      }

      const buildExtraQuery = () => {
        const q = new URLSearchParams();
        if (redirectParam) q.set("redirect", redirectParam);
        if (enrollId) q.set("enroll", enrollId);
        const qs = q.toString();
        return qs ? `&${qs}` : "";
      };

      const syncRoleUI = () => {
        roleRef.current = selectedRole;
        radios.forEach((r) => {
          r.checked = r.value === selectedRole;
        });
        if (submitBtn) {
          submitBtn.textContent =
            selectedRole === "instructor"
              ? "Create Instructor Account →"
              : "Create Student Account →";
        }
        if (signInLink) {
          signInLink.setAttribute("href", `/login?role=${selectedRole}${buildExtraQuery()}`);
        }
      };

      const finishRedirect = async (email, password, role) => {
        if (role === "student" && (enrollId || redirectParam)) {
          await login({ identifier: email, password, role });
          if (enrollId) {
            navigate(`/courses/${encodeURIComponent(enrollId)}?autoEnroll=1`, { replace: true });
            return;
          }
          if (redirectParam && redirectParam.startsWith("/")) {
            navigate(redirectParam, { replace: true });
            return;
          }
        }
        window.alert("Account created successfully! Please sign in.");
        navigate(`/login?role=${role}${buildExtraQuery()}`);
      };

      const onRadioClick = (e) => {
        const input = e.target.closest('input[name="role"]');
        if (input) {
          selectedRole = input.value === "instructor" ? "instructor" : "student";
          syncRoleUI();
        }
      };

      const onSubmit = async (e) => {
        e.preventDefault();
        const name = document.getElementById("fullname")?.value.trim() || "";
        const email = document.getElementById("email")?.value.trim() || "";
        const phone = document.getElementById("phone")?.value.trim() || "";
        const password = document.getElementById("password")?.value || "";
        const confirmPassword = document.getElementById("confirm-password")?.value || "";

        if (password !== confirmPassword) {
          window.alert("Passwords do not match.");
          return;
        }

        if (submitBtn) submitBtn.disabled = true;
        try {
          const res = await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name,
              email,
              phone,
              password,
              role: selectedRole
            })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(data.message || "Registration failed.");
          }
          await finishRedirect(email, password, selectedRole);
        } catch (err) {
          window.alert(err.message || "Registration failed.");
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      };

      const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
      let pollTimer = null;
      const initGoogle = () => {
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
              const user = await loginWithGoogle({
                credential: response.credential,
                role: roleRef.current,
                mode: "register"
              });
              if (user.role === "student" && enrollId) {
                navigate(`/courses/${encodeURIComponent(enrollId)}?autoEnroll=1`, { replace: true });
              } else if (user.role === "student" && redirectParam && redirectParam.startsWith("/")) {
                navigate(redirectParam, { replace: true });
              } else {
                window.location.assign(`/${user.role}`);
              }
            } catch (err) {
              window.alert(err.message || "Google sign-up failed.");
            }
          }
        });
        window.google.accounts.id.renderButton(googleSlot, {
          theme: "outline",
          size: "large",
          width: 340,
          text: "signup_with"
        });
        return true;
      };

      if (googleClientId && !initGoogle()) {
        let tries = 0;
        pollTimer = setInterval(() => {
          tries += 1;
          if (initGoogle() || tries > 20) clearInterval(pollTimer);
        }, 250);
      }

      syncRoleUI();
      form.addEventListener("click", onRadioClick);
      form.addEventListener("submit", onSubmit);
      return () => {
        if (pollTimer) clearInterval(pollTimer);
        form.removeEventListener("click", onRadioClick);
        form.removeEventListener("submit", onSubmit);
      };
    }

    if (mode === "lead") {
      const form = document.querySelector(".form-card form");
      if (!form) return undefined;

      const radios = [...form.querySelectorAll('.student-options input[name="student"]')];
      let audience = "school";

      const syncAudience = () => {
        if (radios[0]) radios[0].checked = audience === "school";
        if (radios[1]) radios[1].checked = audience === "college";
      };

      const onRadioClick = (e) => {
        const input = e.target.closest('input[name="student"]');
        if (!input) return;
        const idx = radios.indexOf(input);
        audience = idx === 1 ? "college" : "school";
        syncAudience();
      };

      const onSubmit = async (e) => {
        e.preventDefault();
        const name = form.querySelector('input[type="text"]')?.value.trim() || "";
        const countryCode = form.querySelector(".phone-input select")?.value || "+91";
        const phone = form.querySelector('.phone-input input[type="tel"]')?.value.trim() || "";
        const email = form.querySelector('input[type="email"]')?.value.trim() || "";
        const interest = form.querySelector(".course-select")?.value || "Not sure yet";
        const submitBtn = form.querySelector('button[type="submit"]');

        if (submitBtn) submitBtn.disabled = true;
        try {
          const res = await fetch("/api/leads", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name,
              phone,
              countryCode,
              email,
              audience,
              interest
            })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(data.message || "Unable to submit request.");
          }
          form.reset();
          audience = "school";
          syncAudience();
          window.alert("Thank you! We will call you soon to recommend the right program.");
        } catch (err) {
          window.alert(err.message || "Unable to submit request.");
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      };

      syncAudience();
      form.addEventListener("click", onRadioClick);
      form.addEventListener("submit", onSubmit);
      return () => {
        form.removeEventListener("click", onRadioClick);
        form.removeEventListener("submit", onSubmit);
      };
    }

    return undefined;
  }, [mode, navigate, login, loginWithGoogle]);

  return null;
}
