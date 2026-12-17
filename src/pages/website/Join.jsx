import React from "react";
import { Link } from "react-router-dom";
import pageStyles from "../../styles/join.css?url";
import PageStyles from "../../components/PageStyles.jsx";
import FormSubmit from "../../components/FormSubmit.jsx";


export default function Join() {
  return (
    <>
      <PageStyles href={pageStyles} />


<header className={"navbar"}>
<a href="#" className={"logo"}>BridgeX</a>
<nav>
<Link to="/" > Home </Link>
<Link to="/program">Programs</Link>
<Link to="/courses">Courses</Link>
<Link to="/about">About</Link>
</nav>
<div className={"nav-buttons"}>
<Link to="/login" className={"login"}>Login</Link>
<Link to="/join" className={"join"}>Join</Link>
</div>
</header>

<main className={"main-container"}>
<div className={"register-card"}>
<div className={"tag"}>JOIN BRIDGEX</div>
<h1>Create Your Learning Account</h1>
<p className={"subtitle"}>
                Register as a Student to enroll in courses,
                or as an Instructor to teach.
            </p>

<form>

<label className={"section-label"}>
                    I am joining as a
                </label>
<div className={"role-selection"}>
<label className={"role-option"}>
<input type="radio" name="role" value="student" checked="" />
<span> Student</span>
</label>
<label className={"role-option"}>
<input type="radio" name="role" value="instructor" />
<span> Instructor</span>
</label>
</div>

<div className={"form-group"}>
<label htmlFor={"fullname"}>Full Name</label>
<input type="text" id="fullname" placeholder="Enter your full name" required="" />
</div>

<div className={"form-row"}>
<div className={"form-group"}>
<label htmlFor={"email"}>Email Address</label>
<input type="email" id="email" placeholder="example@gmail.com" required="" />
</div>
<div className={"form-group"}>
<label htmlFor={"phone"}>Phone Number</label>
<input type="tel" id="phone" placeholder="+91 9876543210" />
</div>
</div>

<div className={"form-row"}>
<div className={"form-group"}>
<label htmlFor={"password"}>Password</label>
<input type="password" id="password" placeholder="Enter password" required="" />
</div>
<div className={"form-group"}>
<label htmlFor={"confirm-password"}>
                            Confirm Password
                        </label>
<input type="password" id="confirm-password" placeholder="Re-enter password" required="" />
</div>
</div>

<button type="submit" className={"submit-btn"}>
                    Create Student Account →
                </button>
<div id="joinContextBanner" style={{ display: "none", marginTop: "12px", padding: "10px 14px", borderRadius: "10px", background: "rgba(51, 104, 160, 0.12)", color: "#1e3a5f", fontSize: "0.86rem", fontWeight: 600 }} />
<div id="googleJoinSection" style={{ display: "none", marginTop: "14px", textAlign: "center" }}>
  <div style={{ fontSize: "0.78rem", color: "#64748b", marginBottom: "8px" }}>or continue with Google</div>
  <div id="googleSignInContainerJoin" style={{ display: "flex", justifyContent: "center" }} />
</div>

<p className={"signin-text"}>
                    Already registered?

                    <Link to="/login">Sign In</Link>
</p>
<div className={"portal-signin-links"}>
<p className={"portal-signin-label"}>Direct Portal Sign In</p>
<div className={"portal-signin-pills"}>
<Link to="/login?role=student" className={"portal-pill"}>Student Sign In →</Link>
<Link to="/login?role=instructor" className={"portal-pill"}>Instructor Sign In →</Link>
<Link to="/login?role=admin" className={"portal-pill"}>Admin Sign In →</Link>
</div>
</div>
</form>
</div>
</main>


      <FormSubmit mode="join" />
    </>
  );
}
