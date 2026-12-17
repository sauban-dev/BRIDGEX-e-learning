
document.addEventListener("DOMContentLoaded", function () {
    if (!document.getElementById("contactForm")) return;


    // =====================================
    // 1. FLOATING PARTICLES
    // =====================================

    const particleContainer =
        document.getElementById("particles");

    if (particleContainer) {

        for (let i = 0; i < 35; i++) {

            const particle = document.createElement("span");

            particle.classList.add("particle");

            particle.style.left =
                Math.random() * 100 + "%";

            particle.style.animationDuration =
                (8 + Math.random() * 12) + "s";

            particle.style.animationDelay =
                Math.random() * -20 + "s";

            const size = 3 + Math.random() * 5;

            particle.style.width = size + "px";

            particle.style.height = size + "px";

            particleContainer.appendChild(particle);

        }

    }



    // =====================================
    // 2. SCROLL REVEAL ANIMATION
    // =====================================

    const revealElements = document.querySelectorAll(
        ".reveal, .reveal-left, .reveal-right"
    );

    const observer = new IntersectionObserver(

        function (entries) {

            entries.forEach(function (entry) {

                if (entry.isIntersecting) {

                    entry.target.classList.add("active");

                    observer.unobserve(entry.target);

                }

            });

        },

        {
            threshold: 0.1
        }

    );


    revealElements.forEach(function (element) {

        observer.observe(element);

    });



    // =====================================
    // 3. MOUSE MOVEMENT EFFECT
    // =====================================

    const shapes =
        document.querySelectorAll(".floating-shape");

    let mouseX = 0;
    let mouseY = 0;

    document.addEventListener("mousemove", function (event) {

        mouseX = (event.clientX / window.innerWidth - 0.5);

        mouseY = (event.clientY / window.innerHeight - 0.5);

        shapes.forEach(function (shape, index) {

            const speed = (index + 1) * 15;

            shape.style.setProperty(
                "--mouse-x",
                mouseX * speed + "px"
            );

            shape.style.setProperty(
                "--mouse-y",
                mouseY * speed + "px"
            );

        });

    });



    // =====================================
    // 4. CONTACT FORM
    // =====================================

    const contactForm =
        document.getElementById("contactForm");

    const formStatus =
        document.getElementById("formStatus");


    if (contactForm) {

        contactForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const payload = {
                name: document.getElementById("name")?.value.trim() || "",
                email: document.getElementById("email")?.value.trim() || "",
                phone: document.getElementById("phone")?.value.trim() || "",
                subject: document.getElementById("subject")?.value || "General Enquiry",
                message: document.getElementById("message")?.value.trim() || ""
            };

            const btn = contactForm.querySelector('button[type="submit"]');
            if (btn) btn.disabled = true;

            try {
                await window.BX.api("POST", "/inquiries", payload, { skipAuth: true });

                formStatus.textContent =
                    "Thank you! Your message has been received.";

                formStatus.style.color = "#3368A0";

                formStatus.style.animation =
                    "fadeIn 0.5s ease";

                contactForm.reset();
            } catch (err) {
                formStatus.textContent =
                    err.message || "Unable to send your message. Please try again.";

                formStatus.style.color = "#b3402f";

                formStatus.style.animation =
                    "fadeIn 0.5s ease";
            } finally {
                if (btn) btn.disabled = false;
            }

        });

    }



    // =====================================
    // 5. SOCIAL ICON ANIMATION
    // =====================================

    const socialIcons =
        document.querySelectorAll(".social-icon");

    socialIcons.forEach(function (icon) {

        icon.addEventListener("mouseenter", function () {

            icon.style.transform =
                "translateY(-7px) rotate(10deg) scale(1.1)";

        });

        icon.addEventListener("mouseleave", function () {

            icon.style.transform =
                "translateY(0) rotate(0) scale(1)";

        });

    });


}, { once: true });
