import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export function AuthLoadingScreen() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "#F2EFE7",
        color: "#3368A0",
        fontFamily: "'Space Grotesk', system-ui, sans-serif"
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            width: 44,
            height: 44,
            margin: "0 auto 14px",
            borderRadius: "50%",
            border: "4px solid #C8DFDB",
            borderTopColor: "#3368A0",
            animation: "bxSpin 0.8s linear infinite"
          }}
        />
        <p style={{ fontWeight: 600, fontSize: "15px" }}>Restoring your BridgeX session...</p>
        <style>{`@keyframes bxSpin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );
}

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { user, token, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AuthLoadingScreen />;
  }

  if (!token || !user) {
    const preferredRole = allowedRoles.length === 1 ? allowedRoles[0] : "student";
    return (
      <Navigate
        to={`/login?role=${preferredRole}`}
        state={{ from: location.pathname + location.search + location.hash }}
        replace
      />
    );
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to={`/${user.role}`} replace />;
  }

  return children;
}
