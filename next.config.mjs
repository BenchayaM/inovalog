/** @type {import('next').NextConfig} */
const nextConfig = {
  // Configurações de cache e performance
  experimental: {
    // Otimizar cache
    optimizeCss: true,
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons'],
  },
  
  // Configurações de imagens
  images: {
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30, // 30 dias
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  
  // Configurações de build
  compress: true,
  
  // Configurações de cache
  onDemandEntries: {
    maxInactiveAge: 25 * 1000, // 25 segundos
    pagesBufferLength: 2,
  },
  
  // Configurações de webpack
  webpack: (config, { dev, isServer }) => {
    return config;
  },
};

export default nextConfig;
