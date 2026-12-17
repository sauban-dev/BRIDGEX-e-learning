
import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import pageStyles from "../../styles/program.css?url";
import PageStyles from "../../components/PageStyles.jsx";

export default function Program() {
  useEffect(() => {
    const elements = document.querySelectorAll(".reveal");
    let observer;

    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("visible");
              observer.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0.08,
          rootMargin: "0px 0px -20px 0px",
        }
      );

      elements.forEach((element) => observer.observe(element));
    } else {
      elements.forEach((element) =>
        element.classList.add("visible")
      );
    }

    requestAnimationFrame(() => {
      elements.forEach((element) => {
        if (
          element.getBoundingClientRect().top <
          window.innerHeight * 0.95
        ) {
          element.classList.add("visible");
          observer?.unobserve(element);
        }
      });
    });

    const backTop = document.querySelector(".back-top");

    const onScroll = () =>
      backTop?.classList.toggle("show", window.scrollY > 400);

    const onBackTop = () =>
      window.scrollTo({ top: 0, behavior: "smooth" });

    window.addEventListener("scroll", onScroll, {
      passive: true,
    });

    backTop?.addEventListener("click", onBackTop);
    onScroll();

    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
      backTop?.removeEventListener("click", onBackTop);
    };
  }, []);

  return (
    <>
      <PageStyles href={pageStyles} />

      {/* NAVBAR */}
      <header className="navbar">
        <a href="#" className="logo">
          BridgeX
        </a>

        <nav>
          <Link to="/">Home</Link>
          <a
            href="#"
            style={{ textDecoration: "underline" }}
          >
            Programs
          </a>
          <Link to="/courses">Courses</Link>
          <Link to="/about">About</Link>
        </nav>

        <div className="nav-buttons">
          <Link to="/login" className="login">
            Login
          </Link>
          <Link to="/join" className="join">
            Join
          </Link>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="hero" id="home">
        <div className="hero-content reveal">
          <span className="tag">LEARN WHAT'S NEXT</span>

          <h1>
            Discover
            <br />
            What's
            <br />
            <span>Next In</span>
            <br />
            <span>Digital</span>
            <br />
            <span>Innovation</span>
          </h1>

          <p>
            Build real skills. Explore new ideas.
            Shape your future in technology.
          </p>

          <div className="hero-buttons">
            <a href="#programs" className="primary-btn">
              Browse Catalogue ↗
            </a>

            <Link to="/talk" className="secondary-btn">
              Talk To An Adviser
            </Link>
          </div>
        </div>

        <div className="featured-card reveal">
          <div className="orbit-art">
            <div className="orbit-line"></div>
            <div className="orbit-circle"></div>
            <span className="dot dot1"></span>
            <span className="dot dot2"></span>
            <span className="dot dot3"></span>
            <div className="planet"></div>
          </div>

          <div className="card-meta">
            <span>✳ AI &amp; TECH</span>
            <span className="status">ENROLLING NOW</span>
          </div>

          <h3>AI Edge</h3>

          <p>
            AI Edge is a 3-week program that makes you
            AI-ready and competitive in a fast-changing
            industry. Learn AI tools, build real projects
            and create a professional portfolio.
          </p>

          <div className="card-bottom">
            <span>ONLINE · 3 WEEKS</span>
            <a href="#programs">View ↗</a>
          </div>
        </div>
      </section>

      {/* UPCOMING PROGRAMS SECTION */}
      <section className="upcoming-programs" id="programs">
        <div className="upcoming-container">

          <div className="upcoming-heading reveal">
            <h2>Upcoming Programs</h2>
          </div>

          <div className="upcoming-grid">

            <div className="upcoming-card reveal">
              <img
                src="/images/program3.jpg"
                alt="BridgeX Upcoming Program 1"
              />
            </div>

            <div className="upcoming-card reveal">
              <img
                src="/images/program2.jpg"
                alt="BridgeX Upcoming Program 2"
              />
            </div>

            <div className="upcoming-card reveal">
              <img
                src="/images/program1.jpg"
                alt="BridgeX Upcoming Program 3"
              />
            </div>

          </div>
        </div>
      </section>

      {/* PLATFORM SECTION */}
      <section className="platform" id="platform">
        <div className="section-heading reveal">
          <div>
            <span className="tag green">
              [ 02 ] WHAT YOU GET WITH EVERY PROGRAM
            </span>

            <h2>
              The Platform Around
              <br />
              the Programs.
            </h2>
          </div>
        </div>

        <div className="feature-grid">

          {/* CERTIFICATE */}
          <div className="feature-card certificate reveal">
            <div className="chat-visual">
              <div className="bubble dark-bubble">
                <i></i>
                <i></i>
                <i></i>
              </div>

              <div className="bubble green-bubble">
                <small>AI ✳</small>
                <i></i>
                <i></i>
                <i></i>
              </div>

              <span className="spark"></span>
            </div>

            <div className="feature-copy">
              <h3>
                Turn Your Learning Into Certified Achievements.
              </h3>

              <p>
                Earn recognized certificates by mastering
                practical skills and showcasing your
                learning achievements with BridgeX.
              </p>
            </div>
          </div>

          {/* ASSESSMENTS */}
          <div className="feature-card assessment reveal">
            <div className="assessment-window">
              <div className="progress wide"></div>
              <div className="progress medium"></div>
              <div className="progress wide"></div>
              <div className="progress short"></div>

              <div className="check-row">
                <span>✓</span>
                <i></i>
              </div>
            </div>

            <div className="feature-copy">
              <span className="tag">
                // PRACTICE + TRACK
              </span>

              <h3>Practices &amp; Assessments</h3>

              <p>
                Weekly auto-graded exercises and
                structured assessments. See your
                progress curve, not just a score.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* HOW TO CHOOSE SECTION */}
      <section className="steps-section">
        <div className="section-heading reveal">
          <div>
            <span className="tag">
              [ 03 ] HOW TO CHOOSE
            </span>

            <h2>
              Three Decisions,
              <br />
              Then You're Done.
            </h2>
          </div>
        </div>

        <div className="steps-grid">

          <div className="step reveal">
            <span>01</span>
            <h3>Pick a Domain</h3>

            <p>
              Start with what excites you.
              AI, Robotics, Space, Coding or Tech.
              You can always switch.
            </p>
          </div>

          <div className="step reveal">
            <span>02</span>
            <h3>Pick a Mode</h3>

            <p>
              Online live, recorded modules,
              or hybrid with offline labs.
              Match your week.
            </p>
          </div>

          <div className="step reveal">
            <span>03</span>
            <h3>Enroll or Apply</h3>

            <p>
              Subscription programs start the same week.
              Application programs go through a
              short mentor review.
            </p>
          </div>

        </div>
      </section>

      {/* MENTOR SECTION */}
      <section className="mentor-section" id="contact">
        <div className="mentor-banner reveal">
          <div>
            <span className="tag">[ 04 ] NOT SURE?</span>

            <h2>
              Talk to a Mentor,
              <br />
              Free for 20 Minutes.
            </h2>

            <p>
              The honest call. We'll suggest the right
              program, or none at all.
              <br />
              That's the deal.
            </p>
          </div>

          <Link to="/talk" className="mentor-btn">
            Book a Free Call ↗
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-main">

          <div className="footer-brand">
            <h2>BridgeX</h2>

            <p>
              A digital learning platform for students.
              Built to inspire the next generation of
              designers, developers, and innovators.
            </p>

            <div className="social-links">
              <a href="#">
                <i className="fa-brands fa-instagram"></i>
              </a>

              <a href="#">
                <i className="fa-brands fa-youtube"></i>
              </a>

              <a href="#">
                <i className="fa-brands fa-linkedin-in"></i>
              </a>

              <a href="#">
                <i className="fa-brands fa-x-twitter"></i>
              </a>

              <a href="#">
                <i className="fa-brands fa-facebook-f"></i>
              </a>
            </div>
          </div>

          <div className="footer-column">
            <h4>COMPANY</h4>
            <a href="#">About</a>
            <a href="#">Contact</a>
          </div>

          <div className="footer-column">
            <h4>PROGRAMS</h4>
            <a href="#">UI/UX Design</a>
            <a href="#">Frontend Development</a>
            <a href="#">Backend Development</a>
          </div>

          <div className="footer-column">
            <h4>REACH US</h4>

            <a href="mailto:hello@bridgex.com">
              <i className="fa-regular fa-envelope"></i>
              {" "}hello@bridgex.com
            </a>

            <a href="tel:+918589999552">
              <i className="fa-solid fa-phone"></i>
              {" "}+91 8589 999 552
            </a>

            <p>
              <i className="fa-solid fa-location-dot"></i>
              {" "}Kochi, Kerala, India
            </p>

            <p>
              <i className="fa-solid fa-globe"></i>
              {" "}Dubai, UAE
            </p>
          </div>

        </div>

        <div className="footer-bottom">
          <p>© 2026 BridgeX. All rights reserved.</p>

          <div>
            <a href="#">Privacy Policy</a>
            <a href="#">Terms of Service</a>
            <a href="#">Refund Policy</a>
          </div>
        </div>
      </footer>

      {/* BACK TO TOP */}
      <button className="back-top">↑</button>

    </>
  );
}
