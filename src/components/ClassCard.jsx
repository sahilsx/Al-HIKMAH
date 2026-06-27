import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const LEVEL_COLORS = {
  'Beginner':     { bg: 'rgba(29,158,117,0.15)', text: 'var(--emerald-300)', border: 'rgba(29,158,117,0.3)' },
  'Intermediate': { bg: 'rgba(212,146,15,0.12)', text: 'var(--gold-300)',    border: 'rgba(212,146,15,0.3)' },
  'Advanced':     { bg: 'rgba(155,109,217,0.12)', text: '#c8a8f5',           border: 'rgba(155,109,217,0.3)' },
  'All Levels':   { bg: 'rgba(74,209,217,0.10)', text: '#7ed6db',            border: 'rgba(74,209,217,0.25)' },
};

function capacityColor(enrolled, capacity) {
  const pct = enrolled / capacity;
  if (pct >= 0.9) return 'var(--gold-400)';
  if (pct >= 0.7) return 'var(--emerald-400)';
  return 'var(--ink-300)';
}

const styles = {
  card: {
    background: 'rgba(13, 74, 53, 0.12)',
    border: '1px solid rgba(212,146,15,0.12)',
    borderRadius: 14,
    padding: '20px 22px',
    cursor: 'pointer',
    position: 'relative',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  topRow: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleGroup: { flex: 1 },
  title: {
    fontSize: 15.5,
    fontWeight: 700,
    color: 'var(--ink-50)',
    lineHeight: 1.3,
    marginBottom: 3,
  },
  arabic: {
    fontFamily: 'var(--font-arabic)',
    fontSize: 14,
    color: 'var(--gold-200)',
    direction: 'rtl',
    display: 'block',
    lineHeight: 1.6,
  },
  badge: (level) => ({
    flexShrink: 0,
    padding: '3px 10px',
    borderRadius: 20,
    fontSize: 11,
    fontWeight: 400,
    letterSpacing: '0.04em',
    background: LEVEL_COLORS[level]?.bg,
    color: LEVEL_COLORS[level]?.text,
    border: `1px solid ${LEVEL_COLORS[level]?.border}`,
    whiteSpace: 'nowrap',
  }),
  meta: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 14,
    fontSize: 12,
    color: 'var(--ink-300)',
  },
  metaItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
  },
  progress: {
    height: 3,
    background: 'rgba(255,255,255,0.08)',
    borderRadius: 99,
    overflow: 'hidden',
  },
  progressBar: (enrolled, capacity, accent) => ({
    height: '100%',
    width: `${(enrolled / capacity) * 100}%`,
    background: accent,
    borderRadius: 99,
    transition: 'width 0.6s ease',
  }),
  expandedContent: {
    borderTop: '1px solid rgba(212,146,15,0.10)',
    paddingTop: 12,
    fontSize: 13,
    color: 'var(--ink-100)',
    lineHeight: 1.65,
  },
  teacher: {
    fontSize: 12,
    color: 'var(--emerald-300)',
    marginTop: 8,
    fontStyle: 'italic',
  },
  leftAccent: (accent) => ({
    position: 'absolute',
    left: 0, top: 0, bottom: 0,
    width: 3,
    background: accent,
    borderRadius: '14px 0 0 14px',
    opacity: 0.7,
  }),
};

const card = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  show:   { opacity: 1, y: 0,  scale: 1, transition: { type: 'spring', stiffness: 300, damping: 24 } },
  exit:   { opacity: 0, y: -8, scale: 0.96, transition: { duration: 0.15 } },
};

export default function ClassCard({ cls }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.article
      layout
      variants={card}
      initial="hidden"
      animate="show"
      exit="exit"
      style={styles.card}
      onClick={() => setExpanded(!expanded)}
      whileHover={{ borderColor: 'rgba(212,146,15,0.3)', y: -2 }}
      whileTap={{ scale: 0.985 }}
      aria-expanded={expanded}
    >
      <div style={styles.leftAccent(cls.accent)} />

      <div style={styles.topRow}>
        <div style={styles.titleGroup}>
          <h3 style={styles.title}>{cls.title}</h3>
          <span style={styles.arabic}>{cls.arabic}</span>
        </div>
        <span style={styles.badge(cls.level)}>{cls.level}</span>
      </div>

      <div style={styles.meta}>
        <span style={styles.metaItem}>
          <span aria-hidden>◷</span> {cls.time} · {cls.duration}m
        </span>
        <span style={styles.metaItem}>
          <span aria-hidden>◈</span> {cls.room}
        </span>
        <span style={{ ...styles.metaItem, color: capacityColor(cls.enrolled, cls.capacity) }}>
          <span aria-hidden>◉</span> {cls.enrolled}/{cls.capacity}
        </span>
      </div>

      <div style={styles.progress}>
        <div style={styles.progressBar(cls.enrolled, cls.capacity, cls.accent)} />
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            style={styles.expandedContent}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
          >
            <p>{cls.description}</p>
            <p style={styles.teacher}>— {cls.teacher}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}
