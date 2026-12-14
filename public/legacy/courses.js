
document.addEventListener("DOMContentLoaded", () => {

    // 1. Add animated background
    const bg = document.createElement("div");
    bg.className = "animated-bg";

    bg.innerHTML = `
        <div class="glow glow-one"></div>
        <div class="glow glow-two"></div>
        <div class="floating-shape shape-one"></div>
        <div class="floating-shape shape-two"></div>
        <div class="floating-shape shape-three"></div>
        <div class="floating-shape shape-four"></div>
    `;

    document.body.prepend(bg);


    // 2. Scroll reveal animation
    const revealElements = document.querySelectorAll(
        ".reveal, .reveal-left, .reveal-right"
    );

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("active");
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.15
    });

    revealElements.forEach(element => {
        observer.observe(element);
    });


    // 3. Course cards animation
    const cardObserver = new MutationObserver(() => {

        document.querySelectorAll(
            ".bx-course-card:not(.animated)"
        ).forEach((card, index) => {

            card.classList.add("animated");

            card.style.opacity = "0";
            card.style.transform = "translateY(35px)";

            card.style.transition =
                `opacity .7s ease ${index * 0.08}s,
                 transform .7s ease ${index * 0.08}s`;

            requestAnimationFrame(() => {
                card.style.opacity = "1";
                card.style.transform = "translateY(0)";
            });

        });

    });

    const grid = document.getElementById("coursesGrid");

    if (grid) {
        cardObserver.observe(grid, {
            childList: true,
            subtree: true
        });
    }


    // 4. Hero mouse movement effect
    const hero = document.querySelector(".bx-hero-banner");

    if (hero && window.matchMedia("(hover: hover)").matches) {
        hero.addEventListener("mousemove", (e) => {

            const rect = hero.getBoundingClientRect();

            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;

            hero.style.setProperty("--mouse-x", x * 15 + "px");
            hero.style.setProperty("--mouse-y", y * 15 + "px");

        });

        hero.addEventListener("mouseleave", () => {
            hero.style.setProperty("--mouse-x", "0px");
            hero.style.setProperty("--mouse-y", "0px");
        });
    }


    // 5. Button hover animation
    document.addEventListener("mouseover", (e) => {
        const button = e.target.closest(
            ".bx-course-btn, .bx-tab"
        );

        if (button) {
            button.style.transition = "all .3s ease";
        }
    });


    // 6. Smooth page entrance
    document.body.style.opacity = "0";

    requestAnimationFrame(() => {
        document.body.style.transition = "opacity .8s ease";
        document.body.style.opacity = "1";
    });

});
