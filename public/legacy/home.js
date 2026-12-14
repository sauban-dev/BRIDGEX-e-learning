
document.addEventListener("DOMContentLoaded", () => {

    const consultation = document.querySelector(".consultation");

    if (!consultation) return;

    const elements = consultation.querySelectorAll(
        ".consult-content, .form-card"
    );

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }

    consultation.classList.add("reveal-ready");

    const observer = new IntersectionObserver((entries) => {

        entries.forEach(entry => {

            if (entry.isIntersecting) {

                entry.target.classList.add("show");

                observer.unobserve(entry.target);
            }

        });

    }, {
        threshold: 0.15
    });

    elements.forEach(element => {
        observer.observe(element);
    });

});
