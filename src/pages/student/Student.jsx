import React from "react";
import { Link } from "react-router-dom";
import pageStyles from "../../styles/student.css?url";
import PageStyles from "../../components/PageStyles.jsx";
import LegacyScript from "../../components/LegacyScript.jsx";

export default function Student() {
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
<symbol id="compass" viewBox="0 0 24 24">
<circle cx="12" cy="12" r="9"></circle>
<path d="m15.5 8.5-2 5-5 2 2-5z"></path>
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
<symbol id="trophy" viewBox="0 0 24 24">
<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 14v4M8 21h8"></path>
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
<symbol id="play" viewBox="0 0 24 24">
<path d="M7 4v16l13-8z"></path>
</symbol>
<symbol id="clock" viewBox="0 0 24 24">
<circle cx="12" cy="12" r="9"></circle>
<path d="M12 7v5l3 2"></path>
</symbol>
<symbol id="flame" viewBox="0 0 24 24">
<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"></path>
</symbol>
<symbol id="code" viewBox="0 0 24 24">
<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"></path>
</symbol>
<symbol id="star" viewBox="0 0 24 24">
<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"></path>
</symbol>
<symbol id="bolt" viewBox="0 0 24 24">
<path d="M13 2 4 14h7l-1 8 9-12h-7z"></path>
</symbol>
</defs>
</svg>
<aside className={"sidebar"} id="sidebar" aria-label="Main navigation">
<Link to="/" className={"logo"}>
<span className={"logo-mark"}>B</span>BridgeX
    </Link>
<nav className={"nav"}>
<a href="#dashboard"><svg className={"i"}><use href="#grid"></use></svg>Dashboard</a>
<a href="#learning"><svg className={"i"}><use href="#book"></use></svg>My Learning</a>
<a href="#explore"><svg className={"i"}><use href="#compass"></use></svg>Explore Courses</a>
<a href="#quizzes"><svg className={"i"}><use href="#quiz"></use></svg>My Quizzes</a>
<a href="#certificates"><svg className={"i"}><use href="#cert"></use></svg>Certificates</a>
<a href="#achievements"><svg className={"i"}><use href="#trophy"></use></svg>Achievements</a>
<a href="#progress"><svg className={"i"}><use href="#chart"></use></svg>My Progress</a>
<div className={"sep"}></div>
<a href="#profile"><svg className={"i"}><use href="#user"></use></svg>My Profile</a>
<a href="#settings"><svg className={"i"}><use href="#gear"></use></svg>Settings</a>
<Link to="/login" className={"logout"}><svg className={"i"}><use href="#out"></use></svg>Logout</Link>
</nav>
</aside>
<div className={"scrim"} id="scrim"></div>
<div className={"main"}>
<header className={"topbar"}>
<button className={"menu-btn"} id="menuBtn" aria-label="Open navigation">
<svg className={"i"}><use href="#menu"></use></svg>
</button>
<div className={"top-title"}>
<span id="pageTitle">Student Dashboard</span>
<small id="today"></small>
</div>
<label className={"search"}>
<svg className={"i"}><use href="#search"></use></svg>
<input type="search" placeholder="Search courses" aria-label="Search courses" />
</label>
<div className={"menu-wrap"}>
<button className={"icon-btn"} id="bellBtn" aria-label="Notifications, 3 unread" aria-expanded="false">
<svg className={"i"}><use href="#bell"></use></svg>
<span className={"dot"}></span>
</button>
<div className={"panel"} id="bellPanel">
<p><b>New lesson unlocked</b><small>Python Foundations: Functions</small></p>
<p><b>Quiz due Friday</b><small>Web Development Basics</small></p>
<p><b>Certificate ready</b><small>Intro to Data Analysis</small></p>
</div>
</div>
<div className={"menu-wrap"}>
<button className={"profile-btn"} id="profBtn" aria-expanded="false" aria-haspopup="true">
<span className={"avatar"} data-initials=""></span>
<span data-name=""></span>
<svg className={"i"}><use href="#chev"></use></svg>
</button>
<div className={"dropdown"} id="profMenu">
<div className={"head"}>
<b data-name=""></b>
<small>Student</small>
</div>
<a href="#profile"><svg className={"i"}><use href="#user"></use></svg>My Profile</a>
<a href="#settings"><svg className={"i"}><use href="#gear"></use></svg>Settings</a>
<Link to="/login"><svg className={"i"}><use href="#out"></use></svg>Logout</Link>
</div>
</div>
</header>
<main className={"content"}>

<section className={"view"} id="view-dashboard">
<section className={"hero"}>
<div className={"card welcome"}>
<h1>Welcome Back, <span data-first=""></span>!</h1>
<p>Continue your learning journey and achieve your goals. You are 2 lessons away from finishing this week's target.</p>
<button className={"btn btn-light"}>
<svg className={"i"}><use href="#play"></use></svg>
                        Resume learning
                    </button>
</div>
<div className={"card resume"}>
<div className={"card-head"}>
<h2>Continue where you left off</h2>
</div>
<h3>Python Foundations</h3>
<span className={"tag"}>Lesson 8: Functions and scope</span>
<div className={"meta"}>
<span>Progress</span>
<b>64%</b>
</div>
<div className={"bar"}><i data-w="64"></i></div>
<div className={"meta"}>
<span>
<svg className={"i"} style={{"width": "15px", "height": "15px", "verticalAlign": "-2px"}}>
<use href="#clock"></use>
</svg>
                            18 min left
                        </span>
<a className={"link"} href="#learning">Open lesson</a>
</div>
</div>
</section>
<section className={"stats"} aria-label="Learning summary">
<div className={"card stat"}>
<span className={"ic"}><svg className={"i"}><use href="#book"></use></svg></span>
<div><b data-count="5">0</b><span>Courses enrolled</span></div>
</div>
<div className={"card stat"}>
<span className={"ic"}><svg className={"i"}><use href="#quiz"></use></svg></span>
<div><b data-count="12">0</b><span>Quizzes completed</span></div>
</div>
<div className={"card stat"}>
<span className={"ic"}><svg className={"i"}><use href="#cert"></use></svg></span>
<div><b data-count="2">0</b><span>Certificates earned</span></div>
</div>
<div className={"card stat"}>
<span className={"ic"}><svg className={"i"}><use href="#flame"></use></svg></span>
<div><b data-count="9">0</b><span>Day learning streak</span></div>
</div>
</section>
<section className={"grid2"}>
<div className={"card"}>
<div className={"card-head"}>
<h2>My courses</h2>
<a className={"link"} href="#learning">View all</a>
</div>
<p className={"sub"}>Pick up any course you have started.</p>
<div className={"courses"}>
<article className={"course"}>
<div className={"thumb"} style={{"background": "linear-gradient(135deg,#3368A0,#66A3BF)"}}>&lt;/&gt;</div>
<h4>Python Foundations</h4>
<small>12 modules</small>
<div className={"bar"}><i data-w="64"></i></div>
<span className={"pct"}>64% complete</span>
</article>
<article className={"course"}>
<div className={"thumb"} style={{"background": "linear-gradient(135deg,#66A3BF,#4f9a93)"}}>WEB</div>
<h4>Web Development Basics</h4>
<small>10 modules</small>
<div className={"bar"}><i data-w="38"></i></div>
<span className={"pct"}>38% complete</span>
</article>
<article className={"course"}>
<div className={"thumb"} style={{"background": "linear-gradient(135deg,#2a5686,#3368A0)"}}>DATA</div>
<h4>Intro to Data Analysis</h4>
<small>8 modules</small>
<div className={"bar"}><i data-w="100"></i></div>
<span className={"pct"}>Completed</span>
</article>
<article className={"course"}>
<div className={"thumb"} style={{"background": "linear-gradient(135deg,#4f9a93,#C8DFDB)", "color": "#1d4a54"}}>AI</div>
<h4>Machine Learning Essentials</h4>
<small>14 modules</small>
<div className={"bar"}><i data-w="12"></i></div>
<span className={"pct"}>12% complete</span>
</article>
</div>
</div>
<div className={"card"}>
<h2>Weekly activity</h2>
<p className={"sub"}>Hours spent learning this week</p>
<div className={"chart"} id="chart"></div>
<p className={"empty-note"}><b style={{"color": "var(--primary)"}}>9.5 hours</b> this week, 1.5 more than last week.</p>
</div>
</section>
<section className={"grid2"}>
<div className={"card"}>
<div className={"card-head"}>
<h2>Upcoming quizzes</h2>
<a className={"link"} href="#quizzes">All quizzes</a>
</div>
<p className={"sub"}>Finish these before the due date.</p>
<div className={"list"}>
<div className={"row"}>
<span className={"ic"}><svg className={"i"}><use href="#quiz"></use></svg></span>
<div><b>HTML and CSS Checkpoint</b><small>Web Development Basics, 15 questions</small></div>
<span className={"end"}>Due Fri</span>
</div>
<div className={"row"}>
<span className={"ic"}><svg className={"i"}><use href="#code"></use></svg></span>
<div><b>Functions Practice Quiz</b><small>Python Foundations, 10 questions</small></div>
<span className={"end"}>Due Mon</span>
</div>
<div className={"row"}>
<span className={"ic"}><svg className={"i"}><use href="#bolt"></use></svg></span>
<div><b>Model Basics</b><small>Machine Learning Essentials, 12 questions</small></div>
<span className={"end"}>Due Wed</span>
</div>
</div>
</div>
<div className={"card"}>
<div className={"card-head"}>
<h2>Achievements</h2>
<a className={"link"} href="#achievements">See all</a>
</div>
<p className={"sub"}>4 of 8 badges unlocked.</p>
<div className={"badges"}>
<div className={"badge"}><span className={"ic"}><svg className={"i"}><use href="#flame"></use></svg></span>7-day streak</div>
<div className={"badge"}><span className={"ic"}><svg className={"i"}><use href="#star"></use></svg></span>Top scorer</div>
<div className={"badge"}><span className={"ic"}><svg className={"i"}><use href="#cert"></use></svg></span>First certificate</div>
<div className={"badge"}><span className={"ic"}><svg className={"i"}><use href="#code"></use></svg></span>Code starter</div>
<div className={"badge locked"}><span className={"ic"}><svg className={"i"}><use href="#bolt"></use></svg></span>30-day streak</div>
<div className={"badge locked"}><span className={"ic"}><svg className={"i"}><use href="#trophy"></use></svg></span>Course master</div>
</div>
</div>
</section>
<section className={"card"}>
<div className={"card-head"}>
<h2>Certificates</h2>
<a className={"link"} href="#certificates">View all</a>
</div>
<p className={"sub"}>Download and share what you have earned.</p>
<div className={"list"}>
<div className={"row"}>
<span className={"ic"}><svg className={"i"}><use href="#cert"></use></svg></span>
<div><b>Intro to Data Analysis</b><small>Issued 4 Nov 2026</small></div>
<a className={"btn btn-primary end"} style={{"padding": "8px 18px", "color": "#fff"}} href="#">Download</a>
</div>
<div className={"row"}>
<span className={"ic"}><svg className={"i"}><use href="#cert"></use></svg></span>
<div><b>Digital Literacy Basics</b><small>Issued 18 Sep 2026</small></div>
<a className={"btn btn-primary end"} style={{"padding": "8px 18px", "color": "#fff"}} href="#">Download</a>
</div>
</div>
</section>
</section>

<section className={"view"} id="view-learning">
<div className={"page-head"}>
<h1>My Learning</h1>
<p>Courses you are enrolled in, with your next lesson ready.</p>
</div>
<div className={"chips"} id="learnTabs">
<button className={"chip on"} data-f="progress">In progress</button>
<button className={"chip"} data-f="done">Completed</button>
</div>
<div className={"list"} id="learnList"></div>
</section>

<section className={"view"} id="view-explore">
<div className={"page-head"}>
<h1>Explore Courses</h1>
<p>Find your next skill. Use the search bar above or pick a category.</p>
</div>
<div className={"chips"} id="catChips"></div>
<div className={"courses"} id="catalog"></div>
</section>

<section className={"view"} id="view-quizzes">
<div className={"page-head"}>
<h1>My Quizzes</h1>
<p>Stay on top of due dates and review your past scores.</p>
</div>
<div className={"grid2"}>
<div className={"card"}>
<h2>Upcoming</h2>
<p className={"sub"}>3 quizzes waiting for you.</p>
<div className={"list"}>
<div className={"row"}>
<span className={"ic"}><svg className={"i"}><use href="#quiz"></use></svg></span>
<div><b>HTML and CSS Checkpoint</b><small>Web Development Basics, 15 questions, 20 min</small></div>
<button className={"btn btn-primary btn-sm end"}>Start quiz</button>
</div>
<div className={"row"}>
<span className={"ic"}><svg className={"i"}><use href="#code"></use></svg></span>
<div><b>Functions Practice Quiz</b><small>Python Foundations, 10 questions, 12 min</small></div>
<button className={"btn btn-primary btn-sm end"}>Start quiz</button>
</div>
<div className={"row"}>
<span className={"ic"}><svg className={"i"}><use href="#bolt"></use></svg></span>
<div><b>Model Basics</b><small>Machine Learning Essentials, 12 questions, 15 min</small></div>
<button className={"btn btn-primary btn-sm end"}>Start quiz</button>
</div>
</div>
</div>
<div className={"card"}>
<h2>Quiz summary</h2>
<p className={"sub"}>Across 12 completed quizzes.</p>
<div className={"list"}>
<div className={"row"}><div><b>Average score</b><small>All time</small></div><span className={"end"}>86%</span></div>
<div className={"row"}><div><b>Best score</b><small>Data Cleaning Basics</small></div><span className={"end"}>98%</span></div>
<div className={"row"}><div><b>Pass rate</b><small>Pass mark is 60%</small></div><span className={"end"}>100%</span></div>
</div>
</div>
</div>
<div className={"card"}>
<h2>Completed</h2>
<p className={"sub"}>Your most recent results.</p>
<div className={"list"}>
<div className={"row"}>
<span className={"score"} style={{"--p": "92"}}><span>92</span></span>
<div><b>Variables and Data Types</b><small>Python Foundations, 2 Dec</small></div>
<button className={"btn btn-line btn-sm end"}>Review</button>
</div>
<div className={"row"}>
<span className={"score"} style={{"--p": "84"}}><span>84</span></span>
<div><b>Spreadsheet Formulas</b><small>Intro to Data Analysis, 26 Nov</small></div>
<button className={"btn btn-line btn-sm end"}>Review</button>
</div>
<div className={"row"}>
<span className={"score"} style={{"--p": "98"}}><span>98</span></span>
<div><b>Data Cleaning Basics</b><small>Intro to Data Analysis, 19 Nov</small></div>
<button className={"btn btn-line btn-sm end"}>Review</button>
</div>
</div>
</div>
</section>

<section className={"view"} id="view-certificates">
<div className={"page-head"}>
<h1>Certificates</h1>
<p>Download and share the certificates you have earned.</p>
</div>
<div className={"certs"}>
<article className={"cert"}>
<span className={"seal"}><svg className={"i"}><use href="#cert"></use></svg></span>
<h3>Intro to Data Analysis</h3>
<small>Issued 4 Nov 2026</small>
<small className={"id"}>Credential ID BX-DA-20418</small>
<button className={"btn btn-primary btn-sm"}>Download PDF</button>
</article>
<article className={"cert"}>
<span className={"seal"}><svg className={"i"}><use href="#cert"></use></svg></span>
<h3>Digital Literacy Basics</h3>
<small>Issued 18 Sep 2026</small>
<small className={"id"}>Credential ID BX-DL-10977</small>
<button className={"btn btn-primary btn-sm"}>Download PDF</button>
</article>
<article className={"cert pending"}>
<span className={"seal"}><svg className={"i"}><use href="#clock"></use></svg></span>
<h3>Python Foundations</h3>
<small>64% complete. Finish the course to earn this certificate.</small>
<small className={"id"}> </small>
<button className={"btn btn-line btn-sm"}>Continue course</button>
</article>
</div>
</section>

<section className={"view"} id="view-achievements">
<div className={"page-head"}>
<h1>Achievements</h1>
<p>4 of 8 badges unlocked. Keep learning to earn the rest.</p>
</div>
<div className={"agrid"}>
<div className={"card ach"}><span className={"ic"}><svg className={"i"}><use href="#flame"></use></svg></span><h4>7-day streak</h4><p>Learn 7 days in a row.</p><span className={"tag"}>Unlocked</span></div>
<div className={"card ach"}><span className={"ic"}><svg className={"i"}><use href="#star"></use></svg></span><h4>Top scorer</h4><p>Score 95% or more on a quiz.</p><span className={"tag"}>Unlocked</span></div>
<div className={"card ach"}><span className={"ic"}><svg className={"i"}><use href="#cert"></use></svg></span><h4>First certificate</h4><p>Complete your first course.</p><span className={"tag"}>Unlocked</span></div>
<div className={"card ach"}><span className={"ic"}><svg className={"i"}><use href="#code"></use></svg></span><h4>Code starter</h4><p>Finish your first coding lesson.</p><span className={"tag"}>Unlocked</span></div>
<div className={"card ach locked"}><span className={"ic"}><svg className={"i"}><use href="#bolt"></use></svg></span><h4>30-day streak</h4><p>9 of 30 days done.</p><div className={"bar"}><i data-w="30"></i></div></div>
<div className={"card ach locked"}><span className={"ic"}><svg className={"i"}><use href="#trophy"></use></svg></span><h4>Course master</h4><p>Complete 5 courses. 1 of 5 done.</p><div className={"bar"}><i data-w="20"></i></div></div>
<div className={"card ach locked"}><span className={"ic"}><svg className={"i"}><use href="#quiz"></use></svg></span><h4>Quiz champion</h4><p>Pass 25 quizzes. 12 of 25 done.</p><div className={"bar"}><i data-w="48"></i></div></div>
<div className={"card ach locked"}><span className={"ic"}><svg className={"i"}><use href="#clock"></use></svg></span><h4>50 hours</h4><p>Study for 50 hours. 31 of 50 done.</p><div className={"bar"}><i data-w="62"></i></div></div>
</div>
</section>

<section className={"view"} id="view-progress">
<div className={"page-head"}>
<h1>My Progress</h1>
<p>See how your learning is going across courses and skills.</p>
</div>
<div className={"stats"}>
<div className={"card stat"}><span className={"ic"}><svg className={"i"}><use href="#clock"></use></svg></span><div><b>31h</b><span>Total study time</span></div></div>
<div className={"card stat"}><span className={"ic"}><svg className={"i"}><use href="#book"></use></svg></span><div><b>46</b><span>Lessons completed</span></div></div>
<div className={"card stat"}><span className={"ic"}><svg className={"i"}><use href="#quiz"></use></svg></span><div><b>86%</b><span>Average quiz score</span></div></div>
<div className={"card stat"}><span className={"ic"}><svg className={"i"}><use href="#flame"></use></svg></span><div><b>9</b><span>Day streak</span></div></div>
</div>
<div className={"grid2"}>
<div className={"card"}>
<h2>Weekly activity</h2>
<p className={"sub"}>Hours spent learning this week</p>
<div className={"chart"}></div>
</div>
<div className={"card"}>
<h2>Course completion</h2>
<p className={"sub"}>How far along each course is.</p>
<div className={"skill"}><span>Python</span><div className={"bar"}><i data-w="64"></i></div><b>64%</b></div>
<div className={"skill"}><span>Web Dev</span><div className={"bar"}><i data-w="38"></i></div><b>38%</b></div>
<div className={"skill"}><span>Data Analysis</span><div className={"bar"}><i data-w="100"></i></div><b>100%</b></div>
<div className={"skill"}><span>Machine Learning</span><div className={"bar"}><i data-w="12"></i></div><b>12%</b></div>
</div>
</div>
</section>

<section className={"view"} id="view-profile">
<div className={"page-head"}>
<h1>My Profile</h1>
<p>Your details as they appear on BridgeX and on your certificates.</p>
</div>
<div className={"card"}>
<div className={"profile-top"}>
<span className={"avatar"} data-initials=""></span>
<div>
<h2 data-name="" style={{"fontSize": "1.4rem"}}></h2>
<span className={"tag"}>Student</span>
</div>
<button className={"btn btn-line btn-sm"} style={{"marginLeft": "auto"}}>Edit profile</button>
</div>
<div className={"info"}>
<div><small>Full name</small><span data-name=""></span></div>
<div><small>Email</small>student@example.com</div>
<div><small>Learning track</small>Software Development</div>
<div><small>Member since</small>September 2026</div>
</div>
</div>
</section>

<section className={"view"} id="view-settings">
<div className={"page-head"}>
<h1>Settings</h1>
<p>Choose how BridgeX keeps you updated.</p>
</div>
<div className={"card"} style={{"maxWidth": "720px"}}>
<div className={"setrow"}>
<div><b>Lesson reminders</b><small>Get a reminder on days you have not studied.</small></div>
<label className={"switch"}><input type="checkbox" checked="" aria-label="Lesson reminders" /><i></i></label>
</div>
<div className={"setrow"}>
<div><b>Quiz due dates</b><small>Email me 24 hours before a quiz is due.</small></div>
<label className={"switch"}><input type="checkbox" checked="" aria-label="Quiz due dates" /><i></i></label>
</div>
<div className={"setrow"}>
<div><b>New course announcements</b><small>Tell me when new courses are added.</small></div>
<label className={"switch"}><input type="checkbox" aria-label="New course announcements" /><i></i></label>
</div>
<div className={"setrow"}>
<div><b>Show my achievements</b><small>Let other students see your badges.</small></div>
<label className={"switch"}><input type="checkbox" aria-label="Show my achievements" /><i></i></label>
</div>
<button className={"btn btn-primary"} style={{"marginTop": "12px"}}>Save changes</button>
</div>
</section>
</main>
</div>

<div className={"toast"} id="toast" role="status"></div>


      <LegacyScript src="/legacy/student.js" />
    </>
  );
}
