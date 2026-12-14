import React from "react";
import { Link } from "react-router-dom";
import pageStyles from "../../styles/courses.css?url";
import PageStyles from "../../components/PageStyles.jsx";
import LegacyScript from "../../components/LegacyScript.jsx";

export default function Courses() {
  return (
    <>
      <PageStyles href={pageStyles} />


<header className={"navbar"}>
<a href="#" className={"logo"}>BridgeX</a>
<nav>
<Link to="/" > Home </Link>
<Link to="/program">Programs</Link>
<a href="#" style={{"textDecoration": "underline"}}>Courses</a>
<Link to="/about">About</Link>
</nav>
<div className={"nav-buttons"}>
<Link to="/login" className={"login"}>Login</Link>
<Link to="/join" className={"join"}>Join</Link>
</div>
</header>
<div id="bx-navbar"></div>
<main className={"bx-container"}>
<div className={"bx-hero-banner reveal"}>
<div>
<span className={"bx-tag-pill"}>BRIDGEX ACADEMIC CATALOG</span>
<h1>Explore Industry-Ready Courses</h1>
<p>Filter across 10 specialized technology domains, skill levels, and hands-on certified programs built by BridgeX instructors.</p>
</div>
<div style={{"zIndex": "2"}}>
<span className={"bx-badge bx-badge-mint"} id="courseCountBadge" style={{"fontSize": "13px", "padding": "8px 16px"}}>Loading courses...</span>
</div>
</div>

<section className={"bx-filter-bar reveal"}>
<div>
<input type="text" id="searchInput" className={"bx-input"} placeholder="Search courses by title, topic, or skill..." />
</div>
<div>
<select id="categoryFilter" className={"bx-select"}>
<option value="All">All Categories</option>
</select>
</div>
<div>
<select id="levelFilter" className={"bx-select"}>
<option value="All">All Levels</option>
<option value="Beginner">Beginner</option>
<option value="Intermediate">Intermediate</option>
<option value="Advanced">Advanced</option>
</select>
</div>
<div>
<select id="priceFilter" className={"bx-select"}>
<option value="all">All Prices</option>
<option value="free">Free Courses</option>
<option value="paid">Paid Courses</option>
</select>
</div>
</section>

<div className={"bx-tabs"} id="categoryPills"></div>

<div className={"bx-course-grid"} id="coursesGrid">
<div className={"bx-empty"} style={{"gridColumn": "1/-1"}}><p>Loading courses...</p></div>
</div>
</main>
<div id="bx-footer"></div>



      <LegacyScript src="/legacy/courses.js" />
    </>
  );
}
