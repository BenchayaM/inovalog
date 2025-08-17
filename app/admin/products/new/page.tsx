"use client";

import { ProductForm } from "@/components/product-form";
import { useRouter } from "next/navigation";

export default function NewProductPage() {
  const router = useRouter();

  async function handleSubmit(data: any) {
    try {
      const formData = new FormData();
      // Adiciona todos os campos do produto
      Object.entries(data).forEach(([key, value]) => {
        if (key === 'imagens' && Array.isArray(value)) {
          // Adiciona cada imagem
          value.forEach((file: File) => {
            formData.append('imagens', file);
          });
        } else if (value !== undefined && value !== null) {
          formData.append(key, value);
        }
      });

      const res = await fetch("/api/products", {
        method: "POST",
        body: formData,
      });
      const result = await res.json();
      if (result.success) {
        router.push("/admin/products");
      } else {
        alert(result.message || "Erro ao salvar produto");
      }
    } catch (err) {
      alert("Erro ao conectar com o servidor");
    }
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-xl font-bold mb-4">Cadastro de Produto</h1>
      <ProductForm onSubmit={handleSubmit} />
    </div>
  );
}
