"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Product } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Eye, Trash2, PenTool, Loader2, ImageIcon, X } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useTranslation } from "@/lib/TranslationProvider";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Search } from "lucide-react";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
} from "@/components/ui/pagination";
import { ImageUpload } from "@/components/image-upload";

interface ProductWithExtras extends Product {
  estoque_atual?: number;
  preco_base?: number;
  categoria_nome?: string;
  grupo_nome?: string;
}

interface Category { id: number; nome: string; }
interface Group { id: number; nome: string; categoria_id: number; }
interface Subgroup { id: number; nome: string; grupo_id: number; }

export default function ProductsList() {
  const [products, setProducts] = useState<ProductWithExtras[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { t } = useTranslation();
  const [categories, setCategories] = useState<Category[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [subgroups, setSubgroups] = useState<Subgroup[]>([]);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string>("all");
  const [groupId, setGroupId] = useState<string>("all");
  const [subgroupId, setSubgroupId] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [imageEditProduct, setImageEditProduct] = useState<ProductWithExtras | null>(null);
  const [imageEditImages, setImageEditImages] = useState<string[]>([]);

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/products");
        const data = await res.json();
        if (data.products) {
          setProducts(data.products);
          setTotal(data.total || 0);
        } else {
          setError(data.message || "Erro ao buscar produtos");
        }
      } catch (err) {
        setError("Erro ao conectar ao servidor");
      } finally {
        setLoading(false);
      }
    }
    fetchProducts();
  }, []);

  useEffect(() => {
    fetch("/api/product-categories")
      .then((res) => res.json())
      .then((data) => setCategories(data.data || []));
  }, []);

  useEffect(() => {
    if (categoryId && categoryId !== "all") {
      fetch(`/api/product-groups?categoria_id=${categoryId}`)
        .then((res) => res.json())
        .then((data) => setGroups(data.data || []));
    } else {
      setGroups([]);
      setGroupId("all");
    }
    setSubgroups([]);
    setSubgroupId("all");
  }, [categoryId]);

  useEffect(() => {
    if (groupId && groupId !== "all") {
      fetch(`/api/product-subgroups?grupo_id=${groupId}`)
        .then((res) => res.json())
        .then((data) => setSubgroups(data.data || []));
    } else {
      setSubgroups([]);
      setSubgroupId("all");
    }
  }, [groupId]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.append("name", search);
    if (categoryId && categoryId !== "all") params.append("categoryId", categoryId);
    if (groupId && groupId !== "all") params.append("groupId", groupId);
    if (subgroupId && subgroupId !== "all") params.append("subgroupId", subgroupId);
    params.append("page", String(page));
    params.append("limit", String(limit));
    fetch(`/api/products?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        setProducts(data.products || []);
        setTotal(data.total || 0);
      })
      .catch((err) => {
        setError("Erro ao buscar produtos");
      });
  }, [search, categoryId, groupId, subgroupId, page, limit]);

  function capitalizeWords(str: string) {
    return str.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  // Função para deletar produto
  async function handleDeleteProduct(id: number) {
    if (!confirm('Tem certeza que deseja excluir este produto?')) return;
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setProducts((prev) => prev.filter((p) => p.id !== id));
      } else {
        alert(data.message || 'Erro ao excluir produto');
      }
    } catch (err) {
      alert('Erro ao conectar ao servidor');
    }
  }

  return (
    <div className="p-3 max-w-[98vw] xl:max-w-7xl mx-auto">
      <h1 className="text-xl font-bold mb-3">{t("products_listed") || "Produtos Cadastrados"}</h1>
      {/* Barra de busca rápida */}
      <div className="flex flex-col md:flex-row gap-2 mb-4 items-center justify-between">
        <div className="flex flex-1 gap-2 items-center">
          <div className="relative w-full md:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={capitalizeWords(t("search_products") || "Buscar Produto")}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder={capitalizeWords(t("all_categories") || "Todas as Categorias")}/>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{capitalizeWords(t("all_categories") || "Todas as Categorias")}</SelectItem>
              {categories.map(cat => (
                <SelectItem key={cat.id} value={String(cat.id)}>{cat.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={groupId} onValueChange={setGroupId} disabled={!groups.length}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder={capitalizeWords(t("all_groups") || "Todos os Grupos")}/>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{capitalizeWords(t("all_groups") || "Todos os Grupos")}</SelectItem>
              {groups.map(grp => (
                <SelectItem key={grp.id} value={String(grp.id)}>{grp.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={subgroupId} onValueChange={setSubgroupId} disabled={!subgroups.length}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder={capitalizeWords(t("all_subgroups") || "Todos os Subgrupos")}/>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{capitalizeWords(t("all_subgroups") || "Todos os Subgrupos")}</SelectItem>
              {subgroups.map(sub => (
                <SelectItem key={sub.id} value={String(sub.id)}>{sub.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2 self-end md:self-auto">
          <span className="text-sm text-muted-foreground">{t("items_per_page") || "Itens por página"}:</span>
          <Select value={String(limit)} onValueChange={v => { setLimit(Number(v)); setPage(1); }}>
            <SelectTrigger className="w-[100px]">
              <SelectValue placeholder="Limite" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="30">30</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="100">100</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {/* Controles de paginação */}
      <div className="flex items-center justify-between mb-2 text-sm">
        <span>
          {total > 0 ? `Exibindo ${products.length} de ${total} produtos` : ""}
        </span>
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                onClick={e => { e.preventDefault(); if (page > 1) setPage(page - 1); }}
                aria-disabled={page === 1}
                label={capitalizeWords(t("previous") || "Anterior")}
              />
            </PaginationItem>
            {Array.from({ length: Math.ceil(total / limit) }, (_, i) => i + 1).map(p => (
              <PaginationItem key={p}>
                <PaginationLink
                  href="#"
                  isActive={p === page}
                  onClick={e => { e.preventDefault(); setPage(p); }}
                >
                  {p}
                </PaginationLink>
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext
                href="#"
                onClick={e => { e.preventDefault(); if (page < Math.ceil(total / limit)) setPage(page + 1); }}
                aria-disabled={page === Math.ceil(total / limit)}
                label={capitalizeWords(t("next") || "Próximo")}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
      {loading ? (
        <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="animate-spin" size={20}/> {t("loading") || "Carregando..."}</div>
      ) : error ? (
        <div className="text-red-500">{error}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full border text-sm whitespace-nowrap">
            <thead>
              <tr className="bg-muted">
                <th className="px-2 py-1 border">{t("id") || "ID"}</th>
                <th className="px-2 py-1 border">{t("code") || "Código"}</th>
                <th className="px-2 py-1 border">{t("description") || "Descrição"}</th>
                <th className="px-2 py-1 border">{t("category") || "Categoria"}</th>
                <th className="px-2 py-1 border">{t("group") || "Grupo"}</th>
                <th className="px-2 py-1 border">{t("stock") || "Estoque"}</th>
                <th className="px-2 py-1 border">{t("sale_price") || "Valor de Venda"}</th>
                <th className="px-2 py-1 border">{t("actions") || "Ações"}</th>
              </tr>
            </thead>
            <tbody>
              {products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-3">{t("no_products_found") || "Nenhum produto cadastrado."}</td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.id} className="border-b hover:bg-accent/30">
                    <td className="px-2 py-1 border text-center">{product.id}</td>
                    <td className="px-2 py-1 border">{product.codigo}</td>
                    <td className="px-2 py-1 border">{product.nome}</td>
                    <td className="px-2 py-1 border">{product.categoria_nome ?? '-'}</td>
                    <td className="px-2 py-1 border">{product.grupo_nome ?? '-'}</td>
                    <td className="px-2 py-1 border text-center">{product.estoque_atual ?? "-"}</td>
                    <td className="px-2 py-1 border text-right">{product.preco_base !== undefined ? product.preco_base.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "-"}</td>
                    <td className="px-2 py-1 border text-center flex items-center justify-center gap-1">
                      <Link href={`/admin/products/${product.id}/edit`}>
                        <Button size="icon" variant="ghost" title="Editar">
                          <PenTool className="w-4 h-4" />
                        </Button>
                      </Link>
                      <Switch
                        checked={product.ativo}
                        aria-label={product.ativo ? "Desativar" : "Ativar"}
                        className="data-[state=checked]:bg-green-500 data-[state=unchecked]:bg-gray-300"
                        // onCheckedChange={...}
                        title={product.ativo ? "Desativar" : "Ativar"}
                      />
                      <Link href={`/admin/products/${product.id}`}>
                        <Button size="icon" variant="ghost" title="Visualizar">
                          <Eye size={18} />
                        </Button>
                      </Link>
                      <Button size="icon" variant="ghost" title="Imagens" onClick={() => { setImageEditProduct(product); setImageEditImages(product.images || []); }}>
                        <ImageIcon className="w-4 h-4" />
                      </Button>
                      <Button size="icon" variant="ghost" title="Excluir" onClick={() => handleDeleteProduct(product.id)}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
      {imageEditProduct && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-lg w-full relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-black"
              onClick={() => setImageEditProduct(null)}
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="font-semibold mb-2">{t("product_images")}: {imageEditProduct.nome}</h2>
            <ImageUpload
              existingImages={imageEditImages}
              productId={imageEditProduct.id}
              onFilesUploaded={async () => {
                // Recarregar imagens após upload
                const res = await fetch(`/api/products/${imageEditProduct.id}`);
                const data = await res.json();
                setImageEditImages(data.product.images || []);
              }}
              onImageRemove={async () => {
                // Recarregar imagens após remoção
                const res = await fetch(`/api/products/${imageEditProduct.id}`);
                const data = await res.json();
                setImageEditImages(data.product.images || []);
              }}
              maxFiles={5}
            />
          </div>
        </div>
      )}
    </div>
  );
}
