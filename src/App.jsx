import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import ProtectedRoute, { AuthLoadingScreen } from "./components/ProtectedRoute.jsx";
import Home from "./pages/website/Home.jsx";
import "./App.css";

const About = lazy(() => import("./pages/website/About.jsx"));
const Courses = lazy(() => import("./pages/website/Courses.jsx"));
const CourseDetails = lazy(() => import("./pages/website/CourseDetails.jsx"));
const Join = lazy(() => import("./pages/website/Join.jsx"));
const Login = lazy(() => import("./pages/website/Login.jsx"));
const Program = lazy(() => import("./pages/website/Program.jsx"));
const Talk = lazy(() => import("./pages/website/Talk.jsx"));
const VerifyCertificate = lazy(() => import("./pages/website/VerifyCertificate.jsx"));
const Admin = lazy(() => import("./pages/admin/Admin.jsx"));
const Instructor = lazy(() => import("./pages/instructor/Instructor.jsx"));
const Student = lazy(() => import("./pages/student/Student.jsx"));
const LearnCourse = lazy(() => import("./pages/student/LearnCourse.jsx"));

function NotFound() {
  return (
    <main className="not-found">
      <h1>404</h1>
      <p>Page not found.</p>
      <a href="/">Return to BridgeX</a>
    </main>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<AuthLoadingScreen />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/courses/:courseId" element={<CourseDetails />} />
            <Route path="/join" element={<Join />} />
            <Route path="/login" element={<Login />} />
            <Route path="/program" element={<Program />} />
            <Route path="/talk" element={<Talk />} />
            <Route path="/verify" element={<VerifyCertificate />} />
            <Route path="/verify/:certId" element={<VerifyCertificate />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <Admin />
                </ProtectedRoute>
              }
            />
            <Route
              path="/instructor"
              element={
                <ProtectedRoute allowedRoles={["instructor"]}>
                  <Instructor />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <Student />
                </ProtectedRoute>
              }
            />
            <Route
              path="/learn/:courseId"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <LearnCourse />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
