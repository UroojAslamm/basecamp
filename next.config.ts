import type { NextConfig } from "next";

// The deploy workflow sets this to build a self-contained server for the VM.
// Local builds stay unchanged, so `npm run build && npm start` keeps working.
const standalone = process.env.BASECAMP_STANDALONE === "1";

const nextConfig: NextConfig = standalone
  ? {
      output: "standalone",
      // Image optimization needs a native library built for the server's CPU.
      // Skipping it lets one bundle run on both Arm and x86 VMs.
      images: { unoptimized: true },
    }
  : {};

export default nextConfig;
