import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function FormSubmit({ mode }) {
  const navigate = useNavigate();

  useEffect(() => {
    if (mode === "join") {
      const form = document.querySelector(".register-card form");
      if (!form) return undefined;

      const radios = [...form.querySelectorAll('input[name="role"]')];
      const submitBtn = form.querySelector('button[type="submit"]');
      const paramRole = new URLSearchParams(window.location.search).get("role");
      let selectedRole = paramRole === "instructor" ? "instructor" : "student";

      const syncRoleUI = () => {
        radios.forEach((r) => {
          r.checked = r.value === selectedRole;
        });
        if (submitBtn) {
          submitBtn.textContent =
            selectedRole === "instructor"
              ? "Create Instructor Account →"
              : "Create Student Account →";
        }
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
          window.alert("Account created successfully! Please sign in.");
          navigate(`/login?role=${selectedRole}`);
        } catch (err) {
          window.alert(err.message || "Registration failed.");
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      };

      syncRoleUI();
      form.addEventListener("click", onRadioClick);
      form.addEventListener("submit", onSubmit);
      return () => {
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
  }, [mode, navigate]);

  return null;
}
