import React from 'react';
import { motion } from 'framer-motion';
import { ANNOUNCEMENTS } from '../data/classData';

const TYPE_STYLES = {
  event:   { bg: 'rgba(212,146,15,0.12)', color: 'var(--gold-300)',    border: 'rgba(212,146,15,0.3)',   label: 'Event' },
  notice:  { bg: 'rgba(29,158,117,0.12)', color: 'var(--emerald-300)', border: 'rgba(29,158,117,0.25)',  label: 'Notice' },
  lecture: { bg: 'rgba(155,109,217,0.12)', color: '#c8a8f5',           border: 'rgba(155,109,217,0.3)',  label: 'Lecture' },
};

const styles = {
  panel: {
    background: 'rgba(13, 74, 53, 0.10)',
    border: '1px solid rgba(212,146,15,0.12)',
    borderRadius: 14,
    padding: '20px',
    height: 'fit-content',
  },
  heading: {
    fontSize: 13,
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    color: 'var(--gold-400)',
    marginBottom: 16,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  item: {
    padding: '14px 0',
    borderBottom: '1px solid rgba(212,146,15,0.07)',
  },
  itemLast: {
    padding: '14px 0 0',
  },
  badge: (type) => ({
    display: 'inline-block',
    fontSize: 10,
    padding: '2px 8px',
    borderRadius: 99,
    background: TYPE_STYLES[type].bg,
    color: TYPE_STYLES[type].color,
    border: `1px solid ${TYPE_STYLES[type].border}`,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    marginBottom: 6,
  }),
  title: {
    fontSize: 13.5,
    fontWeight: 500,
    color: 'var(--ink-50)',
    marginBottom: 2,
  },
  arabic: {
    fontFamily: 'var(--font-arabic)',
    fontSize: 13,
    color: 'var(--gold-200)',
    direction: 'rtl',
    display: 'block',
    marginBottom: 4,
    opacity: 0.7,
  },
  date: {
    fontSize: 11,
    color: 'var(--emerald-400)',
    marginBottom: 4,
    letterSpacing: '0.03em',
  },
  desc: {
    fontSize: 12.5,
    color: 'var(--ink-300)',
    lineHeight: 1.6,
  },
  dot: {
    width: 6, height: 6,
    borderRadius: '50%',
    background: 'var(--gold-400)',
    flexShrink: 0,
    marginTop: 1,
  },
};

export default function AnnouncementsPanel() {
  return (
    <motion.aside
      style={styles.panel}
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.2, type: 'spring', stiffness: 260, damping: 22 }}
    >
      <h2 style={styles.heading}>
        <span style={styles.dot} /> Announcements
      </h2>

      {ANNOUNCEMENTS.map((a, i) => (
        <div key={a.id} style={i < ANNOUNCEMENTS.length - 1 ? styles.item : styles.itemLast}>
          <span style={styles.badge(a.type)}>{TYPE_STYLES[a.type].label}</span>
          <div style={styles.title}>{a.title}</div>
          <span style={styles.arabic}>{a.arabic}</span>
          <div style={styles.date}>{a.date}</div>
          <p style={styles.desc}>{a.desc}</p>
        </div>
      ))}
    </motion.aside>
  );
}
