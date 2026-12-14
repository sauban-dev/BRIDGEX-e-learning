import React from "react";
import { Link } from "react-router-dom";
import pageStyles from "../../styles/talk.css?url";
import PageStyles from "../../components/PageStyles.jsx";
import LegacyScript from "../../components/LegacyScript.jsx";

export default function Talk() {
  return (
    <>
      <PageStyles href={pageStyles} />


<div className={"animated-bg"}>
<div className={"floating-shape shape-one"}></div>
<div className={"floating-shape shape-two"}></div>
<div className={"floating-shape shape-three"}></div>
<div className={"floating-shape shape-four"}></div>
<div className={"glow-circle glow-one"}></div>
<div className={"glow-circle glow-two"}></div>
<div id="particles"></div>
</div>

<header className={"navbar"}>
<a href="#" className={"logo"}>BridgeX<span>.</span></a>
<nav>
<Link to="/" >Home</Link>
<Link to="/program">Programs</Link>
<Link to="/about">About</Link>
</nav>
<div className={"nav-buttons"}>
<Link to="/login" className={"login"}>Login</Link>
<Link to="/join" className={"join"}>Join</Link>
</div>
</header>

<main className={"container"}>

<section className={"intro"}>
<p className={"small-title reveal"}>
                — // CONTACT
            </p>
<h1 className={"reveal"}>Connect With Us.</h1>
<p className={"description reveal"}>
                Have questions about our courses or partnerships? Connect with the BridgeX team and take your next step in learning
            </p>
</section>

<div className={"content"}>

<div className={"form-box reveal-left"}>
<h2>
                    Send Us a Message
                    <i className={"fa-regular fa-paper-plane"}></i>
</h2>
<form id="contactForm">
<div className={"form-row"}>
<div className={"form-group"}>
<label htmlFor={"name"}>Name</label>
<input type="text" id="name" placeholder="Your name" required="" />
</div>
<div className={"form-group"}>
<label htmlFor={"email"}>Email</label>
<input type="email" id="email" placeholder="you@example.com" required="" />
</div>
</div>
<div className={"form-row"}>
<div className={"form-group"}>
<label htmlFor={"phone"}>Phone</label>
<input type="tel" id="phone" placeholder="Your phone number" />
</div>
<div className={"form-group"}>
<label htmlFor={"subject"}>Subject</label>
<select id="subject">
<option>General Enquiry</option>
<option>Course Enquiry</option>
<option>Technical Support</option>
<option>Partnership</option>
</select>
</div>
</div>
<div className={"form-group"}>
<label htmlFor={"message"}>Message</label>
<textarea id="message" placeholder="Tell us how we can help you..." required=""></textarea>
</div>
<button type="submit" className={"send-btn"}>

                        Send Message

                        <i className={"fa-solid fa-arrow-right"}></i>
</button>
<p className={"form-status"} id="formStatus" aria-live="polite"></p>
</form>
</div>

<aside className={"contact-side"}>
<div className={"info-box reveal-right"}>
<p className={"info-title"}>REACH US</p>
<div className={"contact-item"}>
<i className={"fa-regular fa-envelope"}></i>

                        hello@bridgex.com

                    </div>
<div className={"contact-item"}>
<i className={"fa-solid fa-phone"}></i>

                        +91 XXXXX XXXXX

                    </div>
<div className={"contact-item"}>
<i className={"fa-solid fa-location-dot"}></i>

                        Kerala, India

                        <br />
<span>BridgeX Learning Platform</span>
</div>
</div>

<div className={"social-box reveal-right"}>
<p className={"social-title"}>
                        FOLLOW OUR JOURNEY
                    </p>
<div className={"social-icons"}>
<a href="#" className={"social-icon"} aria-label="Instagram">
<i className={"fa-brands fa-instagram"}></i>
</a>
<a href="#" className={"social-icon"} aria-label="YouTube">
<i className={"fa-brands fa-youtube"}></i>
</a>
<a href="#" className={"social-icon"} aria-label="LinkedIn">
<i className={"fa-brands fa-linkedin-in"}></i>
</a>
<a href="#" className={"social-icon"} aria-label="X">
<i className={"fa-brands fa-x-twitter"}></i>
</a>
<a href="#" className={"social-icon"} aria-label="Facebook">
<i className={"fa-brands fa-facebook-f"}></i>
</a>
</div>
</div>
</aside>
</div>
</main>




      <LegacyScript src="/legacy/talk.js" />
    </>
  );
}
