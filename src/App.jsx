import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Discover from './pages/Discover.jsx';
import Plan from './pages/Plan.jsx';
import Vote from './pages/Vote.jsx';
import About from './pages/About.jsx';

export default function App() {
  const count = useSelector((s) => s.plan.events.length);
  return (
    <>
      <header className="top">
        <div className="wrap">
          <NavLink className="logo" to="/">
            <b>Outing</b><span>Planner</span>
          </NavLink>
          <nav>
            <NavLink to="/" end>Find events</NavLink>
            <NavLink to="/plan">Shortlist {count > 0 && <span className="pill">{count}</span>}</NavLink>
            <NavLink to="/vote">Vote</NavLink>
            <NavLink to="/about">How it works</NavLink>
          </nav>
        </div>
      </header>
      <main className="wrap">
        <Routes>
          <Route path="/" element={<Discover />} />
          <Route path="/plan" element={<Plan />} />
          <Route path="/vote" element={<Vote />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
