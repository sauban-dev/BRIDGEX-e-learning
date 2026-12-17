import React from "react";
import { Link } from "react-router-dom";
import pageStyles from "../../styles/login.css?url";
import PageStyles from "../../components/PageStyles.jsx";
import LoginInteractions from "../../components/LoginInteractions.jsx";

export default function Login() {
  return (
    <>
      <PageStyles href={pageStyles} />

<main className={"page"}>

<section className={"login-side"}>
<Link to="/"  className={"brand"} style={{"textDecoration": "none"}}>BridgeX</Link>
<div className={"login-content"}>
<div className={"eyebrow"} id="loginEyebrow">// STUDENT PORTAL</div>
<h1 id="loginHeading">Welcome Back.</h1>
<p className={"intro"} id="loginIntro">
                    Sign in as a Student to continue your learning journey.
                </p>
<div className={"role-tabs"} id="loginRoleTabs" role="tablist" aria-label="Sign in role">
<button type="button" className={"role-tab active"} data-role="student">Student</button>
<button type="button" className={"role-tab"} data-role="instructor">Instructor</button>
<button type="button" className={"role-tab"} data-role="admin">Admin</button>
</div>
<div
  id="authContextBanner"
  style={{
    display: "none",
    padding: "10px 14px",
    marginBottom: "14px",
    borderRadius: "10px",
    background: "rgba(51, 104, 160, 0.12)",
    border: "1px solid rgba(51, 104, 160, 0.28)",
    color: "#1e3a5f",
    fontSize: "0.86rem",
    fontWeight: 600
  }}
/>
<form id="loginForm">
<label htmlFor={"phone"}>Email or Phone number</label>
<div className={"phone-row"}>
<div className={"country"}>
                            🇮🇳 +91 <span>⌄</span>
</div>
<input type="text" id="phone" placeholder="you@example.com or 98xxxxxxxx" required="" />
</div>
<label htmlFor={"password"}>Password</label>
<div className={"password-wrap"}>
<input type="password" id="password" placeholder="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" required="" />
<button className={"eye"} type="button" id="togglePassword">
                            ◎
                        </button>
</div>
<div className={"help-links"}>
<a href="#">Forgot password?</a>
<a href="#">Login with OTP instead</a>
</div>
<button className={"login-button"} type="submit" id="loginSubmitBtn">
                        Login as Student <span>→</span>
</button>
<div id="googleAuthSection" style={{ display: "none", marginTop: "14px", textAlign: "center" }}>
  <div style={{ fontSize: "0.78rem", color: "#64748b", marginBottom: "8px" }}>or continue with Google</div>
  <div id="googleSignInContainer" style={{ display: "flex", justifyContent: "center" }} />
</div>
</form>
<p className={"signup"} id="loginSignupText">
                    New to BridgeX?
                    <Link to="/join?role=student" id="loginCreateLink">Create a Student account →</Link>
</p>
</div>
<footer className={"footer"}>
<span>© 2026 BridgeX</span>
<Link to="/about">Privacy</Link>
</footer>
</section>

<section className={"visual-side"}>
<div className={"right-label"}></div>

<svg className={"network"} viewBox="0 0 800 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<g fill="none" strokeWidth="1.2">
<path d="\n                        M235 300 L375 460 L295 590 L235 300\n                        M235 300 L310 390 L375 460\n                        L295 590 L310 390 L235 300\n                        M310 390 L435 500 L375 460\n                        M295 590 L435 500 L310 390\n                        M375 460 L520 450 L435 500\n                        M520 450 L510 270 L650 180 L665 55\n                        M510 270 L520 450 L530 590\n                        L650 700 L665 900\n                        M530 590 L435 500 L390 730\n                        M650 700 L800 610\n                        M650 700 L660 900\n                    "></path>
<path d="\n                        M40 450 L150 465 L235 300\n                        M150 465 L310 390\n                        M150 465 L295 590\n                        M650 180 L780 40\n                        M650 180 L665 55\n                        M510 270 L620 155\n                    "></path>
<path d="\n                        M420 10 L545 40 L600 15\n                        M545 40 L575 75 L600 15\n                        M420 10 L575 75\n                    "></path>
</g>
<g>
<circle cx="235" cy="300" r="3"></circle>
<circle cx="375" cy="460" r="3"></circle>
<circle cx="295" cy="590" r="3"></circle>
<circle cx="310" cy="390" r="3"></circle>
<circle cx="435" cy="500" r="3"></circle>
<circle cx="520" cy="450" r="3"></circle>
<circle cx="510" cy="270" r="3"></circle>
<circle cx="650" cy="180" r="3"></circle>
<circle cx="665" cy="55" r="3"></circle>
<circle cx="530" cy="590" r="3"></circle>
<circle cx="650" cy="700" r="3"></circle>
<circle cx="150" cy="465" r="3"></circle>
<circle cx="545" cy="40" r="3"></circle>
<circle cx="575" cy="75" r="2"></circle>
</g>
</svg>

<div className={"visual-copy"}>
<h2>Welcome To BrigeX.</h2>
<p>
                    Pick up your program where you left off.
                    We've kept your place.
                </p>
</div>

<button className={"chat"} type="button">
                ▤
            </button>
</section>
</main>




      <LoginInteractions />
    </>
  );
}
