import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: [
    "**.run.app",
    "*.run.app",
    "ais-dev-jcc4j32z75qhwehcys6mhf-29688912369.europe-west3.run.app",
    "ais-pre-jcc4j32z75qhwehcys6mhf-29688912369.europe-west3.run.app",
  ],
};

export default nextConfig;
