import React, { useEffect } from 'react'
import { HashRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import NavigationBar from './Components/NavigationBar'
import BottomBar from './Components/BottomBar'
import BackToTop from './Components/BackToTop'

// Pages
import Home from './Pages/Home'
import About from './Pages/About'
import Work from './Pages/Work'
import Join from './Pages/Join'
import Contact from './Pages/Contact'
import Support from './Pages/Support'
import Privacy from './Pages/Privacy'
import Terms from './Pages/Terms'
import CampRegistration from './Pages/CampRegistration'

// Sentry test button
const ErrorButton = () => {
  return (
    <button
      onClick={() => {
        throw new Error('This is your first error!');
      }}
      style={{
        position: 'fixed',
        top: '20px',
        left: '20px',
        padding: '10px 20px',
        backgroundColor: '#ff0000',
        color: 'white',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        zIndex: 1000
      }}
    >
      Break the world (Test Sentry)
    </button>
  );
};

// Helper to scroll to top automatically when navigating between pages
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const App = () => {
  return (
    <Router>
      <ScrollToTop />
      <div>
        {import.meta.env.DEV && <ErrorButton />}
        <NavigationBar />

        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/work" element={<Work />} />
          <Route path="/join" element={<Join />} />
          <Route path="/nature-study-camp-registration" element={<CampRegistration />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/support" element={<Support />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
        </Routes>

        <BottomBar/>
        <BackToTop/>
      </div>
    </Router>
  )
}

export default App
