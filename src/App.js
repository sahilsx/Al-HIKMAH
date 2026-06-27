import React, { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";

import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import Schedule from "./components/Schedule";
import Teachers from "./components/Teachers";
import Library from "./components/Library";
import Announcements from "./components/Announcements";

const pageVariants = {
  initial: { opacity: 0, x: 10 },
  enter: {
    opacity: 1,
    x: 0,
    transition: {
      type: "spring",
      stiffness: 300,
      damping: 28,
    },
  },
  exit: {
    opacity: 0,
    x: -10,
    transition: {
      duration: 0.15,
    },
  },
};

const PAGES = {
  dashboard: Dashboard,
  schedule: Schedule,
  teachers: Teachers,
  library: Library,
  announcements: Announcements,
};

export default function App() {
  const [page, setPage] = useState("dashboard");

  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  const [sidebarOpen, setSidebarOpen] = useState(
    window.innerWidth >= 768
  );

  useEffect(() => {
    const resize = () => {
      const mobile = window.innerWidth < 768;

      setIsMobile(mobile);

      if (!mobile) {
        setSidebarOpen(true);
      } else {
        setSidebarOpen(false);
      }
    };

    window.addEventListener("resize", resize);

    return () => window.removeEventListener("resize", resize);
  }, []);

  const Page = PAGES[page] || Dashboard;

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        background: "var(--ink-900)",
      }}
    >
      {/* Sidebar */}
     <Sidebar

  active={page}

  onNav={(id) => {

    setPage(id);

    if (isMobile) setSidebarOpen(false);

  }}

  isOpen={sidebarOpen}

  isMobile={isMobile}

/>

      {/* Overlay */}
      {isMobile && sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,.45)",
            zIndex: 998,
          }}
        />
      )}

      {/* Main */}
      <div
        style={{
          flex: 1,
          marginLeft: isMobile ? 0 : 220,
          transition: ".3s",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Header */}
        <header
          style={{
            height: 60,
            display: "flex",
            alignItems: "center",
            padding: "0 20px",
            background: "var(--emerald-950)",
            borderBottom: "1px solid rgba(212,146,15,.12)",
            position: "sticky",
            top: 0,
            zIndex: 100,
          }}
        >
          {isMobile && (
            <button
              onClick={() => setSidebarOpen(true)}
              style={{
                border: "none",
                background: "transparent",
                color: "#fff",
                fontSize: 24,
                cursor: "pointer",
                marginRight: 15,
              }}
            >
              ☰
            </button>
          )}

          <div>
            <h3
              style={{
                margin: 0,
                color: "var(--gold-300)",
              }}
            >
              Al-Hikmah Darsgah
            </h3>

            <small
              style={{
                color: "var(--emerald-400)",
              }}
            >
              Islamic Learning Portal
            </small>
          </div>
        </header>

        <AnimatePresence mode="wait">
          <motion.div
            key={page}
            variants={pageVariants}
            initial="initial"
            animate="enter"
            exit="exit"
            style={{
              flex: 1,
              overflow: "auto",
            }}
          >
            <Page />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}