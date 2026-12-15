import React from "react";
import { Link } from "react-router-dom";
import pageStyles from "../../styles/home.css?url";
import PageStyles from "../../components/PageStyles.jsx";
import LegacyScript from "../../components/LegacyScript.jsx";
import FormSubmit from "../../components/FormSubmit.jsx";

export default function Home() {
  return (
    <>
      <PageStyles href={pageStyles} />


<header className={"navbar"}>
<a href="#" className={"logo"}>BridgeX</a>
<nav>
<a href="#" style={{"textDecoration": "underline"}}> Home </a>
<Link to="/program">Programs</Link>
<Link to="/courses">Courses</Link>
<Link to="/about">About</Link>
</nav>
<div className={"nav-buttons"}>
<Link to="/login" className={"login"}>Login</Link>
<Link to="/join" className={"join"}>Join</Link>
</div>
</header>

<section className={"hero"}>
<div className={"hero-container"}>
<div className={"hero-content"}>
<span className={"hero-label"}>LEARN • CREATE • INNOVATE</span>
<h1>
                    Redefining<br />
                    Digital Learning<br />
                    Through<br />
                    Innovation<br />
                    And Growth.
                </h1>
<p>
                    Build your future with industry-ready
                    technology skills.
                </p>
</div>

<div className={"hero-art"}>
<div className={"phone"}>
<div className={"phone-camera"}></div>
<div className={"phone-screen"}>
<div className={"gear"}>
<i className={"fa-solid fa-gear"}></i>
</div>
<div className={"chat"}>
<i className={"fa-solid fa-ellipsis"}></i>
</div>
<div className={"book"}>
<i className={"fa-solid fa-book-open"}></i>
</div>
<div className={"ball"}>
<i className={"fa-solid fa-chart-pie"}></i>
</div>
</div>
</div>
<div className={"art-shadow"}></div>
</div>
</div>
</section>

<section className={"cta-section"} id="programs">
<div className={"cta-box"}>
<span className={"cta-tag"}>YOUR FUTURE STARTS HERE</span>
<h2>
                Your Next Chapter<br />
                Starts Here.
            </h2>
<p>Find What Moves You Forward.</p>
<Link to="/courses" className={"cta-btn"}>
                View All Programs
                <i className={"fa-solid fa-arrow-right"}></i>
</Link>
<div className={"cta-circle circle-one"}></div>
<div className={"cta-circle circle-two"}></div>
</div>
</section>

<section className={"consultation"} id="about">
<div className={"consult-container"}>
<div className={"consult-content"}>
<span className={"small-label"}>
                    — [01] BOOK A FREE CALL
                </span>
<h2>
                    Not Sure<br />
                    Where to Start?
                </h2>
<p>
                    Tell us about the student, we'll recommend
                    the right program in a quick call.
                </p>
</div>

<div className={"form-card"}>
<form>
<label>Your name</label>
<input type="text" placeholder="Anya Sharma" required="" />
<label>Phone number</label>
<div className={"phone-input"}>
<select>
<option>🇮🇳 +91</option>
<option>🇦🇪 +971</option>
<option>🇺🇸 +1</option>
</select>
<input type="tel" placeholder="98xxxxxxxx" required="" />
</div>
<label>Email</label>
<input type="email" placeholder="you@school.edu" required="" />
<label>I'm looking for</label>
<div className={"student-options"}>
<label>
<input type="radio" name="student" checked="" />
<span>School student</span>
</label>
<label>
<input type="radio" name="student" />
<span>College student</span>
</label>
</div>
<label>Interested in</label>
<select className={"course-select"}>
<option>Not sure yet</option>
<option>UI/UX Design</option>
<option>Frontend Development</option>
<option>Backend Development</option>
<option>Full Stack Development</option>
<option>Artificial Intelligence</option>
</select>
<button type="submit" className={"book-btn"}>
                        Book My Free Call
                        <i className={"fa-solid fa-arrow-right"}></i>
</button>
</form>
</div>
</div>
</section>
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



      <LegacyScript src="/legacy/home.js" />
      <FormSubmit mode="lead" />
    </>
  );
}
