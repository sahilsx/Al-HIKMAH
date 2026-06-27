import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", arabic: "الرئيسية", icon: "⊞" },
  { id: "schedule", label: "Schedule", arabic: "الجدول", icon: "◷" },
  { id: "teachers", label: "Scholars", arabic: "العلماء", icon: "◉" },
  { id: "library", label: "Library", arabic: "المكتبة", icon: "◫" },
  { id: "announcements", label: "Notices", arabic: "الإعلانات", icon: "◈" },
];

export default function Sidebar({

  active,

  onNav,

  isOpen,

  isMobile,

}) {


  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 768;
    };

    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const styles = {
    sidebar: {

  width: 220,

  height: "100vh",

  background: "var(--emerald-950)",

  borderRight: "1px solid rgba(212,146,15,0.15)",

  display: "flex",

  flexDirection: "column",

  position: "fixed",

  left: 0,

  top: 0,

  zIndex: 1001,

  transition: "transform .3s ease",

  transform: isMobile

    ? (isOpen ? "translateX(0)" : "translateX(-100%)")

    : "translateX(0)",

  boxShadow: isMobile

    ? "4px 0 20px rgba(0,0,0,.25)"

    : "none",

},


    logo: {
      padding: "28px 20px 24px",
      borderBottom: "1px solid rgba(212,146,15,0.12)",
    },

    logoArabic: {
      fontFamily: "var(--font-arabic)",
      fontSize: 22,
      color: "var(--gold-300)",
      direction: "rtl",
      lineHeight: 1.4,
      display: "block",
    },

    logoEn: {
      fontSize: 11,
      letterSpacing: "0.18em",
      textTransform: "uppercase",
      color: "var(--emerald-400)",
      marginTop: 4,
      display: "block",
    },

    nav: {
      flex: 1,
      padding: "16px 12px",
      overflowY: "auto",
    },

    navItem: (active) => ({
      display: "flex",
      alignItems: "center",
      gap: 10,
      padding: "10px 12px",
      borderRadius: 8,
      marginBottom: 2,
      cursor: "pointer",
      transition: ".2s",
      background: active
        ? "rgba(212,146,15,0.12)"
        : "transparent",
      border: active
        ? "1px solid rgba(212,146,15,0.25)"
        : "1px solid transparent",
      color: active
        ? "var(--gold-300)"
        : "var(--ink-300)",
      position: "relative",
      overflow: "hidden",
      width: "100%",
      textAlign: "left",
    }),

    navIcon: {
      width: 20,
      textAlign: "center",
      fontSize: 16,
      flexShrink: 0,
    },

    navLabel: {
      fontSize: 13.5,
      fontWeight: 400,
    },

    navArabic: {
      marginLeft: "auto",
      fontFamily: "var(--font-arabic)",
      fontSize: 11,
      opacity: .6,
    },

    divider: {
      height: 1,
      background: "rgba(212,146,15,.08)",
      margin: "12px 0",
    },

    footer: {
      padding: 18,
      borderTop: "1px solid rgba(212,146,15,.12)",
    },

    footerText: {
      textAlign: "center",
      fontFamily: "var(--font-arabic)",
      fontSize: 11,
      color: "var(--emerald-400)",
    },
  };

  return (
    <>
      {/* Mobile Toggle */}

      <aside style={styles.sidebar}>
        <div style={styles.logo}>
          <span style={styles.logoArabic}>دار العلوم</span>
          <span style={styles.logoEn}>Al-Hikmah Darsgah</span>
        </div>

        <nav style={styles.nav}>
          {NAV_ITEMS.map((item) => (
            <motion.button
              key={item.id}
              style={styles.navItem(active === item.id)}
              whileHover={{ x: 3 }}
              whileTap={{ scale: .97 }}
              onClick={() => {
                onNav(item.id);
              }}
            >
              {active === item.id && (
                <motion.div
                  layoutId="indicator"
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: 3,
                    background: "var(--gold-400)",
                  }}
                />
              )}

              <span style={styles.navIcon}>
                {item.icon}
              </span>

              <span style={styles.navLabel}>
                {item.label}
              </span>

              <span style={styles.navArabic}>
                {item.arabic}
              </span>
            </motion.button>
          ))}

          <div style={styles.divider} />

         
        </nav>

        <div style={styles.footer}>
          <p style={styles.footerText}>
            بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
          </p>
        </div>
      </aside>
    </>
);
}