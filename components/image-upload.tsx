"use client"

import type React from "react"
import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { X, Upload, Loader2, ImageIcon, Star } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"

interface UploadedFile {
  fileName: string
  originalName: string
  size: number
  type: string
  url: string
  path: string
}

interface ExistingImage {
  id: number;
  url: string;
  is_cover?: boolean;
}

interface ImageUploadProps {
  onFilesSelected: (files: File[]) => void
  maxFiles?: number
  existingImages?: ExistingImage[]
  onImageRemove?: (imageId: number) => void
  onSetCoverImage?: (imageId: number) => void
  productId?: number
}

export function ImageUpload({ 
  onFilesSelected, 
  maxFiles = 5, 
  existingImages = [], 
  onImageRemove, 
  onSetCoverImage,
  productId 
}: ImageUploadProps) {
  const { t } = useTranslation()
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [dragActive, setDragActive] = useState(false)
  const [previews, setPreviews] = useState<string[]>([])

  const showToast = (title: string, description: string, variant: "default" | "destructive" = "default") => {
    // Fallback simples para toast
    console.log(`${title}: ${description}`)
    alert(`${title}: ${description}`)
  }

  const handleFiles = useCallback(
    (files: FileList) => {
      if (files.length === 0) return

      // Verificar limite de arquivos
      if ((existingImages?.length || 0) + files.length > maxFiles) {
        showToast(t("limit_exceeded") || "Limite excedido", `${t("max_images") || "Máximo"} ${maxFiles} ${t("images_allowed") || "imagens permitidas"}`, "destructive")
        return
      }
      
      const fileArray = Array.from(files)
      
      // Criar previews
      const newPreviews = fileArray.map(file => URL.createObjectURL(file))
      setPreviews(prev => [...prev, ...newPreviews])
      
      onFilesSelected(fileArray)
    },
    [existingImages?.length, maxFiles, onFilesSelected, t],
  )

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setDragActive(false)

      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFiles(e.dataTransfer.files)
      }
    },
    [handleFiles],
  )

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
        handleFiles(e.target.files)
      }
    },
    [handleFiles],
  )

  const handleRemovePreview = (index: number) => {
    // Implementar se necessário para remover previews antes do upload
  }

  return (
    <div className="space-y-4">
      {/* Área de upload */}
      <Card
        className={`border-2 border-dashed transition-colors cursor-pointer ${
          dragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25"
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => !uploading && document.getElementById("file-input")?.click()}
      >
        <CardContent className="p-6">
          <div className="text-center">
            <div className="mx-auto h-12 w-12 text-muted-foreground mb-4 flex items-center justify-center">
              {uploading ? <Loader2 className="h-12 w-12 animate-spin" /> : <ImageIcon className="h-12 w-12" />}
            </div>

            {uploading ? (
              <div className="space-y-2">
                <p className="text-sm font-medium">{t("uploading") || "Fazendo upload..."}</p>
                <Progress value={uploadProgress} className="w-full" />
                <p className="text-xs text-muted-foreground">{uploadProgress}%</p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm font-medium">{t("clickOrDragImages")}</p>
                <p className="text-xs text-muted-foreground">PNG, JPG, WEBP {t("up_to") || "até"} 5MB</p>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-2"
                  onClick={(e) => {
                    e.stopPropagation()
                    document.getElementById("file-input")?.click()
                  }}
                  disabled={uploading}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  {t("select_files") || "Selecionar Arquivos"}
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Input oculto */}
      <input
        id="file-input"
        type="file"
        multiple
        accept="image/*"
        onChange={handleFileInput}
        className="hidden"
        disabled={uploading}
      />

      {/* Preview das imagens selecionadas */}
      {previews.length > 0 && (
        <div>
          <p className="text-sm font-medium mb-2">{t("selected_images") || "Imagens selecionadas:"}</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {previews.map((src, index) => (
              <div key={index} className="relative group">
                <div className="aspect-square rounded-lg overflow-hidden border bg-muted">
                  <img
                    src={src}
                    alt={`Preview ${index + 1}`}
                    className="w-full h-full object-cover"
                    onLoad={() => URL.revokeObjectURL(src)} // Limpar memória
                  />
                </div>
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => handleRemovePreview(index)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Preview das imagens existentes */}
      {existingImages && existingImages.length > 0 && (
        <div>
          <p className="text-sm font-medium mb-2">{t("product_images") || "Imagens do produto:"}</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {existingImages.map((image) => (
              <div key={image.id} className="relative group">
                <div className="aspect-square rounded-lg overflow-hidden border-2 bg-muted" style={{ borderColor: image.is_cover ? 'gold' : 'transparent' }}>
                  <img
                    src={image.url}
                    alt={t("product_image") || "Imagem do produto"}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute top-1 right-1 flex flex-col space-y-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => onImageRemove?.(image.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    size="icon"
                    className={`h-7 w-7 ${image.is_cover ? 'bg-yellow-400 hover:bg-yellow-500' : 'bg-gray-400 hover:bg-gray-500'}`}
                    onClick={() => onSetCoverImage?.(image.id)}
                  >
                    <Star className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Informações sobre limites */}
      <div className="text-xs text-muted-foreground">
        {t("max_images_per_product", { maxFiles }) || `Máximo de ${maxFiles} imagens por produto.`}
      </div>
    </div>
  )
}
