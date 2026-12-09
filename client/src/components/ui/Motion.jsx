import { motion, useInView, useMotionValue, useSpring, useTransform } from 'motion/react';
import { useEffect, useRef } from 'react';

export const easeOut = [0.22, 1, 0.36, 1];
export const easeIn = [0.4, 0, 1, 1];

export function FadeIn({ children, delay = 0, y = 8, className, ...props }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: easeOut, delay }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function Stagger({ children, className, stagger = 0.04 }) {
  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: stagger } } }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 8 },
        show: { opacity: 1, y: 0, transition: { duration: 0.32, ease: easeOut } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function CountUp({ value, format, className }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-20px' });
  const motionValue = useMotionValue(0);
  const spring = useSpring(motionValue, { stiffness: 90, damping: 24 });
  const rounded = useTransform(spring, (v) => (format ? format(v) : Math.round(v).toLocaleString()));
  const textRef = useRef(null);

  useEffect(() => {
    if (inView) motionValue.set(Number(value) || 0);
  }, [inView, value, motionValue]);

  useEffect(() => {
    const unsub = rounded.on('change', (v) => { if (textRef.current) textRef.current.textContent = v; });
    return unsub;
  }, [rounded]);

  // set initial
  useEffect(() => { if (textRef.current) textRef.current.textContent = format ? format(0) : '0'; }, [format]);

  return <span ref={(n) => { ref.current = n; textRef.current = n; }} className={className} />;
}
