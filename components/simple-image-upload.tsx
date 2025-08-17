"use client"

import React, { useState, useRef, useEffect } from "react"

interface SimpleImageUploadProps {
  existingImages?: string[]
  onImagesChange: (images: File[]) => void
}

export const SimpleImageUpload: React.FC<SimpleImageUploadProps> = ({
  existingImages = [],
  onImagesChange,
}) => {
  const [previewUrls, setPreviewUrls] = useState<string[]>([])
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    const urls = selectedFiles.map((file) => URL.createObjectURL(file))
    setPreviewUrls(urls)
    onImagesChange(selectedFiles)

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [selectedFiles, onImagesChange])

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files) return
    const fileArray = Array.from(files)
    setSelectedFiles((prev) => [...prev, ...fileArray])
  }

  const handleClick = () => {
    inputRef.current?.click()
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleClick}
        className="border p-2 rounded bg-blue-100 hover:bg-blue-200"
      >
        Selecionar imagens
      </button>

      <input
        type="file"
        ref={inputRef}
        onChange={handleFileChange}
        accept="image/*"
        multiple
        hidden
      />

      <div className="flex flex-wrap gap-4 mt-4">
        {previewUrls.map((url, index) => (
          <div key={index} className="w-24 h-24 border rounded overflow-hidden">
            <img
              src={url}
              alt={`Imagem selecionada ${index + 1}`}
              className="w-full h-full object-cover"
            />
          </div>
        ))}

        {existingImages.map((url, index) => (
          <div key={`existing-${index}`} className="w-24 h-24 border rounded overflow-hidden">
            <img
              src={url}
              alt={`Imagem existente ${index + 1}`}
              className="w-full h-full object-cover opacity-50"
            />
          </div>
        ))}
      </div>
    </div>
  )
}
