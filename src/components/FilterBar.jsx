import React from 'react';
import { motion } from 'framer-motion';
import { DAYS, SUBJECTS } from '../data/classData';

const styles = {
  wrap: { marginBottom: 24 },
  label: {
    fontSize: 10,
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
    color: 'var(--emerald-400)',
    marginBottom: 8,
    display: 'block',
  },
  row: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
  },
  dayBtn: (active) => ({
    padding: '5px 14px',
    borderRadius: 99,
    fontSize: 12.5,
    fontWeight: active ? 500 : 400,
    cursor: 'pointer',
    background: active ? 'rgba(212,146,15,0.18)' : 'rgba(255,255,255,0.04)',
    color: active ? 'var(--gold-200)' : 'var(--ink-300)',
    border: active ? '1px solid rgba(212,146,15,0.4)' : '1px solid rgba(255,255,255,0.08)',
    transition: 'all 0.15s',
    letterSpacing: '0.01em',
  }),
  subjectBtn: (active) => ({
    padding: '6px 14px',
    borderRadius: 8,
    fontSize: 12.5,
    cursor: 'pointer',
    background: active ? 'rgba(20,92,63,0.5)' : 'rgba(255,255,255,0.03)',
    color: active ? 'var(--emerald-100)' : 'var(--ink-300)',
    border: active ? '1px solid rgba(61,187,128,0.35)' : '1px solid rgba(255,255,255,0.06)',
    transition: 'all 0.15s',
    display: 'flex',
    alignItems: 'center',
    gap: 5,
  }),
};

export default function FilterBar({ activeDay, activeSubject, onDay, onSubject }) {
  return (
    <div style={styles.wrap}>
      <span style={styles.label}>Filter by Day</span>
      <div style={styles.row} role="group" aria-label="Day filter">
        {DAYS.map((day) => (
          <motion.button
            key={day}
            style={styles.dayBtn(activeDay === day)}
            onClick={() => onDay(day)}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            aria-pressed={activeDay === day}
          >
            {day}
          </motion.button>
        ))}
      </div>

      <span style={styles.label}>Filter by Subject</span>
      <div style={styles.row} role="group" aria-label="Subject filter">
        {SUBJECTS.map((s) => (
          <motion.button
            key={s.id}
            style={styles.subjectBtn(activeSubject === s.id)}
            onClick={() => onSubject(s.id)}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            aria-pressed={activeSubject === s.id}
          >
            <span aria-hidden>{s.icon}</span> {s.label}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
