import React from 'react';
import { motion } from 'framer-motion';
import { STATS } from '../data/classData';

const container = { 
  hidden: {}, 
  show: { transition: { staggerChildren: 0.08 } } 
};

const item = { 
  hidden: { opacity: 0, y: 12 }, 
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 280, damping: 22 } } 
};

export default function StatsBar() {
  return (
    <>
      <style>{`
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
          margin-bottom: 28px;
        }

        .stats-card {
          background: rgba(20, 92, 63, 0.18);
          border: 1px solid rgba(212, 146, 15, 0.15);
          border-radius: 12px;
          padding: 18px 20px;
          position: relative;
          overflow: hidden;
        }

        .stats-value {
          font-size: 30px;
          font-weight: 700;
          color: var(--gold-300, #FCD34D);
          line-height: 1;
          letter-spacing: -0.02em;
        }

        .stats-label {
          font-size: 12px;
          color: var(--emerald-300, #6EE7B7);
          margin-top: 4px;
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }

        .stats-arabic {
          font-family: var(--font-arabic, sans-serif);
          font-size: 13px;
          color: rgba(212, 146, 15, 0.45);
          direction: rtl;
          display: block;
          margin-top: 2px;
        }

        .stats-accent {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 2px;
          background: linear-gradient(90deg, transparent, rgba(212, 146, 15, 0.4), transparent);
        }

        /* --- Media Queries for Responsiveness --- */
        
        /* Tablets & Small Desktops */
        @media (max-width: 960px) {
          .stats-grid {
            grid-template-columns: repeat(2, 1fr); /* Snaps to a 2x2 grid */
          }
        }

        /* Mobile Devices */
        @media (max-width: 480px) {
          .stats-grid {
            gap: 12px; /* Slightly tighter spacing */
          }
          .stats-card {
            padding: 16px 12px;
          }
          .stats-value {
            font-size: 24px; /* Scale down the big number */
          }
          .stats-label {
            font-size: 11px;
          }
        }
      `}</style>

      <motion.div 
        className="stats-grid" 
        variants={container} 
        initial="hidden" 
        animate="show"
      >
        {STATS.map((s) => (
          <motion.div 
            key={s.label} 
            className="stats-card" 
            variants={item} 
            whileHover={{ y: -2, borderColor: 'rgba(212,146,15,0.35)' }}
          >
            <div className="stats-value">{s.value}</div>
            <div className="stats-label">{s.label}</div>
            <span className="stats-arabic">{s.arabic}</span>
            <div className="stats-accent" />
          </motion.div>
        ))}
      </motion.div>
    </>
  );
}