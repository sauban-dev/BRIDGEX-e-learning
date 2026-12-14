import React from "react";
import { Link } from "react-router-dom";
import pageStyles from "../../styles/admin.css?url";
import PageStyles from "../../components/PageStyles.jsx";
import LegacyScript from "../../components/LegacyScript.jsx";

export default function Admin() {
  return (
    <>
      <PageStyles href={pageStyles} />

<svg width="0" height="0" style={{"position": "absolute"}} aria-hidden="true">
<defs>
<symbol id="grid" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect><rect x="14" y="14" width="7" height="7" rx="1.5"></rect></symbol>
<symbol id="book" viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"></path><path d="M4 21a2 2 0 0 1 2-2h13"></path></symbol>
<symbol id="compass" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"></circle><path d="m15.5 8.5-2 5-5 2 2-5z"></path></symbol>
<symbol id="quiz" viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"></rect><path d="M8 8h8M8 12h8M8 16h5"></path></symbol>
<symbol id="cert" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"></rect><circle cx="12" cy="10" r="2.5"></circle><path d="m9 16-1 5 4-2 4 2-1-5"></path></symbol>
<symbol id="trophy" viewBox="0 0 24 24"><path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 14v4M8 21h8"></path></symbol>
<symbol id="chart" viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"></path></symbol>
<symbol id="user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"></circle><path d="M4 21a8 8 0 0 1 16 0"></path></symbol>
<symbol id="gear" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"></path></symbol>
<symbol id="out" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"></path></symbol>
<symbol id="search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"></circle><path d="m21 21-4.3-4.3"></path></symbol>
<symbol id="bell" viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"></path></symbol>
<symbol id="menu" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"></path></symbol>
<symbol id="chev" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"></path></symbol>
<symbol id="play" viewBox="0 0 24 24"><path d="M7 4v16l13-8z"></path></symbol>
<symbol id="clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path></symbol>
<symbol id="flame" viewBox="0 0 24 24"><path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"></path></symbol>
<symbol id="code" viewBox="0 0 24 24"><path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"></path></symbol>
<symbol id="star" viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"></path></symbol>
<symbol id="bolt" viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7z"></path></symbol>
<symbol id="plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"></path></symbol>
<symbol id="layers" viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"></path></symbol>
<symbol id="users" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"></circle><path d="M2 21a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M22 21a7 7 0 0 0-4.5-6.5"></path></symbol>
<symbol id="edit" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"></path></symbol>
<symbol id="trash" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"></path></symbol>
<symbol id="eye" viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"></path><circle cx="12" cy="12" r="3"></circle></symbol>
<symbol id="upload" viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"></path></symbol>
<symbol id="x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"></path></symbol>
<symbol id="check" viewBox="0 0 24 24"><path d="m4 12 5 5L20 6"></path></symbol>
<symbol id="reply" viewBox="0 0 24 24"><path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 6 6v3"></path></symbol>
<symbol id="tag" viewBox="0 0 24 24"><path d="M3 12V4h8l10 10-8 8z"></path><circle cx="7.5" cy="8.5" r="1.2"></circle></symbol>
<symbol id="mail" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="m3 7 9 6 9-6"></path></symbol>
<symbol id="list" viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"></path></symbol>
<symbol id="cap" viewBox="0 0 24 24"><path d="m2 9 10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5"></path></symbol>
</defs>
</svg>
<aside className={"sidebar"} id="sidebar" aria-label="Admin navigation">
<Link to="/" className={"logo"}>
<span className={"logo-mark"}>B</span>BridgeX
</Link>
<nav className={"nav"}>
<a href="#overview"><svg className={"i"}><use href="#grid"></use></svg>Dashboard Overview</a>
<a href="#students"><svg className={"i"}><use href="#users"></use></svg>Student Management</a>
<a href="#instructors"><svg className={"i"}><use href="#cap"></use></svg>Instructor Management</a>
<a href="#courses"><svg className={"i"}><use href="#layers"></use></svg>Course Management</a>
<a href="#approvals"><svg className={"i"}><use href="#check"></use></svg>Course Approvals</a>
<a href="#categories"><svg className={"i"}><use href="#tag"></use></svg>Categories Management</a>
<a href="#enrollments"><svg className={"i"}><use href="#book"></use></svg>Enrollment Management</a>
<a href="#quizzes"><svg className={"i"}><use href="#quiz"></use></svg>Quiz Management</a>
<a href="#certificates"><svg className={"i"}><use href="#cert"></use></svg>Certificate Management</a>
<a href="#reviews"><svg className={"i"}><use href="#star"></use></svg>Reviews &amp; Feedback</a>
<a href="#inquiries"><svg className={"i"}><use href="#mail"></use></svg>Contact Inquiries</a>
<a href="#logs"><svg className={"i"}><use href="#list"></use></svg>Activity Logs</a>
<a href="#reports"><svg className={"i"}><use href="#chart"></use></svg>Reports &amp; Analytics</a>
<a href="#profile"><svg className={"i"}><use href="#user"></use></svg>Admin Profile</a>
<a href="#settings"><svg className={"i"}><use href="#gear"></use></svg>Settings</a>
<a href="#" className={"logout"} data-act="logout"><svg className={"i"}><use href="#out"></use></svg>Logout</a>
</nav>
</aside>
<div className={"scrim"} id="scrim"></div>
<div className={"main"}>
<header className={"topbar"}>
<button className={"menu-btn"} id="menuBtn" aria-label="Open navigation">
<svg className={"i"}><use href="#menu"></use></svg>
</button>
<div className={"top-title"}>
<span id="pageTitle">Dashboard Overview</span>
<small id="today"></small>
</div>
<label className={"search"}>
<svg className={"i"}><use href="#search"></use></svg>
<input type="search" data-q="" placeholder="Search this page" aria-label="Search this page" />
</label>
<div className={"menu-wrap"}>
<button className={"icon-btn"} id="bellBtn" aria-label="Notifications" aria-expanded="false">
<svg className={"i"}><use href="#bell"></use></svg>
<span className={"dot"} id="bellDot" hidden=""></span>
</button>
<div className={"panel"} id="bellPanel"><p>Loading...</p></div>
</div>
<div className={"menu-wrap"}>
<button className={"profile-btn"} id="profBtn" aria-expanded="false" aria-haspopup="true">
<span className={"avatar"} id="uAv"></span>
<span id="uName"></span>
<svg className={"i"}><use href="#chev"></use></svg>
</button>
<div className={"dropdown"} id="profMenu">
<div className={"head"}>
<b id="uName2"></b>
<small>Administrator</small>
</div>
<a href="#profile"><svg className={"i"}><use href="#user"></use></svg>Admin Profile</a>
<a href="#settings"><svg className={"i"}><use href="#gear"></use></svg>Settings</a>
<a href="#" data-act="logout"><svg className={"i"}><use href="#out"></use></svg>Logout</a>
</div>
</div>
</header>
<main className={"content"} id="app" tabIndex={"-1"}></main>
</div>
<div className={"toast"} id="toast" role="status"></div>



      <LegacyScript src="/legacy/admin.js" />
    </>
  );
}
