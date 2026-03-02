import { motion, useReducedMotion } from 'framer-motion';

export default function PageTransition({ children }) {
  const prefersReducedMotion = useReducedMotion();

  const transition = prefersReducedMotion
    ? { duration: 0.01 }
    : { type: 'spring', stiffness: 220, damping: 24, mass: 0.9 };

  const exitTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : { duration: 0.22, ease: 'easeInOut' };

  return (
    <motion.div
      className="relative"
      initial={{ opacity: 0, y: 18, scale: 0.985, rotate: -0.25, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, scale: 1, rotate: 0, filter: 'blur(0px)', transition }}
      exit={{ opacity: 0, y: -10, scale: 0.985, rotate: 0.25, filter: 'blur(8px)', transition: exitTransition }}
    >
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden
          initial={{ opacity: 0.75, x: '-120%' }}
          animate={{ opacity: 0, x: '120%' }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(120deg, transparent 0%, rgba(255, 255, 255, 0.55) 45%, transparent 80%)',
            mixBlendMode: 'overlay'
          }}
        />
      )}
      {children}
    </motion.div>
  );
}
