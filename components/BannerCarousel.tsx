"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ChevronLeft, ChevronRight, Play, Pause } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"

interface BannerItem {
  id: number
  title: string
  description: string
  image: string
  link?: string
  buttonText?: string
  backgroundColor?: string
  textColor?: string
}

interface BannerCarouselProps {
  banners: BannerItem[]
  autoPlay?: boolean
  interval?: number
  showControls?: boolean
  showIndicators?: boolean
  className?: string
}

export default function BannerCarousel({
  banners,
  autoPlay = true,
  interval = 5000,
  showControls = true,
  showIndicators = true,
  className = ""
}: BannerCarouselProps) {
  const { t } = useTranslation()
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(autoPlay)

  // Função para ir para o próximo banner
  const nextBanner = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % banners.length)
  }, [banners.length])

  // Função para ir para o banner anterior
  const prevBanner = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + banners.length) % banners.length)
  }, [banners.length])

  // Função para ir para um banner específico
  const goToBanner = useCallback((index: number) => {
    setCurrentIndex(index)
  }, [])

  // Função para alternar play/pause
  const togglePlayPause = useCallback(() => {
    setIsPlaying((prev) => !prev)
  }, [])

  // Auto-play effect
  useEffect(() => {
    if (!isPlaying || !autoPlay) return

    const timer = setInterval(() => {
      nextBanner()
    }, interval)

    return () => clearInterval(timer)
  }, [isPlaying, autoPlay, interval, nextBanner])

  // Pausar auto-play quando o mouse está sobre o banner
  const handleMouseEnter = useCallback(() => {
    if (autoPlay) setIsPlaying(false)
  }, [autoPlay])

  const handleMouseLeave = useCallback(() => {
    if (autoPlay) setIsPlaying(true)
  }, [autoPlay])

  if (!banners || banners.length === 0) {
    return null
  }

  const currentBanner = banners[currentIndex]

  return (
    <div 
      className={`relative overflow-hidden rounded-lg ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Banner Principal */}
      <Card className="border-0 shadow-none">
        <CardContent className="p-0">
          <div 
            className="relative h-64 md:h-80 lg:h-96 bg-cover bg-center bg-no-repeat transition-all duration-500 ease-in-out"
            style={{
              backgroundImage: `url(${currentBanner.image})`,
              backgroundColor: currentBanner.backgroundColor || 'var(--background)'
            }}
          >
            {/* Overlay gradiente para melhor legibilidade do texto */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent" />
            
            {/* Conteúdo do banner */}
            <div className="relative h-full flex items-center p-6 md:p-8 lg:p-12">
              <div className="max-w-md space-y-4">
                <h2 
                  className="text-2xl md:text-3xl lg:text-4xl font-bold leading-tight"
                  style={{ color: currentBanner.textColor || 'white' }}
                >
                  {currentBanner.title}
                </h2>
                <p 
                  className="text-sm md:text-base lg:text-lg opacity-90"
                  style={{ color: currentBanner.textColor || 'white' }}
                >
                  {currentBanner.description}
                </p>
                {currentBanner.buttonText && currentBanner.link && (
                  <Button 
                    asChild
                    size="lg"
                    className="mt-4"
                  >
                    <a href={currentBanner.link}>
                      {currentBanner.buttonText}
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Controles de navegação */}
      {showControls && banners.length > 1 && (
        <>
          {/* Botão Anterior */}
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/30 text-white backdrop-blur-sm"
            onClick={prevBanner}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          {/* Botão Próximo */}
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/30 text-white backdrop-blur-sm"
            onClick={nextBanner}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>

          {/* Botão Play/Pause */}
          {autoPlay && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 text-white backdrop-blur-sm"
              onClick={togglePlayPause}
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </Button>
          )}
        </>
      )}

      {/* Indicadores */}
      {showIndicators && banners.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-2">
          {banners.map((_, index) => (
            <button
              key={index}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                index === currentIndex 
                  ? 'bg-white scale-125' 
                  : 'bg-white/50 hover:bg-white/75'
              }`}
              onClick={() => goToBanner(index)}
              aria-label={`Go to banner ${index + 1}`}
            />
          ))}
        </div>
      )}

      {/* Contador de banners */}
      {banners.length > 1 && (
        <div className="absolute top-4 left-4 bg-black/20 text-white text-xs px-2 py-1 rounded backdrop-blur-sm">
          {currentIndex + 1} / {banners.length}
        </div>
      )}
    </div>
  )
}
