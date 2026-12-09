"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export const LANDING_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
}

/**
 * Restrained single signature reveal:
 * - Desktop: opacity 0 -> 1, y 24 -> 0, blur(8px) -> blur(0px)
 * - Mobile (< 768px): drops blur filter for 2GB RAM Android performance
 * - prefers-reduced-motion: renders static without animation
 */
export default function Reveal({
  children,
  className = "",
  delay = 0,
  immediate = false,
}: RevealProps) {
  const prefersReduced = useReducedMotion();
  const [useBlur, setUseBlur] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setUseBlur(window.innerWidth >= 768);
    }
  }, []);

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  const initialState = useBlur
    ? { opacity: 0, y: 24, filter: "blur(8px)" }
    : { opacity: 0.99, y: 16 };

  const visibleState = useBlur
    ? { opacity: 1, y: 0, filter: "blur(0px)" }
    : { opacity: 1, y: 0 };

  if (immediate) {
    return (
      <motion.div
        initial={useBlur ? { opacity: 1, y: 14, filter: "blur(3px)" } : { opacity: 1, y: 10 }}
        animate={visibleState}
        transition={{ duration: 0.5, delay, ease: LANDING_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={initialState}
      whileInView={visibleState}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, delay, ease: LANDING_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
