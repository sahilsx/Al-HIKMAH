import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import FilterBar from './FilterBar';
import ClassCard from './ClassCard';
import StatsBar from './StatsBar';
import AnnouncementsPanel from './AnnouncementsPanel';
import GeometricPattern from './GeometricPattern';
import { CLASSES } from '../data/classData';

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

export default function Dashboard() {
  const [activeDay, setActiveDay] = useState('All');
  const [activeSubject, setActiveSubject] = useState('all');

  const filtered = useMemo(() => {
    return CLASSES.filter((c) => {
      const dayMatch = activeDay === 'All' || c.day === activeDay;
      const subMatch = activeSubject === 'all' || c.subject === activeSubject;
      return dayMatch && subMatch;
    });
  }, [activeDay, activeSubject]);

  return (
    <>
      {/* Injecting responsive styles directly into the component. 
        For a larger app, you can move this into a separate .css or .module.css file.
      */}
      <style>{`
        .dashboard-page {
          flex: 1;
          overflow-y: auto;
          padding: 32px 36px;
          position: relative;
          min-width: 0;
        }
        
        .dashboard-header {
          margin-bottom: 28px;
          position: relative;
        }

        .dashboard-greeting {
          font-family: var(--font-arabic, sans-serif);
          font-size: 13px;
          color: var(--gold-400, #FBBF24);
          direction: rtl;
          display: block;
          margin-bottom: 6px;
          letter-spacing: 0.04em;
        }

        .dashboard-h1 {
          font-size: 24px;
          font-weight: 700;
          color: var(--ink-50, #F9FAFB);
          letter-spacing: -0.02em;
          line-height: 1.2;
          margin: 0;
        }

        .dashboard-h1-sub {
          font-size: 13px;
          color: var(--emerald-400, #34D399);
          margin-top: 4px;
          font-weight: 400;
        }

        .dashboard-count {
          font-size: 12px;
          color: var(--emerald-400, #34D399);
          margin-bottom: 14px;
          letter-spacing: 0.04em;
        }

        /* Responsive Main Layout */
        .dashboard-layout {
          display: grid;
          grid-template-columns: 1fr 280px;
          gap: 24px;
          align-items: start;
        }

        .dashboard-classes-area {
          min-width: 0;
        }

        /* Responsive Card Grid */
        .dashboard-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 14px;
        }

        .dashboard-empty-state {
          grid-column: 1 / -1;
          text-align: center;
          padding: 60px 0;
          color: var(--ink-500, #6B7280);
        }

        .dashboard-empty-arabic {
          font-family: var(--font-arabic, sans-serif);
          font-size: 22px;
          color: rgba(212, 146, 15, 0.3);
          display: block;
          margin-bottom: 8px;
        }

        /* --- Media Queries for Responsiveness --- */
        
        /* Tablet & Small Desktops */
        @media (max-width: 960px) {
          .dashboard-layout {
            grid-template-columns: 1fr; /* Stack main content and announcements */
          }
          .dashboard-page {
            padding: 24px;
          }
        }

        /* Mobile Devices */
        @media (max-width: 480px) {
          .dashboard-grid {
            /* Shrink min-width of cards to fit tiny screens */
            grid-template-columns: repeat(auto-fill, minmax(100%, 1fr));
          }
          .dashboard-page {
            padding: 16px;
          }
          .dashboard-h1 {
            font-size: 20px;
          }
        }
      `}</style>

      <main className="dashboard-page">
        <GeometricPattern opacity={0.04} />

        {/* Header */}
        <header className="dashboard-header">
          <span className="dashboard-greeting">السلام عليكم ورحمة الله وبركاته</span>
          <h1 className="dashboard-h1">Darsgah Explorer</h1>
          <p className="dashboard-h1-sub">
            Browse classes, filter by day or subject, and expand any card for details.
          </p>
        </header>

        {/* Stats */}
        <StatsBar />

        {/* Filter */}
        <FilterBar
          activeDay={activeDay}
          activeSubject={activeSubject}
          onDay={setActiveDay}
          onSubject={setActiveSubject}
        />

        {/* Count */}
        <p className="dashboard-count">
          {filtered.length} {filtered.length === 1 ? 'class' : 'classes'} found
          {activeDay !== 'All' && ` · ${activeDay}`}
          {activeSubject !== 'all' && ` · ${activeSubject}`}
        </p>

        {/* Two-column responsive layout */}
        <div className="dashboard-layout">
          
          {/* Class Grid */}
          <div className="dashboard-classes-area">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeDay}-${activeSubject}`}
                className="dashboard-grid"
                variants={stagger}
                initial="hidden"
                animate="show"
              >
                {filtered.length > 0 ? (
                  filtered.map((cls) => (
                    <ClassCard key={cls.id} cls={cls} />
                  ))
                ) : (
                  <motion.div
                    className="dashboard-empty-state"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <span className="dashboard-empty-arabic">لا يوجد</span>
                    <p>No classes match the selected filters.</p>
                  </motion.div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Announcements */}
          <AnnouncementsPanel />
          
        </div>
      </main>
    </>
  );
}