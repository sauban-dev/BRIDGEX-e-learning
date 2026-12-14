
// Select elements for scroll animations

const animationElements = [
    ...document.querySelectorAll(
        '.why-section h2, .why-content, .mission-label, .mission h2, .offer-section .section-label, .offer-section h2, .offer-card, .team-section .section-label, .team-section h2, .team-member, .footer-main > *, .footer-bottom'
    )
];

// Assign animation styles
animationElements.forEach((element, index) => {

    if (element.classList.contains('why-section')) {
        element.classList.add('reveal-left');
    } 
    else if (element.classList.contains('why-content')) {
        element.classList.add('reveal-right');
    } 
    else if (element.classList.contains('mission h2')) {
        element.classList.add('reveal-right');
    } 
    else if (
        element.classList.contains('offer-card') ||
        element.classList.contains('team-member')
    ) {
        element.classList.add('reveal-zoom');

        element.style.setProperty(
            '--delay',
            `${(index % 6) * 0.12}s`
        );
    } 
    else {
        element.classList.add('reveal');
    }
});

// Intersection Observer
const observer = new IntersectionObserver((entries) => {

    entries.forEach(entry => {

        if (entry.isIntersecting) {
            entry.target.classList.add('active');

            observer.unobserve(entry.target);
        }

    });

}, {
    threshold: 0.15,
    rootMargin: '0px 0px -40px 0px'
});

// Observe all elements
animationElements.forEach(element => {
    observer.observe(element);
});


// TEAM MEMBER DETAILS

const teamMembers = [
    {
        name: "Muhammed Souban",
        role: "Managing Director (MD)",
        image: "/images/team photos/SOUBAN.jpg",
        description: "“Our vision is to make quality education accessible to everyone, empowering learners to grow beyond boundaries.”",
        linkedin: "#",
        instagram: "#"
    },

    {
        name: "Muhammed Ansaf",
        role: "Operations Director (COO)",
        image: "/images/team photos/ANSAF.jpg",
        description: "“A great learning experience is built through consistency, teamwork, and attention to every detail.”",
        linkedin: "#",
        instagram: "#"
    },

    {
        name: "Muhammed Sabith",
        role: "Academic Director",
        image: "/images/team photos/SABITH.jpg",
        description: "“Every course we create is designed to inspire curiosity, build knowledge, and make learning meaningful.”",
        linkedin: "#",
        instagram: "#"
    },

    {
        name: "Muhammed Razi",
        role: "Technology Director (CTO)",
        image: "/images/team photos/RAZI.jpg",
        description: "“Technology becomes powerful when it transforms the way people learn, connect, and achieve.”",
        linkedin: "#",
        instagram: "#"
    },

    {
        name: "Fathimathu Safa mp",
        role: "Marketing Director (CMO)",
        image: "/images/team photos/SAFAMP.jpg",
        description: "“Our goal is to connect learners with opportunities and turn our platform into a trusted learning destination.”",
        linkedin: "#",
        instagram: "#"
    },

    {
        name: "Safa basheer",
        role: "Finance Director (CFO)",
        image: "/images/team photos/SAFABASHEER.jpg",
        description: "“Sustainable growth comes from smart decisions, responsible planning, and investing in the future of education.”",
        linkedin: "#",
        instagram: "#"
    }
];


// OPEN PROFILE POPUP

function openProfile(index) {

    const member = teamMembers[index];

    document.getElementById("profileImage").src = member.image;
    document.getElementById("profileName").textContent = member.name;
    document.getElementById("profileRole").textContent = member.role;
    document.getElementById("profileDescription").textContent = member.description;

    document.getElementById("linkedinLink").href = member.linkedin;
    document.getElementById("instagramLink").href = member.instagram;

    document.getElementById("profileOverlay").classList.add("show");

    document.body.style.overflow = "hidden";
}


// CLOSE PROFILE POPUP

function closeProfile(event, force = false) {

    if (
        force ||
        event.target.id === "profileOverlay"
    ) {
        document.getElementById("profileOverlay").classList.remove("show");

        document.body.style.overflow = "";
    }
}


// CLOSE WITH ESCAPE KEY

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {
        document.getElementById("profileOverlay").classList.remove("show");
        document.body.style.overflow = "";
    }

});

