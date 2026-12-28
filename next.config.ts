import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

/** Lets a phone on the same network load the development server. */
function localNetworkAddresses(): string[] {
  return Object.values(networkInterfaces())
    .flatMap((addresses) => addresses ?? [])
    .filter(({ family, internal }) => family === "IPv4" && !internal)
    .map(({ address }) => address);
}

const nextConfig: NextConfig = {
  allowedDevOrigins: localNetworkAddresses(),
};

export default nextConfig;
