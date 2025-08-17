"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, X, Trash2 } from "lucide-react";
import { useRef } from "react";

export default function EditOrderPage() {
  const router = useRouter();
  const params = useParams();
  const orderId = params.id;
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [productSearch, setProductSearch] = useState("");
  const [productResults, setProductResults] = useState<any[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchTimeout = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    async function fetchOrder() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/orders/${orderId}`);
        const data = await res.json();
        if (!data.success) throw new Error(data.error || "Erro ao buscar pedido");
        setOrder(data.data);
      } catch (err: any) {
        setError(err.message || "Erro ao buscar pedido");
      } finally {
        setLoading(false);
      }
    }
    if (orderId) fetchOrder();
  }, [orderId]);

  // Buscar produtos do catálogo conforme digitação
  useEffect(() => {
    if (!productSearch) {
      setProductResults([]);
      return;
    }
    setSearchLoading(true);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products?name=${encodeURIComponent(productSearch)}&limit=10`);
        const data = await res.json();
        setProductResults(data.products || []);
      } catch {
        setProductResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 400);
    // eslint-disable-next-line
  }, [productSearch]);

  // Adicionar produto selecionado à lista de itens
  const handleAddProduct = () => {
    if (!selectedProduct) return;
    // Evitar duplicidade
    if (order.items.some((item: any) => item.product_id === selectedProduct.id)) return;
    setOrder((prev: any) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `new-${selectedProduct.id}-${Date.now()}`,
          product_id: selectedProduct.id,
          nome: selectedProduct.nome,
          quantidade: 1,
        },
      ],
    }));
    setProductSearch("");
    setSelectedProduct(null);
    setProductResults([]);
  };

  // Handlers para edição
  const handleItemChange = (idx: number, field: string, value: string) => {
    setOrder((prev: any) => ({
      ...prev,
      items: prev.items.map((item: any, i: number) =>
        i === idx ? { ...item, [field]: value } : item
      ),
    }));
  };
  const handleObsChange = (value: string) => {
    setOrder((prev: any) => ({ ...prev, observacoes: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: order.items.map((item: any) => ({
            id: item.id,
            quantidade: item.quantidade,
          })),
          observacoes: order.observacoes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Erro ao salvar pedido");
      router.push(`/orders/${orderId}`);
    } catch (err: any) {
      setError(err.message || "Erro ao salvar pedido");
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveProduct = (idx: number) => {
    setOrder((prev: any) => ({
      ...prev,
      items: prev.items.filter((_: any, i: number) => i !== idx),
    }));
  };

  if (loading) return <div className="p-8 text-center"><Loader2 className="animate-spin mx-auto" /> Carregando pedido...</div>;
  if (error) return <div className="p-8 text-center text-red-600">{error}</div>;
  if (!order) return <div className="p-8 text-center">Pedido não encontrado.</div>;

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Editar Pedido #{order.numero}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={e => { e.preventDefault(); handleSave(); }} className="space-y-6">
            <div>
              <label className="font-semibold">Adicionar Produto</label>
              <div className="flex gap-2 mt-2">
                <Input
                  placeholder="Buscar produto..."
                  value={productSearch}
                  onChange={e => {
                    setProductSearch(e.target.value);
                    setSelectedProduct(null);
                  }}
                  className="w-full"
                />
                <Button type="button" onClick={handleAddProduct} disabled={!selectedProduct}>Adicionar</Button>
              </div>
              {/* Lista de sugestões */}
              {productSearch && productResults.length > 0 && (
                <div className="border rounded bg-white shadow mt-1 max-h-40 overflow-y-auto z-10 relative">
                  {productResults.map(prod => (
                    <div
                      key={prod.id}
                      className={`px-3 py-2 cursor-pointer hover:bg-blue-100 ${selectedProduct && selectedProduct.id === prod.id ? "bg-blue-200" : ""}`}
                      onClick={() => setSelectedProduct(prod)}
                    >
                      {prod.nome} <span className="text-xs text-gray-500">({prod.codigo})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="font-semibold">Produtos</label>
              <div className="space-y-4 mt-2">
                {order.items.map((item: any, idx: number) => (
                  <div key={item.id} className="flex items-center gap-4">
                    <span className="w-48 font-medium">{item.produto_nome || item.nome || item.descricao} <span className="text-xs text-gray-500">{item.produto_codigo ? `(${item.produto_codigo})` : ''}</span></span>
                    <div className="flex items-center gap-1">
                      <Button type="button" variant="outline" size="icon" onClick={() => handleItemChange(idx, "quantidade", Math.max(1, Number(item.quantidade) - 1).toString())} title="Diminuir" disabled={Number(item.quantidade) <= 1}>
                        -
                      </Button>
                      <Input
                        type="number"
                        min={1}
                        value={item.quantidade}
                        onChange={e => handleItemChange(idx, "quantidade", e.target.value)}
                        className="w-16 text-center"
                      />
                      <Button type="button" variant="outline" size="icon" onClick={() => handleItemChange(idx, "quantidade", (Number(item.quantidade) + 1).toString())} title="Aumentar">
                        +
                      </Button>
                    </div>
                    <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveProduct(idx)} title="Remover">
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <label className="font-semibold">Observações</label>
              <Textarea
                value={order.observacoes || ""}
                onChange={e => handleObsChange(e.target.value)}
                className="w-full min-h-[80px]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => router.push(`/orders/${orderId}`)} disabled={saving}>Cancelar</Button>
              <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar alterações"}</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
} 