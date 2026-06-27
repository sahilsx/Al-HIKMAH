import React from 'react';
import { motion } from 'framer-motion';
import GeometricPattern from './GeometricPattern';
import { ANNOUNCEMENTS } from '../data/classData';

const MORE = [
  { id: 10, type: 'notice', title: 'Library Expansion', arabic: 'توسعة المكتبة', date: '20 Safar', desc: 'The library has received over 400 new books this month. Please visit to browse the new acquisitions.' },
  { id: 11, type: 'event', title: 'Sisters-Only Arabic Circle', arabic: 'حلقة عربية للأخوات', date: '5 Rabi al-Awwal', desc: 'A new weekly sisters-only Arabic language circle begins next month. Limited spots available.' },
  { id: 12, type: 'lecture', title: 'Tafseer Intensive Weekend', arabic: 'مكثف التفسير', date: '12–13 Safar', desc: 'Two-day intensive on selected Surahs with Qari Abdullah Hamid. Lunch provided both days.' },
];

const ALL = [...ANNOUNCEMENTS, ...MORE];

const TYPE = {
  event:   { bg: 'rgba(212,146,15,0.12)', color: 'var(--gold-300)',    border: 'rgba(212,146,15,0.3)',   label: 'Event' },
  notice:  { bg: 'rgba(29,158,117,0.12)', color: 'var(--emerald-300)', border: 'rgba(29,158,117,0.25)',  label: 'Notice' },
  lecture: { bg: 'rgba(155,109,217,0.12)', color: '#c8a8f5',           border: 'rgba(155,109,217,0.3)',  label: 'Lecture' },
};

// Helper for dynamic badge colors
const getBadgeStyle = (type) => ({
  background: TYPE[type].bg,
  color: TYPE[type].color,
  border: `1px solid ${TYPE[type].border}`,
});

export default function Announcements() {
  return (
    <>
      <style>{`
        .announcements-page {
          flex: 1;
          overflow-y: auto;
          padding: 32px 36px;
          position: relative;
        }

        .announcements-h1 {
          font-size: 24px;
          font-weight: 700;
          color: var(--ink-50, #F9FAFB);
          margin-bottom: 6px;
          letter-spacing: -0.02em;
        }

        .announcements-sub {
          font-family: var(--font-arabic, sans-serif);
          font-size: 14px;
          color: var(--gold-300, #FCD34D);
          direction: rtl;
          display: block;
          margin-bottom: 28px;
        }

        .announcements-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 14px;
        }

        .announcements-card {
          background: rgba(13, 74, 53, 0.12);
          border: 1px solid rgba(212, 146, 15, 0.12);
          border-radius: 12px;
          padding: 18px 20px;
        }

        .announcements-badge {
          display: inline-block;
          font-size: 10px;
          padding: 2px 10px;
          border-radius: 99px;
          margin-bottom: 8px;
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }

        .announcements-title {
          font-size: 15px;
          font-weight: 600;
          color: var(--ink-50, #F9FAFB);
          margin-bottom: 2px;
        }

        .announcements-arabic {
          font-family: var(--font-arabic, sans-serif);
          font-size: 13px;
          color: var(--gold-200, #FDE68A);
          direction: rtl;
          display: block;
          margin-bottom: 4px;
          opacity: 0.65;
        }

        .announcements-date {
          font-size: 11px;
          color: var(--emerald-400, #34D399);
          margin-bottom: 8px;
          letter-spacing: 0.04em;
        }

        .announcements-desc {
          font-size: 13px;
          color: var(--ink-300, #D1D5DB);
          line-height: 1.65;
          margin: 0;
        }

        /* --- Media Queries for Responsiveness --- */

        /* Tablets & Small Desktops */
        @media (max-width: 960px) {
          .announcements-page {
            padding: 24px;
          }
        }

        /* Mobile Devices */
        @media (max-width: 480px) {
          .announcements-page {
            padding: 16px;
          }
          .announcements-grid {
            /* Ensures cards don't overflow on screens smaller than 320px */
            grid-template-columns: repeat(auto-fill, minmax(100%, 1fr));
          }
          .announcements-h1 {
            font-size: 20px;
          }
        }
      `}</style>

      <main className="announcements-page">
        <GeometricPattern opacity={0.04} />
        <h1 className="announcements-h1">Announcements</h1>
        <span className="announcements-sub">الإعلانات</span>

        <motion.div 
          className="announcements-grid" 
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }} 
          initial="hidden" 
          animate="show"
        >
          {ALL.map((a) => (
            <motion.article
              key={a.id}
              className="announcements-card"
              variants={{ 
                hidden: { opacity: 0, y: 12 }, 
                show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 280, damping: 22 } } 
              }}
              whileHover={{ y: -2, borderColor: 'rgba(212,146,15,0.3)' }}
            >
              <span 
                className="announcements-badge" 
                style={getBadgeStyle(a.type)}
              >
                {TYPE[a.type].label}
              </span>
              <div className="announcements-title">{a.title}</div>
              <span className="announcements-arabic">{a.arabic}</span>
              <div className="announcements-date">{a.date}</div>
              <p className="announcements-desc">{a.desc}</p>
            </motion.article>
          ))}
        </motion.div>
      </main>
    </>
  );
}