"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ProductForm } from "@/components/product-form";
import { useToast } from "@/hooks/use-toast";

interface ProductImage {
  id: number;
  url: string;
  is_cover: boolean;
}

export default function EditProductPage() {
  const { id } = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const [product, setProduct] = useState<any | null>(null);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

  const fetchProduct = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/products/${id}`);
      const data = await res.json();
      if (data.success && data.product) {
        console.log("Produto carregado:", data.product);
        setProduct(data.product);
        // Por enquanto, vamos usar um array vazio de imagens para evitar problemas
        setImages([]);
      } else {
        toast({ title: "Erro", description: data.message, variant: "destructive" });
      }
    } catch (error) {
      console.error("Erro ao carregar produto:", error);
      toast({ title: "Erro de Conexão", description: "Não foi possível buscar os dados do produto.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(`/api/products/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.product) {
          setProduct(data.product);
        } else {
          toast({
            title: "Erro",
            description: data.message,
            variant: "destructive",
          });
        }
      })
      .catch(() => {
        toast({
          title: "Erro de Conexão",
          description: "Não foi possível buscar os dados do produto.",
          variant: "destructive",
        });
      })
      .finally(() => setLoading(false));
  }, [id]);

  async function handleImageDelete(imageId: number) {
    try {
      const res = await fetch(`/api/products/${id}/images/${imageId}`, {
        method: "DELETE",
      });
      const result = await res.json();
      if (result.success) {
        toast({ title: "Sucesso", description: "Imagem removida." });
        setProduct((prev: any) => ({
          ...prev,
          images: prev.images.filter((img: any) => img.id !== imageId),
        }));
      } else {
        toast({
          title: "Erro",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Falha ao remover imagem.",
        variant: "destructive",
      });
    }
  }

  async function handleSetCoverImage(imageId: number) {
    try {
      const res = await fetch(`/api/products/${id}/images/${imageId}/set-cover`, {
        method: "POST",
      });
      const result = await res.json();
      if (result.success) {
        toast({ title: "Sucesso", description: "Imagem de capa definida." });
        setProduct((prev: any) => ({
          ...prev,
          imagem_url: result.newCoverUrl,
          images: prev.images.map((img: any) => ({
            ...img,
            is_cover: img.id === imageId,
          })),
        }));
      } else {
        toast({
          title: "Erro",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Falha ao definir imagem de capa.",
        variant: "destructive",
      });
    }
  }

  async function handleSubmit(formData: any, newImageFiles: File[]) {
    setSaving(true);
    
    const data = new FormData();
    
    // Adiciona os campos do formulário ao FormData
    for (const key in formData) {
      if (formData[key] !== null && formData[key] !== undefined) {
        data.append(key, formData[key]);
      }
    }

    // Adiciona os novos arquivos de imagem
    newImageFiles.forEach((file) => {
      data.append("imagens", file);
    });

    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "PUT",
        body: data,
      });

      const result = await res.json();

      if (result.success) {
        toast({ title: "Sucesso", description: "Produto atualizado com sucesso!" });
        router.back();
      } else {
        toast({ title: "Erro ao Salvar", description: result.message || "Ocorreu um erro.", variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Erro de Conexão", description: "Não foi possível salvar o produto.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="p-6">Carregando...</div>;

  return (
    <div className="p-6 space-y-4 max-w-4xl mx-auto">
      <h1 className="text-xl font-bold">Editar Produto</h1>
      {product && (
        <ProductForm
          initialData={product}
          isEdit={true}
          onSubmit={handleSubmit}
          onCancel={() => router.back()}
          loading={loading}
          saving={saving}
          existingImages={product.images || []}
          onImageDelete={handleImageDelete}
          onSetCoverImage={handleSetCoverImage}
        />
      )}
    </div>
  );
} 