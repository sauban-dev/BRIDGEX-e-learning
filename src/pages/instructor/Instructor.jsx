import React from "react";
import { Link } from "react-router-dom";
import pageStyles from "../../styles/instructor.css?url";
import PageStyles from "../../components/PageStyles.jsx";
import LegacyScript from "../../components/LegacyScript.jsx";

export default function Instructor() {
  return (
    <>
      <PageStyles href={pageStyles} />

<svg width="0" height="0" style={{"position": "absolute"}} aria-hidden="true">
<defs>
<symbol id="grid" viewBox="0 0 24 24">
<rect x="3" y="3" width="7" height="7" rx="1.5"></rect>
<rect x="14" y="3" width="7" height="7" rx="1.5"></rect>
<rect x="3" y="14" width="7" height="7" rx="1.5"></rect>
<rect x="14" y="14" width="7" height="7" rx="1.5"></rect>
</symbol>
<symbol id="book" viewBox="0 0 24 24">
<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"></path>
<path d="M4 21a2 2 0 0 1 2-2h13"></path>
</symbol>
<symbol id="quiz" viewBox="0 0 24 24">
<rect x="4" y="3" width="16" height="18" rx="2"></rect>
<path d="M8 8h8M8 12h8M8 16h5"></path>
</symbol>
<symbol id="cert" viewBox="0 0 24 24">
<rect x="3" y="4" width="18" height="12" rx="2"></rect>
<circle cx="12" cy="10" r="2.5"></circle>
<path d="m9 16-1 5 4-2 4 2-1-5"></path>
</symbol>
<symbol id="chart" viewBox="0 0 24 24">
<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"></path>
</symbol>
<symbol id="user" viewBox="0 0 24 24">
<circle cx="12" cy="8" r="4"></circle>
<path d="M4 21a8 8 0 0 1 16 0"></path>
</symbol>
<symbol id="gear" viewBox="0 0 24 24">
<circle cx="12" cy="12" r="3"></circle>
<path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"></path>
</symbol>
<symbol id="out" viewBox="0 0 24 24">
<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"></path>
</symbol>
<symbol id="search" viewBox="0 0 24 24">
<circle cx="11" cy="11" r="7"></circle>
<path d="m21 21-4.3-4.3"></path>
</symbol>
<symbol id="bell" viewBox="0 0 24 24">
<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"></path>
</symbol>
<symbol id="menu" viewBox="0 0 24 24">
<path d="M4 6h16M4 12h16M4 18h16"></path>
</symbol>
<symbol id="chev" viewBox="0 0 24 24">
<path d="m6 9 6 6 6-6"></path>
</symbol>
<symbol id="plus" viewBox="0 0 24 24">
<path d="M12 5v14M5 12h14"></path>
</symbol>
<symbol id="layers" viewBox="0 0 24 24">
<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"></path>
</symbol>
<symbol id="users" viewBox="0 0 24 24">
<circle cx="9" cy="8" r="3.5"></circle>
<path d="M2 21a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M22 21a7 7 0 0 0-4.5-6.5"></path>
</symbol>
<symbol id="star" viewBox="0 0 24 24">
<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"></path>
</symbol>
</defs>
</svg>
<aside className={"sidebar"} id="sidebar" aria-label="Instructor navigation">
<Link to="/" className={"logo"}>
<span className={"logo-mark"}>B</span>
        BridgeX
    </Link>
<nav className={"nav"}>
<a href="#dashboard" className={"on"}>
<svg className={"i"}><use href="#grid"></use></svg>
            Dashboard
        </a>
<a href="#courses">
<svg className={"i"}><use href="#book"></use></svg>
            My Courses
        </a>
<a href="#create">
<svg className={"i"}><use href="#plus"></use></svg>
            Create Course
        </a>
<a href="#manage">
<svg className={"i"}><use href="#layers"></use></svg>
            Course Management
        </a>
<a href="#students">
<svg className={"i"}><use href="#users"></use></svg>
            Student Management
        </a>
<a href="#quizzes">
<svg className={"i"}><use href="#quiz"></use></svg>
            Quizzes &amp; Assessments
        </a>
<a href="#performance">
<svg className={"i"}><use href="#chart"></use></svg>
            Student Performance
        </a>
<a href="#reviews">
<svg className={"i"}><use href="#star"></use></svg>
            Reviews &amp; Feedback
        </a>
<a href="#certificates">
<svg className={"i"}><use href="#cert"></use></svg>
            Certificates
        </a>
<a href="#notifications">
<svg className={"i"}><use href="#bell"></use></svg>
            Notifications
        </a>
<div className={"sep"}></div>
<a href="#profile">
<svg className={"i"}><use href="#user"></use></svg>
            My Profile
        </a>
<a href="#settings">
<svg className={"i"}><use href="#gear"></use></svg>
            Settings
        </a>
<a href="#logout" className={"logout"}>
<svg className={"i"}><use href="#out"></use></svg>
            Logout
        </a>
</nav>
</aside>
<div className={"scrim"} id="scrim"></div>
<div className={"main"}>
<header className={"topbar"}>
<button className={"menu-btn"} id="menuBtn" aria-label="Open navigation">
<svg className={"i"}><use href="#menu"></use></svg>
</button>
<div className={"top-title"}>
<span id="pageTitle">Dashboard</span>
<small id="today"></small>
</div>
<label className={"search"}>
<svg className={"i"}><use href="#search"></use></svg>
<input type="search" id="globalSearch" placeholder="Search this page" aria-label="Search this page" />
</label>
<a className={"icon-btn"} href="#notifications" aria-label="Notifications">
<svg className={"i"}><use href="#bell"></use></svg>
<span className={"dot"} id="bellDot" hidden=""></span>
</a>
<div className={"menu-wrap"}>
<button className={"profile-btn"} id="profBtn" aria-expanded="false" aria-haspopup="true">
<span className={"avatar"} id="uAv"></span>
<span id="uName"></span>
<svg className={"i"}><use href="#chev"></use></svg>
</button>
<div className={"dropdown"} id="profMenu">
<a href="#profile">My Profile</a>
<a href="#settings">Settings</a>
<a href="#logout">Logout</a>
</div>
</div>
</header>
<main className={"content"} id="app"></main>
</div>
<div className={"toast"} id="toast" role="status" aria-live="polite"></div>



      <LegacyScript src="/legacy/instructor.js" />
    </>
  );
}
