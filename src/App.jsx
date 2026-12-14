import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/website/Home.jsx";
import About from "./pages/website/About.jsx";
import Courses from "./pages/website/Courses.jsx";
import Join from "./pages/website/Join.jsx";
import Login from "./pages/website/Login.jsx";
import Program from "./pages/website/Program.jsx";
import Talk from "./pages/website/Talk.jsx";
import Admin from "./pages/admin/Admin.jsx";
import Instructor from "./pages/instructor/Instructor.jsx";
import Student from "./pages/student/Student.jsx";
import "./App.css";

function NotFound() {
  return <main className="not-found"><h1>404</h1><p>Page not found.</p><a href="/">Return to BridgeX</a></main>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/join" element={<Join />} />
        <Route path="/login" element={<Login />} />
        <Route path="/program" element={<Program />} />
        <Route path="/talk" element={<Talk />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/instructor" element={<Instructor />} />
        <Route path="/student" element={<Student />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
