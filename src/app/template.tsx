"use client";

import { motion, AnimatePresence } from "framer-motion";
import { usePathname } from "next/navigation";

export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // The landing page pins sections with position:fixed; a transformed/filtered ancestor would break that.
  // It runs its own entrance choreography instead. Same for /problem-solution.
  if (pathname === "/" || pathname === "/problem-solution") return <>{children}</>;
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 10, filter: "blur(3px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        exit={{ opacity: 0, y: 6, filter: "blur(3px)" }}
        transition={{
          duration: 0.62,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="min-h-0 will-change-transform"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
