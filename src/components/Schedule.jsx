import React from 'react';
import { motion } from 'framer-motion';
import GeometricPattern from './GeometricPattern';
import { CLASSES, DAYS } from '../data/classData';

const WEEK_DAYS = DAYS.filter(d => d !== 'All');

const SUBJECT_COLORS = {
  quran:   '#3dbb80',
  hadith:  '#4a90d9',
  arabic:  '#e8ab28',
  fiqh:    '#9b6dd9',
  aqeedah: '#4ad9d9',
  seerah:  '#6dd0a0',
  tafseer: '#f5c84a',
};

// We extract just the dynamic color parts to inline styles
const getPillColors = (subject) => {
  const baseColor = SUBJECT_COLORS[subject] || '#999999';
  return {
    backgroundColor: `${baseColor}18`,
    borderColor: `${baseColor}40`,
    borderLeftColor: baseColor,
  };
};

export default function Schedule() {
  const byDay = WEEK_DAYS.reduce((acc, day) => {
    acc[day] = CLASSES.filter(c => c.day === day).sort((a, b) => a.time.localeCompare(b.time));
    return acc;
  }, {});

  return (
    <>
      <style>{`
        .schedule-page {
          flex: 1;
          overflow-y: auto;
          padding: 32px 36px;
          position: relative;
        }

        .schedule-h1 {
          font-size: 24px;
          font-weight: 700;
          color: var(--ink-50, #F9FAFB);
          margin-bottom: 6px;
          letter-spacing: -0.02em;
        }

        .schedule-sub {
          font-family: var(--font-arabic, sans-serif);
          font-size: 14px;
          color: var(--gold-300, #FCD34D);
          direction: rtl;
          display: block;
          margin-bottom: 28px;
        }

        .schedule-table {
          display: grid;
          /* Defaults to one column per day on desktop */
          grid-template-columns: repeat(${WEEK_DAYS.length}, 1fr);
          gap: 12px;
        }

        .schedule-col {
          min-width: 0;
        }

        .schedule-day-head {
          font-size: 11px;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--gold-400, #FBBF24);
          padding: 8px 10px;
          background: rgba(212, 146, 15, 0.08);
          border-radius: 8px;
          margin-bottom: 8px;
          text-align: center;
          border: 1px solid rgba(212, 146, 15, 0.15);
        }

        .schedule-pill {
          border-style: solid;
          border-width: 1px;
          border-left-width: 3px;
          border-radius: 8px;
          padding: 9px 10px;
          margin-bottom: 7px;
          cursor: default;
        }

        .schedule-pill-time {
          font-size: 10px;
          color: var(--ink-300, #D1D5DB);
          letter-spacing: 0.04em;
          margin-bottom: 2px;
        }

        .schedule-pill-title {
          font-size: 12px;
          color: var(--ink-50, #F9FAFB);
          font-weight: 500;
          line-height: 1.3;
        }

        .schedule-pill-teacher {
          font-size: 11px;
          color: var(--emerald-400, #34D399);
          margin-top: 3px;
        }

        .schedule-empty {
          font-size: 11px;
          color: var(--ink-500, #6B7280);
          text-align: center;
          padding: 20px 0;
        }

        /* --- Media Queries for Responsiveness --- */

        /* Tablets & Small Desktops */
        @media (max-width: 1024px) {
          .schedule-table {
            /* Wraps to multi-row grid on medium screens */
            grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
            gap: 16px;
          }
          .schedule-page {
            padding: 24px;
          }
        }

        /* Mobile Devices */
        @media (max-width: 600px) {
          .schedule-table {
            /* Stacks all days vertically on mobile */
            grid-template-columns: 1fr;
            gap: 24px; 
          }
          .schedule-page {
            padding: 16px;
          }
          .schedule-day-head {
            font-size: 12px;
            padding: 10px;
            background: rgba(212, 146, 15, 0.12); /* Slightly more prominent on mobile */
          }
        }
      `}</style>

      <main className="schedule-page">
        <GeometricPattern opacity={0.04} />
        <h1 className="schedule-h1">Weekly Schedule</h1>
        <span className="schedule-sub">الجدول الأسبوعي</span>

        <div className="schedule-table">
          {WEEK_DAYS.map((day, di) => (
            <motion.div
              key={day}
              className="schedule-col"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: di * 0.06, type: 'spring', stiffness: 280, damping: 22 }}
            >
              <div className="schedule-day-head">{day.slice(0, 3)}</div>
              
              {byDay[day].length === 0 ? (
                <p className="schedule-empty">—</p>
              ) : (
                byDay[day].map((cls) => (
                  <motion.div
                    key={cls.id}
                    className="schedule-pill"
                    style={getPillColors(cls.subject)}
                    whileHover={{ scale: 1.02, x: 2 }}
                  >
                    <div className="schedule-pill-time">{cls.time}</div>
                    <div className="schedule-pill-title">{cls.title}</div>
                    <div className="schedule-pill-teacher">
                      {cls.teacher.split(' ').slice(-1)[0]}
                    </div>
                  </motion.div>
                ))
              )}
            </motion.div>
          ))}
        </div>
      </main>
    </>
  );
}