import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import pageStyles from "../../styles/student.css?url";
import PageStyles from "../../components/PageStyles.jsx";

export default function VerifyCertificate() {
  const { certId: paramCertId } = useParams();
  const [certInput, setCertInput] = useState(paramCertId || "");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(Boolean(paramCertId));
  const [error, setError] = useState("");

  const lookup = useCallback(async (id) => {
    const clean = id.trim();
    if (!clean) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/certificates/${encodeURIComponent(clean)}/verify`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message || "Unable to verify certificate.");
      setResult(body);
    } catch (err) {
      setError(err.message || "Verification failed.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (paramCertId) {
      lookup(paramCertId);
    }
  }, [paramCertId, lookup]);

  const handleSubmit = (e) => {
    e.preventDefault();
    lookup(certInput);
  };

  return (
    <>
      <PageStyles href={pageStyles} />
      <div style={{ minHeight: "100vh", background: "var(--bg)", padding: "32px 16px" }}>
        <div style={{ maxWidth: 680, margin: "0 auto", display: "grid", gap: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Link to="/" className="logo" style={{ padding: 0 }}>
              <span className="logo-mark">B</span>
              BridgeX
            </Link>
            <Link to="/courses" className="btn btn-line btn-sm">
              Browse Courses
            </Link>
          </div>

          <div className="card">
            <h1 style={{ fontSize: "1.6rem", marginBottom: 6 }}>Certificate Verification</h1>
            <p className="sub">
              Enter a BridgeX Credential ID (for example, <code>BX-20400</code>) to verify its authenticity.
            </p>

            <form onSubmit={handleSubmit} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <input
                type="text"
                value={certInput}
                onChange={(e) => setCertInput(e.target.value)}
                placeholder="Enter Credential ID (e.g. BX-20400)"
                required
                style={{
                  flex: "1 1 240px",
                  padding: "11px 16px",
                  borderRadius: 12,
                  border: "1px solid var(--line)"
                }}
              />
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? "Verifying..." : "Verify Certificate"}
              </button>
            </form>

            {error && (
              <p style={{ color: "#b3402f", marginTop: 14, fontWeight: 500 }}>{error}</p>
            )}

            {result && (
              <div style={{ marginTop: 20 }}>
                {result.certificate ? (
                  <div
                    style={{
                      padding: 20,
                      borderRadius: 14,
                      border: `2px solid ${result.valid ? "#27845b" : "#c34d42"}`,
                      background: result.valid ? "#f2fbf6" : "#fff5f4"
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: "1.1rem",
                        color: result.valid ? "#26734e" : "#c34d42",
                        marginBottom: 12
                      }}
                    >
                      {result.valid
                        ? "✓ Valid BridgeX Certificate"
                        : "✕ Certificate Revoked / Invalid"}
                    </div>
                    <div className="info" style={{ marginTop: 0 }}>
                      <div>
                        <small>Credential ID</small>
                        <b>{result.certificate.certId}</b>
                      </div>
                      <div>
                        <small>Student</small>
                        <b>{result.certificate.student}</b>
                      </div>
                      <div>
                        <small>Course</small>
                        <b>{result.certificate.course}</b>
                      </div>
                      <div>
                        <small>Instructor</small>
                        <b>{result.certificate.instructor}</b>
                      </div>
                      <div>
                        <small>Issued On</small>
                        <b>{new Date(result.certificate.issuedAt).toLocaleDateString()}</b>
                      </div>
                      <div>
                        <small>Status</small>
                        <b style={{ textTransform: "capitalize" }}>{result.certificate.status}</b>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      padding: 18,
                      borderRadius: 12,
                      background: "#fff5f4",
                      border: "1px solid #f3d5d0",
                      color: "#c34d42"
                    }}
                  >
                    <b>Not Found</b> — No BridgeX certificate matches that Credential ID.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
