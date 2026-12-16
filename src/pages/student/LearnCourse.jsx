import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import pageStyles from "../../styles/student.css?url";
import PageStyles from "../../components/PageStyles.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

function getVideoEmbed(url = "") {
  const trimmed = url.trim();
  if (!trimmed) return { type: "none", src: "" };

  // YouTube watch or short link
  const ytMatch =
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/.exec(
      trimmed
    );
  if (ytMatch) {
    return {
      type: "iframe",
      src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0`
    };
  }

  // Vimeo link
  const vimeoMatch = /vimeo\.com\/(?:video\/)?(\d+)/.exec(trimmed);
  if (vimeoMatch) {
    return {
      type: "iframe",
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}`
    };
  }

  // Direct HTML5 video
  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(trimmed)) {
    return { type: "video", src: trimmed };
  }

  // Generic external link / fallback
  return { type: "external", src: trimmed };
}

export default function LearnCourse() {
  const { courseId } = useParams();
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeLessonId, setActiveLessonId] = useState("");
  const [busyLesson, setBusyLesson] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [savingReview, setSavingReview] = useState(false);

  // Quiz modal state
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState([]);
  const [quizResult, setQuizResult] = useState(null);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3000);
  }, []);

  const fetchLearningData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/student/courses/${encodeURIComponent(courseId)}/learn`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.status === 401) {
        await logout();
        navigate("/login?role=student", { replace: true });
        return;
      }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.message || "Unable to load course curriculum.");
      }
      setData(body);
      if (body.myReview) {
        setRating(body.myReview.rating || 5);
        setComment(body.myReview.comment || "");
      }

      const modules = body.course?.modules || [];
      const flat = modules.flatMap((m) => m.lessons || []);
      const completedSet = new Set(body.enrollment?.completedLessons || []);
      const preferred =
        flat.find((l) => l.id === body.enrollment?.lastAccessedLessonId) ||
        flat.find((l) => !completedSet.has(l.id)) ||
        flat[0];

      setActiveLessonId((prev) =>
        prev && flat.some((l) => l.id === prev) ? prev : preferred?.id || ""
      );
    } catch (err) {
      setError(err.message || "Failed to load course.");
    } finally {
      setLoading(false);
    }
  }, [courseId, token, logout, navigate]);

  useEffect(() => {
    fetchLearningData();
  }, [fetchLearningData]);

  const flatLessons = useMemo(() => {
    if (!data?.course?.modules) return [];
    return data.course.modules.flatMap((mod) =>
      (mod.lessons || []).map((les) => ({
        ...les,
        moduleId: mod.id,
        moduleTitle: mod.title
      }))
    );
  }, [data]);

  const activeIndex = flatLessons.findIndex((l) => l.id === activeLessonId);
  const activeLesson = activeIndex >= 0 ? flatLessons[activeIndex] : flatLessons[0] || null;
  const completedSet = useMemo(
    () => new Set(data?.enrollment?.completedLessons || []),
    [data]
  );

  const selectLesson = useCallback(
    async (lessonId) => {
      setActiveLessonId(lessonId);
      try {
        await fetch(`/api/student/courses/${encodeURIComponent(courseId)}/last-lesson`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ lessonId })
        });
      } catch {
        // Non-blocking bookmark update.
      }
    },
    [courseId, token]
  );

  const handleMarkComplete = useCallback(
    async (lessonId, advanceNext = false) => {
      if (!lessonId) return;
      setBusyLesson(true);
      try {
        const res = await fetch(
          `/api/student/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(
            lessonId
          )}/complete`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` }
          }
        );
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(body.message || "Unable to complete lesson.");
        }

        setData((prev) =>
          prev
            ? {
                ...prev,
                enrollment: {
                  ...prev.enrollment,
                  progress: body.progress,
                  status: body.status,
                  completedLessons: body.completedLessons
                },
                certificate: body.certificateId
                  ? { certId: body.certificateId, status: "valid", issuedAt: new Date().toISOString() }
                  : prev.certificate
              }
            : prev
        );

        if (body.certificateIssued) {
          showToast(`Course completed! Certificate ${body.certificateId} earned.`);
        } else if (body.progress >= 100 && body.certificateBlockedReason) {
          showToast(`All lessons done! ${body.certificateBlockedReason}`);
        } else {
          showToast(`Lesson completed! Progress: ${body.progress}%`);
        }

        if (advanceNext && activeIndex >= 0 && activeIndex < flatLessons.length - 1) {
          selectLesson(flatLessons[activeIndex + 1].id);
        }
      } catch (err) {
        showToast(err.message || "Unable to mark lesson complete.");
      } finally {
        setBusyLesson(false);
      }
    },
    [courseId, token, showToast, activeIndex, flatLessons, selectLesson]
  );

  const handleDownloadCertificate = async (certId) => {
    try {
      const res = await fetch(
        `/api/student/certificates/${encodeURIComponent(certId)}/pdf`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || "Unable to download certificate.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `BridgeX-Certificate-${certId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(err.message || "Certificate download failed.");
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setSavingReview(true);
    try {
      const res = await fetch(`/api/student/courses/${encodeURIComponent(courseId)}/review`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ rating: Number(rating), comment })
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message || "Failed to save review.");
      showToast("Thank you for your course feedback!");
    } catch (err) {
      showToast(err.message || "Unable to submit review.");
    } finally {
      setSavingReview(false);
    }
  };

  const openQuiz = (quiz) => {
    setActiveQuiz(quiz);
    setQuizAnswers(quiz.questions.map(() => -1));
    setQuizResult(null);
  };

  const submitQuiz = async () => {
    if (!activeQuiz) return;
    const unanswered = quizAnswers.filter((a) => a < 0).length;
    if (
      unanswered > 0 &&
      !window.confirm(
        `You have ${unanswered} unanswered question(s). Unanswered questions earn 0 marks. Submit anyway?`
      )
    ) {
      return;
    }

    setSubmittingQuiz(true);
    try {
      const res = await fetch(
        `/api/student/quizzes/${encodeURIComponent(activeQuiz.id)}/attempt`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ answers: quizAnswers })
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message || "Quiz submission failed.");
      setQuizResult(body);
      await fetchLearningData();
      if (body.certificateIssued) {
        showToast(`Passed! Certificate ${body.certificateId} earned.`);
      }
    } catch (err) {
      showToast(err.message || "Unable to submit quiz.");
    } finally {
      setSubmittingQuiz(false);
    }
  };

  if (loading) {
    return (
      <>
        <PageStyles href={pageStyles} />
        <div className="content" style={{ maxWidth: 1100, paddingTop: 60 }}>
          <div className="card">
            <h2>Loading course curriculum...</h2>
            <p className="sub">Preparing your lessons and progress.</p>
          </div>
        </div>
      </>
    );
  }

  if (error || !data) {
    return (
      <>
        <PageStyles href={pageStyles} />
        <div className="content" style={{ maxWidth: 800, paddingTop: 60 }}>
          <div className="card empty">
            <b>Unable to open course</b>
            <p style={{ margin: "8px 0 18px" }}>{error || "Course unavailable."}</p>
            <Link to="/student#learning" className="btn btn-primary">
              Back to My Learning
            </Link>
          </div>
        </div>
      </>
    );
  }

  const { course, enrollment, quizzes = [], certificate } = data;
  const video = getVideoEmbed(activeLesson?.videoUrl || "");
  const isCurrentCompleted = activeLesson ? completedSet.has(activeLesson.id) : false;

  return (
    <>
      <PageStyles href={pageStyles} />
      <div style={{ minHeight: "100vh", background: "var(--bg)", color: "var(--ink)" }}>
        <header className="topbar" style={{ justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
            <Link to="/student#learning" className="btn btn-line btn-sm">
              ← Back to My Learning
            </Link>
            <div className="top-title" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
              <span>{course.title}</span>
              <small>
                {course.category} · {course.level} · Instructor: {course.instructor}
              </small>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ minWidth: 160 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                <span>Progress</span>
                <b>{enrollment.progress}%</b>
              </div>
              <div className="bar" style={{ marginTop: 4 }}>
                <i style={{ width: `${enrollment.progress}%` }} />
              </div>
            </div>

            {certificate && certificate.status === "valid" && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleDownloadCertificate(certificate.certId)}
              >
                Download Certificate
              </button>
            )}
          </div>
        </header>

        <main
          style={{
            maxWidth: 1360,
            margin: "0 auto",
            padding: "24px",
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) 360px",
            gap: 24,
            alignItems: "start"
          }}
        >
          {/* Main Lesson & Video Panel */}
          <div style={{ display: "grid", gap: 20 }}>
            {certificate && certificate.status === "valid" && (
              <div
                className="card"
                style={{
                  background: "linear-gradient(135deg, #3368A0, #66A3BF)",
                  color: "#fff",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12
                }}
              >
                <div>
                  <h2 style={{ color: "#fff" }}>Course Completed — Certificate Ready!</h2>
                  <p style={{ color: "rgba(255,255,255,.9)", fontSize: ".9rem" }}>
                    Credential ID: <b>{certificate.certId}</b>
                  </p>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-light btn-sm"
                    onClick={() => handleDownloadCertificate(certificate.certId)}
                  >
                    Download PDF
                  </button>
                  <Link to={`/verify/${certificate.certId}`} className="btn btn-line btn-sm" style={{ color: "#fff", borderColor: "rgba(255,255,255,.5)" }}>
                    Verify
                  </Link>
                </div>
              </div>
            )}

            {activeLesson ? (
              <div className="card">
                <div className="card-head" style={{ marginBottom: 12 }}>
                  <div>
                    <span className="tag">{activeLesson.moduleTitle}</span>
                    <h1 style={{ fontSize: "1.45rem", marginTop: 6 }}>{activeLesson.title}</h1>
                  </div>
                  <span
                    className="tag"
                    style={{
                      background: isCurrentCompleted ? "#e0f3e9" : "#edf3f7",
                      color: isCurrentCompleted ? "#26734e" : "var(--primary)"
                    }}
                  >
                    {isCurrentCompleted ? "✓ Completed" : "In Progress"}
                  </span>
                </div>

                {/* Video Player */}
                <div
                  style={{
                    background: "#172B3D",
                    borderRadius: 14,
                    overflow: "hidden",
                    marginBottom: 18,
                    aspectRatio: "16 / 9",
                    display: "grid",
                    placeItems: "center",
                    color: "#fff"
                  }}
                >
                  {video.type === "iframe" && (
                    <iframe
                      title={activeLesson.title}
                      src={video.src}
                      style={{ width: "100%", height: "100%", border: 0 }}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  )}
                  {video.type === "video" && (
                    <video
                      key={video.src}
                      src={video.src}
                      controls
                      onEnded={() => {
                        if (!isCurrentCompleted) handleMarkComplete(activeLesson.id, false);
                      }}
                      style={{ width: "100%", height: "100%", background: "#000" }}
                    />
                  )}
                  {video.type === "external" && (
                    <div style={{ padding: 28, textAlign: "center" }}>
                      <p style={{ marginBottom: 12, color: "#C8DFDB" }}>
                        External Video / Lesson Resource
                      </p>
                      <a
                        href={video.src}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-light"
                      >
                        Open Lesson Video ↗
                      </a>
                    </div>
                  )}
                  {video.type === "none" && (
                    <div style={{ padding: 28, textAlign: "center" }}>
                      <p style={{ fontSize: "1.1rem", fontWeight: 600 }}>{activeLesson.title}</p>
                      <p style={{ color: "#C8DFDB", fontSize: ".9rem", marginTop: 6 }}>
                        Reading &amp; Guided Lesson Module
                      </p>
                    </div>
                  )}
                </div>

                {activeLesson.description && (
                  <div style={{ marginBottom: 18 }}>
                    <h2 style={{ marginBottom: 6 }}>Lesson Overview</h2>
                    <p style={{ color: "var(--muted)", whiteSpace: "pre-line" }}>
                      {activeLesson.description}
                    </p>
                  </div>
                )}

                {activeLesson.resources?.length > 0 && (
                  <div style={{ marginBottom: 18 }}>
                    <h2 style={{ marginBottom: 8 }}>Learning Resources</h2>
                    <div className="list">
                      {activeLesson.resources.map((resItem, rIdx) => (
                        <a
                          key={rIdx}
                          href={resItem.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="row"
                          style={{ justifyContent: "space-between" }}
                        >
                          <b>{resItem.title}</b>
                          <span className="link">Open ↗</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 10,
                    paddingTop: 14,
                    borderTop: "1px solid var(--line)"
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-line"
                    disabled={activeIndex <= 0}
                    onClick={() => selectLesson(flatLessons[activeIndex - 1].id)}
                  >
                    ← Previous Lesson
                  </button>

                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className={isCurrentCompleted ? "btn btn-done" : "btn btn-primary"}
                      disabled={busyLesson || isCurrentCompleted}
                      onClick={() => handleMarkComplete(activeLesson.id, true)}
                    >
                      {isCurrentCompleted
                        ? "Lesson Completed ✓"
                        : busyLesson
                          ? "Saving..."
                          : "Mark Complete & Continue"}
                    </button>

                    <button
                      type="button"
                      className="btn btn-line"
                      disabled={activeIndex < 0 || activeIndex >= flatLessons.length - 1}
                      onClick={() => selectLesson(flatLessons[activeIndex + 1].id)}
                    >
                      Next Lesson →
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="card empty">
                <b>No lessons yet</b>
                This course does not have published lessons yet.
              </div>
            )}

            {/* Course Overview & Feedback */}
            <div className="card">
              <h2>About This Course</h2>
              <p style={{ color: "var(--muted)", marginTop: 6, marginBottom: 16 }}>
                {course.description}
              </p>

              {course.objectives?.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <h2 style={{ fontSize: "1rem", marginBottom: 8 }}>What you will learn</h2>
                  <ul style={{ paddingLeft: 20, color: "var(--muted)", display: "grid", gap: 4 }}>
                    {course.objectives.map((obj, idx) => (
                      <li key={idx}>{obj}</li>
                    ))}
                  </ul>
                </div>
              )}

              <form onSubmit={handleSubmitReview} style={{ paddingTop: 14, borderTop: "1px solid var(--line)" }}>
                <h2 style={{ marginBottom: 8 }}>Leave Course Feedback</h2>
                <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 10 }}>
                  <label htmlFor="courseRating" style={{ fontSize: ".9rem" }}>
                    Rating:
                  </label>
                  <select
                    id="courseRating"
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 10,
                      border: "1px solid var(--line)"
                    }}
                  >
                    <option value={5}>5 Stars — Excellent</option>
                    <option value={4}>4 Stars — Good</option>
                    <option value={3}>3 Stars — Average</option>
                    <option value={2}>2 Stars — Fair</option>
                    <option value={1}>1 Star — Needs Improvement</option>
                  </select>
                </div>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your learning experience with this course..."
                  required
                  style={{
                    width: "100%",
                    padding: 12,
                    borderRadius: 12,
                    border: "1px solid var(--line)",
                    marginBottom: 10,
                    font: "inherit"
                  }}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={savingReview}>
                  {savingReview ? "Submitting..." : "Submit Feedback"}
                </button>
              </form>
            </div>
          </div>

          {/* Right Curriculum & Quizzes Sidebar */}
          <aside style={{ display: "grid", gap: 18 }}>
            <div className="card">
              <div className="card-head" style={{ marginBottom: 10 }}>
                <h2>Course Curriculum</h2>
                <small style={{ color: "var(--muted)" }}>
                  {enrollment.completedLessons.length}/{enrollment.totalLessons} done
                </small>
              </div>

              <div style={{ display: "grid", gap: 14 }}>
                {course.modules.map((mod, mIdx) => (
                  <div
                    key={mod.id}
                    style={{
                      border: "1px solid var(--line)",
                      borderRadius: 12,
                      padding: 12,
                      background: "#faf9f5"
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: ".92rem", marginBottom: 8 }}>
                      Module {mIdx + 1}: {mod.title}
                    </div>
                    <div style={{ display: "grid", gap: 6 }}>
                      {mod.lessons.map((les, lIdx) => {
                        const done = completedSet.has(les.id);
                        const isActive = activeLesson?.id === les.id;
                        return (
                          <button
                            key={les.id}
                            type="button"
                            onClick={() => selectLesson(les.id)}
                            style={{
                              textAlign: "left",
                              padding: "9px 10px",
                              borderRadius: 10,
                              border: isActive
                                ? "1px solid var(--primary)"
                                : "1px solid transparent",
                              background: isActive ? "#e9f1f8" : "var(--white)",
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                              cursor: "pointer"
                            }}
                          >
                            <span
                              style={{
                                width: 20,
                                height: 20,
                                borderRadius: "50%",
                                display: "grid",
                                placeItems: "center",
                                fontSize: 11,
                                fontWeight: 700,
                                flexShrink: 0,
                                background: done ? "#27845b" : "var(--light)",
                                color: done ? "#fff" : "var(--primary)"
                              }}
                            >
                              {done ? "✓" : lIdx + 1}
                            </span>
                            <span style={{ fontSize: ".85rem", fontWeight: isActive ? 700 : 500 }}>
                              {les.title}
                            </span>
                            {les.duration && (
                              <small style={{ marginLeft: "auto", color: "var(--muted)" }}>
                                {les.duration}
                              </small>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h2 style={{ marginBottom: 6 }}>Course Quizzes</h2>
              <p className="sub" style={{ marginBottom: 12 }}>
                {course.completionRules?.requireQuizPass
                  ? "Pass required quizzes to unlock your certificate."
                  : "Test your understanding."}
              </p>

              {quizzes.length > 0 ? (
                <div className="list">
                  {quizzes.map((qz) => (
                    <div
                      key={qz.id}
                      className="row"
                      style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                        <b>{qz.title}</b>
                        <span className="tag">
                          {qz.passed
                            ? `Passed (${qz.bestScore}%)`
                            : qz.bestScore !== null
                              ? `Best: ${qz.bestScore}%`
                              : `Pass: ${qz.passScore}%`}
                        </span>
                      </div>
                      <small>
                        {qz.questions.length} question(s) ·{" "}
                        {qz.maxAttempts > 0
                          ? `Attempts: ${qz.attemptsUsed}/${qz.maxAttempts}`
                          : `Attempts: ${qz.attemptsUsed}`}
                      </small>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => openQuiz(qz)}
                      >
                        {qz.attemptsUsed > 0 ? "Retake Quiz" : "Start Quiz"}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: "var(--muted)", fontSize: ".88rem" }}>
                  No quizzes attached to this course.
                </p>
              )}
            </div>
          </aside>
        </main>
      </div>

      {/* Interactive Quiz Modal */}
      {activeQuiz && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(23, 43, 61, 0.55)",
            zIndex: 200,
            display: "grid",
            placeItems: "center",
            padding: 16
          }}
        >
          <div
            className="card"
            style={{
              width: "min(720px, 100%)",
              maxHeight: "90vh",
              overflowY: "auto"
            }}
          >
            <div className="card-head" style={{ marginBottom: 12 }}>
              <div>
                <h2>{activeQuiz.title}</h2>
                <small style={{ color: "var(--muted)" }}>
                  Pass score: {activeQuiz.passScore}% · {activeQuiz.questions.length} question(s)
                </small>
              </div>
              <button
                type="button"
                className="btn btn-line btn-sm"
                onClick={() => setActiveQuiz(null)}
              >
                Close
              </button>
            </div>

            {quizResult ? (
              <div style={{ display: "grid", gap: 14, padding: "12px 0" }}>
                <div
                  style={{
                    padding: 20,
                    borderRadius: 14,
                    background: quizResult.passed ? "#e0f3e9" : "#fff0ee",
                    color: quizResult.passed ? "#26734e" : "#c34d42",
                    textAlign: "center"
                  }}
                >
                  <h2 style={{ color: "inherit", fontSize: "1.4rem" }}>
                    {quizResult.passed ? "Passed!" : "Not Passed"}
                  </h2>
                  <p style={{ marginTop: 6, fontWeight: 600 }}>
                    Score: {quizResult.score}/{quizResult.total} ({quizResult.percentage}%) ·{" "}
                    {quizResult.correctCount}/{quizResult.questionCount} correct
                  </p>
                  {quizResult.certificateIssued && (
                    <p style={{ marginTop: 8 }}>
                      Certificate earned: <b>{quizResult.certificateId}</b>
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setActiveQuiz(null)}
                >
                  Done
                </button>
              </div>
            ) : (
              <div style={{ display: "grid", gap: 16 }}>
                {activeQuiz.questions.map((qItem, qIdx) => (
                  <div
                    key={qIdx}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      background: "var(--bg)",
                      border: "1px solid var(--line)"
                    }}
                  >
                    <p style={{ fontWeight: 600, marginBottom: 10 }}>
                      {qIdx + 1}. {qItem.q}{" "}
                      <small style={{ color: "var(--muted)" }}>({qItem.m} marks)</small>
                    </p>
                    <div style={{ display: "grid", gap: 8 }}>
                      {qItem.o.map((opt, oIdx) => (
                        <label
                          key={oIdx}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            padding: "8px 12px",
                            borderRadius: 10,
                            background:
                              quizAnswers[qIdx] === oIdx ? "#e7f0f8" : "var(--white)",
                            border:
                              quizAnswers[qIdx] === oIdx
                                ? "1px solid var(--primary)"
                                : "1px solid var(--line)",
                            cursor: "pointer"
                          }}
                        >
                          <input
                            type="radio"
                            name={`quiz-q-${qIdx}`}
                            checked={quizAnswers[qIdx] === oIdx}
                            onChange={() => {
                              setQuizAnswers((prev) => {
                                const next = [...prev];
                                next[qIdx] = oIdx;
                                return next;
                              });
                            }}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-line"
                    onClick={() => setActiveQuiz(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={submittingQuiz}
                    onClick={submitQuiz}
                  >
                    {submittingQuiz ? "Submitting..." : "Submit Quiz"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className={`toast ${toastMsg ? "show" : ""}`} role="status">
        {toastMsg}
      </div>
    </>
  );
}
