import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      // Imágenes de opciones de hasta 2 MB, más el resto del formulario.
      bodySizeLimit: "3mb",
    },
  },
};

export default nextConfig;
