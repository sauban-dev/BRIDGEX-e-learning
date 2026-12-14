import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import pageStyles from "../../styles/about.css?url";
import PageStyles from "../../components/PageStyles.jsx";


const teamMembers = [
  { name: "Muhammed Souban", role: "Managing Director (MD)", image: "/images/team photos/SOUBAN.jpg", description: "“Our vision is to make quality education accessible to everyone, empowering learners to grow beyond boundaries.”" },
  { name: "Muhammed Ansaf", role: "Operations Director (COO)", image: "/images/team photos/ANSAF.jpg", description: "“A great learning experience is built through consistency, teamwork, and attention to every detail.”" },
  { name: "Muhammed Sabith", role: "Academic Director", image: "/images/team photos/SABITH.jpg", description: "“Every course we create is designed to inspire curiosity, build knowledge, and make learning meaningful.”" },
  { name: "Muhammed Razi", role: "Technology Director (CTO)", image: "/images/team photos/RAZI.jpg", description: "“Technology becomes powerful when it transforms the way people learn, connect, and achieve.”" },
  { name: "Fathimathu Safa mp", role: "Marketing Director (CMO)", image: "/images/team photos/SAFAMP.jpg", description: "“Our goal is to connect learners with opportunities and turn our platform into a trusted learning destination.”" },
  { name: "Safa basheer", role: "Finance Director (CFO)", image: "/images/team photos/SAFABASHEER.jpg", description: "“Sustainable growth comes from smart decisions, responsible planning, and investing in the future of education.”" }
];

export default function About() {
  const [selectedMember, setSelectedMember] = useState(null);

  useEffect(() => {
    const selectors = '.why-section h2, .why-content, .mission-label, .mission h2, .offer-section .section-label, .offer-section h2, .offer-card, .team-section .section-label, .team-section h2, .team-member, .footer-main > *, .footer-bottom';
    const elements = document.querySelectorAll(selectors);
    if (!('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add('active'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });
    elements.forEach((element, index) => {
      if (element.classList.contains('offer-card') || element.classList.contains('team-member')) {
        element.classList.add('reveal-zoom');
        element.style.setProperty('--delay', `${(index % 6) * 0.12}s`);
      } else if (element.classList.contains('why-content')) {
        element.classList.add('reveal-right');
      } else {
        element.classList.add('reveal');
      }
      observer.observe(element);
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!selectedMember) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event) => { if (event.key === 'Escape') setSelectedMember(null); };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedMember]);

  return (
    <>
      <PageStyles href={pageStyles} />


<header className={"navbar"}>
<a href="#" className={"logo"}>BridgeX</a>
<nav>
<Link to="/" > Home </Link>
<Link to="/program">Programs</Link>
<Link to="/courses">Courses</Link>
<a href="#" style={{"textDecoration": "underline"}}>About</a>
</nav>
<div className={"nav-buttons"}>
<Link to="/login" className={"login"}>Login</Link>
<Link to="/join" className={"join"}>Join</Link>
</div>
</header>


<section className={"hero"}>
<h1>
            We're building a smarter way to
            learn, grow, and succeed.
        </h1>
<p>
            BridgeX is an online learning platform designed to make quality
            education accessible to everyone. Discover new skills, explore
            learning opportunities, and gain the knowledge you need to build
            your future.
        </p>
</section>
<hr />

<section className={"why-section"}>
<h2>Why we started BridgeX.</h2>
<div className={"why-content"}>
<p>
                Learning should not be limited by location, background, or
                opportunity. We believe everyone deserves access to quality
                education and the tools to develop their potential.
                
                That's why we created BridgeX — a digital learning platform
                that connects learners with valuable knowledge, practical
                skills, and opportunities for growth. Our goal is to make
                learning simple, accessible, and meaningful for everyone.
                <br /><br />
<strong>The future belongs to those who never stop learning.</strong>
</p>
</div>
</section>

<section className={"mission"}>
<div className={"mission-label"}>
<span></span> OUR MISSION
        </div>
<h2>
            To make quality education accessible to everyone,
            empowering learners to develop new skills, discover
            opportunities, and prepare for the future.
        </h2>
</section>

<section className={"offer-section"}>
<div className={"section-label"}>
<span></span> WHAT WE DO
        </div>
<h2>What We Offer</h2>
<div className={"offer-grid"}>
<div className={"offer-card"}>
<i className={"fa-solid fa-pen-ruler"}></i>
<h3>UI/UX Design</h3>
<p>Learn to create meaningful and user-friendly digital experiences.</p>
</div>
<div className={"offer-card"}>
<i className={"fa-solid fa-code"}></i>
<h3>Frontend Development</h3>
<p>Build modern and responsive websites using web technologies.</p>
</div>
<div className={"offer-card"}>
<i className={"fa-solid fa-server"}></i>
<h3>Backend Development</h3>
<p>Understand server-side programming, databases, and APIs.</p>
</div>
<div className={"offer-card"}>
<i className={"fa-solid fa-cloud"}></i>
<h3>Cloud &amp; DevOps</h3>
<p>Explore cloud computing, deployment, and development workflows.</p>
</div>
</div>
</section>


<section className={"team-section"}>
<div className={"section-label"}>
<span></span> OUR AWESOME TEAM
    </div>
<h2>Meet The Team</h2>
<div className={"team-grid"}>
<div className={"team-member"} role="button" tabIndex={0} onClick={() => setSelectedMember(teamMembers[0])} onKeyDown={(event) => event.key === "Enter" && setSelectedMember(teamMembers[0])}>
<img src="/images/team photos/SOUBAN.jpg" alt="Souban" />
<div className={"team-info"}>
<h3>Muhammed Souban</h3>
<p>Managing Director (MD)</p>
<span>View Profile ↗</span>
</div>
</div>
<div className={"team-member"} role="button" tabIndex={0} onClick={() => setSelectedMember(teamMembers[1])} onKeyDown={(event) => event.key === "Enter" && setSelectedMember(teamMembers[1])}>
<img src="/images/team photos/ANSAF.jpg" alt="Ansaf" />
<div className={"team-info"}>
<h3>Muhammed Ansaf</h3>
<p>Operations Director (COO)</p>
<span>View Profile ↗</span>
</div>
</div>
<div className={"team-member"} role="button" tabIndex={0} onClick={() => setSelectedMember(teamMembers[2])} onKeyDown={(event) => event.key === "Enter" && setSelectedMember(teamMembers[2])}>
<img src="/images/team photos/SABITH.jpg" alt="Sabith" />
<div className={"team-info"}>
<h3>Muhammed Sabith</h3>
<p>Academic Director</p>
<span>View Profile ↗</span>
</div>
</div>
<div className={"team-member"} role="button" tabIndex={0} onClick={() => setSelectedMember(teamMembers[3])} onKeyDown={(event) => event.key === "Enter" && setSelectedMember(teamMembers[3])}>
<img src="/images/team photos/RAZI.jpg" alt="Razi" />
<div className={"team-info"}>
<h3>Muhammed Razi kv</h3>
<p>Technology Director (CTO)</p>
<span>View Profile ↗</span>
</div>
</div>
<div className={"team-member"} role="button" tabIndex={0} onClick={() => setSelectedMember(teamMembers[4])} onKeyDown={(event) => event.key === "Enter" && setSelectedMember(teamMembers[4])}>
<img src="/images/team photos/SAFAMP.jpg" alt="Safamp" />
<div className={"team-info"}>
<h3>Fathimathu Safa mp</h3>
<p>Marketing Director (CMO)</p>
<span>View Profile ↗</span>
</div>
</div>
<div className={"team-member"} role="button" tabIndex={0} onClick={() => setSelectedMember(teamMembers[5])} onKeyDown={(event) => event.key === "Enter" && setSelectedMember(teamMembers[5])}>
<img src="/images/team photos/SAFABASHEER.jpg" alt="Safabasheer" />
<div className={"team-info"}>
<h3>Safa basheer</h3>
<p>Finance Director (CFO)</p>
<span>View Profile ↗</span>
</div>
</div>
</div>
</section>

{selectedMember && (
  <div className={"profile-overlay show"} onClick={(event) => { if (event.target === event.currentTarget) setSelectedMember(null); }}>
    <div className={"profile-modal"} role="dialog" aria-modal="true" aria-labelledby="profileName">
      <button className={"close-profile"} type="button" aria-label="Close profile" onClick={() => setSelectedMember(null)}>×</button>
      <div className={"profile-image"}><img src={selectedMember.image} alt={selectedMember.name} /></div>
      <div className={"profile-content"}>
        <span className={"profile-tag"}>BRIDGEX TEAM</span>
        <h2 id="profileName">{selectedMember.name}</h2>
        <h4>{selectedMember.role}</h4>
        <p>{selectedMember.description}</p>
        <div className={"profile-socials"}>
          <a href="#" aria-label="LinkedIn" onClick={(event) => event.preventDefault()}><i className={"fa-brands fa-linkedin-in"}></i></a>
          <a href="#" aria-label="Instagram" onClick={(event) => event.preventDefault()}><i className={"fa-brands fa-instagram"}></i></a>
        </div>
      </div>
    </div>
  </div>
)}

<footer className={"footer"}>
<div className={"footer-main"}>
<div className={"footer-brand"}>
<h2>BridgeX</h2>
<p>
                    A digital learning platform for students.
                    Built to inspire the next generation of
                    designers, developers, and innovators.
                </p>
<div className={"social-links"}>
<a href="#"><i className={"fa-brands fa-instagram"}></i></a>
<a href="#"><i className={"fa-brands fa-youtube"}></i></a>
<a href="#"><i className={"fa-brands fa-linkedin-in"}></i></a>
<a href="#"><i className={"fa-brands fa-x-twitter"}></i></a>
<a href="#"><i className={"fa-brands fa-facebook-f"}></i></a>
</div>
</div>
<div className={"footer-column"}>
<h4>COMPANY</h4>
<a href="#">About</a>
<a href="#">Contact</a>
</div>
<div className={"footer-column"}>
<h4>PROGRAMS</h4>
<a href="#">UI/UX Design</a>
<a href="#">Frontend Development</a>
<a href="#">Backend Development</a>
</div>
<div className={"footer-column"}>
<h4>REACH US</h4>
<a href="mailto:hello@bridgex.com">
<i className={"fa-regular fa-envelope"}></i> hello@bridgex.com
                </a>
<a href="tel:+918589999552">
<i className={"fa-solid fa-phone"}></i> +91 8589 999 552
                </a>
<p><i className={"fa-solid fa-location-dot"}></i> Kochi, Kerala, India</p>
<p><i className={"fa-solid fa-globe"}></i> Dubai, UAE</p>
</div>
</div>
<div className={"footer-bottom"}>
<p>© 2026 BridgeX. All rights reserved.</p>
<div>
<a href="#">Privacy Policy</a>
<a href="#">Terms of Service</a>
<a href="#">Refund Policy</a>
</div>
</div>
</footer>

    </>
  );
}
