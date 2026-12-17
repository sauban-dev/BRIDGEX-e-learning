import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import pageStyles from "../../styles/courses.css?url";
import PageStyles from "../../components/PageStyles.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

function StarRow({ rating = 0 }) {
  const rounded = Math.round(rating);
  return (
    <span style={{ color: "#f59e0b", fontSize: "0.95rem", letterSpacing: "1px" }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <i key={n} className={n <= rounded ? "fa-solid fa-star" : "fa-regular fa-star"} />
      ))}
    </span>
  );
}

export default function CourseDetails() {
  const { courseId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [enrolled, setEnrolled] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/courses/${encodeURIComponent(courseId)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Unable to load course details.");
      }
      setCourse(data);
    } catch (err) {
      setError(err.message || "Course not found.");
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  useEffect(() => {
    if (!token || user?.role !== "student") {
      setEnrolled(false);
      return;
    }
    let cancelled = false;
    fetch("/api/student/courses/mine", {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => {
        if (!cancelled && Array.isArray(list)) {
          setEnrolled(list.some((item) => item.id === courseId));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token, user, courseId]);

  const handleEnroll = useCallback(async () => {
    if (!user || !token) {
      navigate(
        `/login?role=student&redirect=${encodeURIComponent(`/courses/${courseId}`)}&enroll=${encodeURIComponent(courseId)}`
      );
      return;
    }
    if (user.role !== "student") {
      setStatusMessage("Only Student accounts can enroll in courses. Please sign in as a Student.");
      return;
    }
    if (enrolled) {
      navigate(`/learn/${courseId}`);
      return;
    }

    setEnrolling(true);
    setStatusMessage("");
    try {
      const res = await fetch(`/api/student/courses/${encodeURIComponent(courseId)}/enroll`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409) {
        setEnrolled(true);
        setStatusMessage("You are already enrolled. Redirecting to course learning...");
        setTimeout(() => navigate(`/learn/${courseId}`), 600);
        return;
      }
      if (!res.ok) {
        throw new Error(data.message || "Enrollment failed.");
      }
      setEnrolled(true);
      setStatusMessage("Enrolled successfully! Opening your learning workspace...");
      setTimeout(() => navigate(`/learn/${courseId}`), 600);
    } catch (err) {
      setStatusMessage(err.message || "Unable to complete enrollment.");
    } finally {
      setEnrolling(false);
    }
  }, [user, token, enrolled, courseId, navigate]);

  // If returned cleanly from login/join with ?autoEnroll=1, complete enrollment automatically
  useEffect(() => {
    if (
      !loading &&
      course &&
      user?.role === "student" &&
      token &&
      searchParams.get("autoEnroll") === "1"
    ) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("autoEnroll");
      setSearchParams(nextParams, { replace: true });
      if (!enrolled && !enrolling) {
        handleEnroll();
      }
    }
  }, [loading, course, user, token, enrolled, enrolling, searchParams, setSearchParams, handleEnroll]);

  return (
    <>
      <PageStyles href={pageStyles} />

      <header className="navbar">
        <Link to="/" className="logo">
          BridgeX
        </Link>
        <nav>
          <Link to="/">Home</Link>
          <Link to="/program">Programs</Link>
          <Link to="/courses" style={{ textDecoration: "underline" }}>
            Courses
          </Link>
          <Link to="/about">About</Link>
        </nav>
        <div className="nav-buttons">
          {user ? (
            <Link to={`/${user.role}`} className="join">
              Go to {user.role.charAt(0).toUpperCase() + user.role.slice(1)} Portal
            </Link>
          ) : (
            <>
              <Link to="/login" className="login">
                Login
              </Link>
              <Link to="/join" className="join">
                Join
              </Link>
            </>
          )}
        </div>
      </header>

      <main className="bx-container" style={{ paddingTop: "32px", paddingBottom: "64px" }}>
        <div style={{ marginBottom: "20px" }}>
          <Link
            to="/courses"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              color: "#3368A0",
              fontWeight: 700,
              textDecoration: "none"
            }}
          >
            <i className="fa-solid fa-arrow-left" /> Back to All Courses
          </Link>
        </div>

        {loading ? (
          <div className="bx-empty" style={{ background: "#fff", borderRadius: "18px", padding: "60px 24px" }}>
            <i className="fa-solid fa-spinner fa-spin" />
            <p>Loading course details...</p>
          </div>
        ) : error || !course ? (
          <div className="bx-empty" style={{ background: "#fff", borderRadius: "18px", padding: "60px 24px" }}>
            <i className="fa-solid fa-circle-exclamation" />
            <p>{error || "Course not found."}</p>
            <Link to="/courses" className="bx-course-btn" style={{ marginTop: "12px", display: "inline-flex" }}>
              Browse Courses
            </Link>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "28px" }}>
            {/* Top Overview Card */}
            <section
              style={{
                background: "#fff",
                borderRadius: "20px",
                border: "1px solid rgba(51, 104, 160, 0.14)",
                boxShadow: "0 14px 36px rgba(23, 43, 61, 0.06)",
                overflow: "hidden",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))"
              }}
            >
              <div
                style={{
                  background: "linear-gradient(135deg, #172B3D, #3368A0)",
                  minHeight: "260px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden"
                }}
              >
                {course.thumbnail ? (
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    style={{ width: "100%", height: "100%", maxHeight: "360px", objectFit: "cover" }}
                  />
                ) : (
                  <div style={{ textAlign: "center", color: "#fff", padding: "32px" }}>
                    <i className="fa-solid fa-graduation-cap" style={{ fontSize: "3.2rem", opacity: 0.9 }} />
                    <div style={{ marginTop: "12px", fontWeight: 700, opacity: 0.9 }}>BridgeX Course</div>
                  </div>
                )}
              </div>

              <div style={{ padding: "28px 32px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "18px" }}>
                <div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "12px", alignItems: "center" }}>
                    <span className="bx-badge bx-badge-mint">{course.category}</span>
                    <span className="bx-level">{course.level}</span>
                    <span className="bx-price">{course.price > 0 ? `$${course.price}` : "Free"}</span>
                  </div>

                  <h1 style={{ margin: "0 0 10px", fontSize: "1.95rem", color: "#172B3D", lineHeight: 1.2 }}>
                    {course.title}
                  </h1>
                  <p style={{ margin: "0 0 16px", color: "#4b5b6b", lineHeight: 1.6 }}>
                    {course.description || "Structured, project-focused program designed by BridgeX faculty."}
                  </p>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "18px", fontSize: "0.92rem", color: "#334155" }}>
                    <span>
                      <StarRow rating={course.rating} />{" "}
                      <strong>{course.rating > 0 ? course.rating : "New"}</strong>{" "}
                      ({course.reviewCount || 0} {course.reviewCount === 1 ? "review" : "reviews"})
                    </span>
                    <span>
                      <i className="fa-solid fa-chalkboard-user" /> By <strong>{course.instructor}</strong>
                    </span>
                    <span>
                      <i className="fa-solid fa-layer-group" /> {course.lessons} Lessons
                    </span>
                    <span>
                      <i className="fa-solid fa-users" /> {course.enrollments} Enrolled
                    </span>
                    {course.notesCount > 0 && (
                      <span>
                        <i className="fa-solid fa-file-pdf" /> {course.notesCount} PDF Study Notes
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  {statusMessage && (
                    <div
                      style={{
                        marginBottom: "12px",
                        padding: "10px 14px",
                        borderRadius: "10px",
                        background: "rgba(51, 104, 160, 0.1)",
                        color: "#1e3a5f",
                        fontSize: "0.9rem",
                        fontWeight: 600
                      }}
                    >
                      {statusMessage}
                    </div>
                  )}

                  {user && user.role !== "student" ? (
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px" }}>
                      <button
                        type="button"
                        disabled
                        className="bx-course-btn"
                        style={{ opacity: 0.6, cursor: "not-allowed" }}
                      >
                        Student Account Required to Enroll
                      </button>
                      <span style={{ fontSize: "0.86rem", color: "#64748b" }}>
                        Currently signed in as <strong>{user.role}</strong>.
                      </span>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "14px" }}>
                      <button
                        type="button"
                        onClick={handleEnroll}
                        disabled={enrolling}
                        className="bx-course-btn"
                        style={{ border: "none", cursor: "pointer", padding: "12px 24px", fontSize: "0.98rem" }}
                      >
                        {enrolling
                          ? "Enrolling..."
                          : enrolled
                            ? "Continue Learning →"
                            : user
                              ? "Enroll Now →"
                              : "Enroll Now (Sign In) →"}
                      </button>
                      {!user && (
                        <span style={{ fontSize: "0.86rem", color: "#64748b" }}>
                          Authentication is required — you will return here after signing in.
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Objectives & Requirements */}
            {(course.objectives?.length > 0 || course.requirements?.length > 0) && (
              <section
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                  gap: "20px"
                }}
              >
                {course.objectives?.length > 0 && (
                  <div style={{ background: "#fff", borderRadius: "16px", padding: "24px", border: "1px solid #e2e8f0" }}>
                    <h2 style={{ margin: "0 0 14px", fontSize: "1.15rem", color: "#172B3D" }}>
                      What You&apos;ll Learn
                    </h2>
                    <ul style={{ margin: 0, paddingLeft: "18px", display: "grid", gap: "8px", color: "#334155" }}>
                      {course.objectives.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {course.requirements?.length > 0 && (
                  <div style={{ background: "#fff", borderRadius: "16px", padding: "24px", border: "1px solid #e2e8f0" }}>
                    <h2 style={{ margin: "0 0 14px", fontSize: "1.15rem", color: "#172B3D" }}>
                      Prerequisites
                    </h2>
                    <ul style={{ margin: 0, paddingLeft: "18px", display: "grid", gap: "8px", color: "#334155" }}>
                      {course.requirements.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            {/* Curriculum Outline */}
            <section style={{ background: "#fff", borderRadius: "16px", padding: "24px", border: "1px solid #e2e8f0" }}>
              <h2 style={{ margin: "0 0 16px", fontSize: "1.25rem", color: "#172B3D" }}>
                Course Curriculum ({course.modules?.length || 0} Modules)
              </h2>
              {course.modules?.length ? (
                <div style={{ display: "grid", gap: "14px" }}>
                  {course.modules.map((mod, mIdx) => (
                    <div
                      key={mod.id || mIdx}
                      style={{ border: "1px solid #e2e8f0", borderRadius: "12px", overflow: "hidden" }}
                    >
                      <div
                        style={{
                          padding: "12px 16px",
                          background: "#f8fafc",
                          borderBottom: "1px solid #e2e8f0",
                          fontWeight: 700,
                          color: "#172B3D",
                          display: "flex",
                          justifyContent: "space-between",
                          gap: "12px"
                        }}
                      >
                        <span>
                          Module {mIdx + 1}: {mod.title}
                        </span>
                        <span style={{ fontSize: "0.84rem", color: "#64748b", fontWeight: 600 }}>
                          {mod.lessons?.length || 0} Video Lesson{(mod.lessons?.length || 0) === 1 ? "" : "s"}
                        </span>
                      </div>
                      <ul style={{ listStyle: "none", margin: 0, padding: "8px 16px", display: "grid", gap: "8px" }}>
                        {(mod.lessons || []).map((lesson, lIdx) => (
                          <li
                            key={lesson.id || lIdx}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: "12px",
                              padding: "6px 0",
                              borderBottom: lIdx < mod.lessons.length - 1 ? "1px dashed #e2e8f0" : "none",
                              color: "#334155",
                              fontSize: "0.94rem"
                            }}
                          >
                            <span>
                              <i
                                className="fa-solid fa-circle-play"
                                style={{ color: "#3368A0", marginRight: "8px" }}
                              />
                              {lesson.title}
                            </span>
                            {lesson.duration && (
                              <span style={{ fontSize: "0.82rem", color: "#64748b" }}>{lesson.duration}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: "#64748b", margin: 0 }}>Curriculum outline will be available soon.</p>
              )}
            </section>

            {/* Student Reviews */}
            <section style={{ background: "#fff", borderRadius: "16px", padding: "24px", border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "18px" }}>
                <h2 style={{ margin: 0, fontSize: "1.25rem", color: "#172B3D" }}>
                  Student Reviews &amp; Feedback
                </h2>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", fontWeight: 700, color: "#172B3D" }}>
                  <StarRow rating={course.rating} />
                  <span>
                    {course.rating > 0 ? `${course.rating} / 5` : "No ratings yet"} ({course.reviewCount || 0})
                  </span>
                </div>
              </div>

              {course.reviews?.length ? (
                <div style={{ display: "grid", gap: "14px" }}>
                  {course.reviews.map((rev) => (
                    <article
                      key={rev.id}
                      style={{
                        padding: "16px",
                        borderRadius: "12px",
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0"
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", marginBottom: "6px" }}>
                        <strong style={{ color: "#172B3D" }}>{rev.student}</strong>
                        <span style={{ fontSize: "0.82rem", color: "#64748b" }}>
                          <StarRow rating={rev.rating} />{" "}
                          {rev.createdAt ? `• ${new Date(rev.createdAt).toLocaleDateString()}` : ""}
                        </span>
                      </div>
                      <p style={{ margin: 0, color: "#334155", lineHeight: 1.5 }}>{rev.comment}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <p style={{ margin: 0, color: "#64748b" }}>
                  No verified student reviews yet. Enrolled students can leave a review from their learning workspace.
                </p>
              )}
            </section>
          </div>
        )}
      </main>
    </>
  );
}
