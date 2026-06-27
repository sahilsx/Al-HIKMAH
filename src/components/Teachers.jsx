import React from 'react';
import { motion } from 'framer-motion';
import GeometricPattern from './GeometricPattern';
import { CLASSES } from '../data/classData';

const SCHOLARS = [
  { name: 'Qari Abdullah Hamid',    arabic: 'قاري عبدالله حامد',    title: 'Quran & Tafseer',        bio: 'Hafiz of the Quran with Ijazah in Ten Qira\'at. Over 20 years teaching Tajweed across three countries.',        initials: 'QA', color: '#3dbb80' },
  { name: 'Sheikh Yusuf Al-Rashid', arabic: 'الشيخ يوسف الرشيد',   title: 'Hadith Sciences',        bio: 'PhD in Islamic Studies from Madinah University. Specialist in Hadith authentication and Mustalah.',        initials: 'SY', color: '#4a90d9' },
  { name: 'Ustadha Fatima Zahra',   arabic: 'الأستاذة فاطمة زهراء', title: 'Classical Arabic',       bio: 'MA in Arabic Linguistics. Author of two works on Quranic morphology and classical poetry.',  initials: 'UF', color: '#e8ab28' },
  { name: 'Mufti Ibrahim Siddiqui', arabic: 'المفتي إبراهيم صديقي', title: 'Fiqh & Fatwa',           bio: 'Trained in both Hanafi and comparative fiqh. Serves on multiple Islamic finance advisory boards.',    initials: 'MI', color: '#9b6dd9' },
  { name: 'Sheikh Omar Al-Farooq',  arabic: 'الشيخ عمر الفاروق',   title: 'Aqeedah & Usool',        bio: 'Graduate of Al-Azhar University. Expert in classical theology and comparative Islamic thought.',    initials: 'SO', color: '#4ad9d9' },
  { name: 'Dr. Amina Al-Basri',     arabic: 'الدكتورة آمنة البصري', title: 'Seerah & Islamic History','bio': 'Author of three books on prophetic biography. Regularly lectures internationally on Seerah.', initials: 'DA', color: '#f5c84a' },
  { name: 'Hafiz Muhammad Tariq',   arabic: 'الحافظ محمد طارق',    title: 'Hifz Programme',         bio: 'Completed Hifz at age 14. Has taught the memorisation programme for 15 years with hundreds of graduates.', initials: 'HM', color: '#6dd0a0' },
];

function classesByTeacher(name) {
  return CLASSES.filter(c => c.teacher === name);
}

const styles = {
  page: {
    flex: 1,
    overflowY: 'auto',
    padding: '32px 36px',
    position: 'relative',
  },
  h1: { fontSize: 24, fontWeight: 700, color: 'var(--ink-50)', marginBottom: 6, letterSpacing: '-0.02em' },
  sub: { fontFamily: 'var(--font-arabic)', fontSize: 14, color: 'var(--gold-300)', direction: 'rtl', display: 'block', marginBottom: 28 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 },
  card: {
    background: 'rgba(13,74,53,0.12)',
    border: '1px solid rgba(212,146,15,0.12)',
    borderRadius: 14,
    padding: '20px 22px',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  top: { display: 'flex', alignItems: 'center', gap: 14 },
  avatar: (color) => ({
    width: 48, height: 48,
    borderRadius: '50%',
    background: `${color}22`,
    border: `2px solid ${color}55`,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 14, fontWeight: 700,
    color: color, flexShrink: 0,
  }),
  name: { fontSize: 15, fontWeight: 700, color: 'var(--ink-50)', lineHeight: 1.2 },
  arabic: { fontFamily: 'var(--font-arabic)', fontSize: 12, color: 'var(--gold-200)', direction: 'rtl', opacity: 0.7 },
  title: { fontSize: 11, color: 'var(--emerald-400)', letterSpacing: '0.06em', textTransform: 'uppercase', marginTop: 2 },
  bio: { fontSize: 13, color: 'var(--ink-300)', lineHeight: 1.65 },
  classes: { display: 'flex', flexWrap: 'wrap', gap: 5 },
  classBadge: (color) => ({
    fontSize: 10,
    padding: '2px 8px',
    borderRadius: 99,
    background: `${color}18`,
    color: color,
    border: `1px solid ${color}35`,
  }),
};

const card = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 280, damping: 22 } } };

export default function Teachers() {
  return (
    <main style={styles.page}>
      <GeometricPattern opacity={0.04} />
      <h1 style={styles.h1}>Our Scholars</h1>
      <span style={styles.sub}>علماؤنا</span>

      <motion.div style={styles.grid} variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }} initial="hidden" animate="show">
        {SCHOLARS.map((s) => {
          const teacherClasses = classesByTeacher(s.name);
          return (
            <motion.article key={s.name} style={styles.card} variants={card} whileHover={{ y: -3, borderColor: 'rgba(212,146,15,0.3)' }}>
              <div style={styles.top}>
                <div style={styles.avatar(s.color)}>{s.initials}</div>
                <div>
                  <div style={styles.name}>{s.name}</div>
                  <div style={styles.arabic}>{s.arabic}</div>
                  <div style={styles.title}>{s.title}</div>
                </div>
              </div>
              <p style={styles.bio}>{s.bio}</p>
              {teacherClasses.length > 0 && (
                <div style={styles.classes}>
                  {teacherClasses.map(c => (
                    <span key={c.id} style={styles.classBadge(s.color)}>{c.title}</span>
                  ))}
                </div>
              )}
            </motion.article>
          );
        })}
      </motion.div>
    </main>
  );
}
