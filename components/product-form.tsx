"use client";

import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/lib/TranslationProvider";
import { ImageUpload } from "@/components/image-upload";

export interface ProductFormData {
  id?: number;
  nome: string;
  codigo: string;
  descricao?: string;
  categoria_id?: number | null;
  grupo_id?: number | null;
  subgrupo_id?: number | null;
  supplier_id?: number | null;
  unidade?: string;
  preco_base?: number;
  preco_aquisicao?: number;
  moeda?: string;
  peso_unitario?: number;
  dimensoes?: string;
  cbm_unitario?: number;
  estoque_minimo?: number;
  estoque_atual?: number;
  ncm?: string;
  codigo_barras?: string;
  marca?: string;
  modelo?: string;
  origem?: string;
  comprimento?: number;
  largura?: number;
  altura?: number;
  ativo?: boolean;
  descricao_ncm?: string;
  ex_tarifario?: string;
  espessura_mm?: number | string;
  imagens?: File[];
}

interface ProductFormProps {
  initialData?: Partial<ProductFormData>;
  isEdit?: boolean;
  onSubmit: (data: ProductFormData, files: File[]) => void;
  onCancel?: () => void;
  loading?: boolean;
  saving?: boolean;
  existingImages?: { id: number; url: string }[];
  onImageDelete?: (imageId: number) => Promise<void>;
  onSetCoverImage?: (imageId: number) => Promise<void>;
}

const defaultInitialData: ProductFormData = {
  nome: "",
  codigo: "",
  descricao: "",
  categoria_id: null,
  grupo_id: null,
  subgrupo_id: null,
  supplier_id: null,
  unidade: "UN",
  preco_base: 0,
  preco_aquisicao: 0,
  moeda: "USD",
  peso_unitario: 0,
  dimensoes: "",
  cbm_unitario: 0,
  estoque_minimo: 0,
  estoque_atual: 0,
  ncm: "",
  codigo_barras: "",
  marca: "",
  modelo: "",
  origem: "Nacional",
  comprimento: 0,
  largura: 0,
  altura: 0,
  ativo: true,
  descricao_ncm: "",
  ex_tarifario: "",
  espessura_mm: "",
};

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-lg font-semibold mb-4 col-span-full">{children}</h3>;
}

export function ProductForm({
  initialData,
  isEdit,
  onSubmit,
  onCancel,
  loading,
  saving,
  existingImages = [],
  onImageDelete,
  onSetCoverImage
}: ProductFormProps) {
  const { t } = useTranslation();
  const [form, setForm] = useState<ProductFormData>({ ...defaultInitialData, ...initialData });

  // Efeito para resetar o formulário quando o modal é reaberto com novos dados
  useEffect(() => {
    if (initialData) {
      const convertedData = { ...defaultInitialData, ...initialData };
      
      // Converter campos numéricos
      const numericFields = ['preco_base', 'preco_aquisicao', 'peso_unitario', 'comprimento', 'largura', 'altura', 'cbm_unitario', 'estoque_minimo', 'estoque_atual', 'espessura_mm'];
      numericFields.forEach(field => {
        if (convertedData[field] !== null && convertedData[field] !== undefined) {
          convertedData[field] = Number(convertedData[field]);
        }
      });
      
      // Converter campos booleanos
      if (convertedData.ativo !== null && convertedData.ativo !== undefined) {
        convertedData.ativo = Boolean(convertedData.ativo);
      }
      
      // Garantir que o código seja sempre preenchido para novos produtos
      if (!isEdit && !convertedData.codigo) {
        // Se não for edição e não tiver código, buscar automaticamente
        fetch('/api/products/next-code')
          .then(response => response.json())
          .then(data => {
            if (data.success) {
              convertedData.codigo = data.nextCode;
              setForm(convertedData);
            }
          })
          .catch(error => {
            console.error('Erro ao gerar código:', error);
            setForm(convertedData);
          });
      } else {
        setForm(convertedData);
      }
    }
  }, [initialData, isEdit]);

  // Estados para selects dinâmicos
  const [categorias, setCategorias] = useState<any[]>([]);
  const [grupos, setGrupos] = useState<any[]>([]);
  const [subgrupos, setSubgrupos] = useState<any[]>([]);
  const [fornecedores, setFornecedores] = useState<any[]>([]);
  const moedas = ["USD", "BRL", "EUR"];
  const origens = ["Nacional", "Importado"];
  const [newImages, setNewImages] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    // Buscar todas as categorias, grupos e subgrupos de uma vez
    fetch("/api/product-categories").then((r) => r.json()).then((d) => setCategorias(d.data || []));
    fetch("/api/product-groups").then((r) => r.json()).then((d) => setGrupos(d.data || []));
    fetch("/api/product-subgroups").then((r) => r.json()).then((d) => setSubgrupos(d.data || []));
    fetch("/api/suppliers").then((r) => r.json()).then((d) => setFornecedores(d.data || []));
  }, []);

  // Filtrar grupos e subgrupos no frontend
  const gruposFiltrados = form.categoria_id ? grupos.filter(g => g.categoria_id === form.categoria_id) : [];
  const subgruposFiltrados = form.grupo_id ? subgrupos.filter(sg => sg.grupo_id === form.grupo_id) : [];

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value, type } = e.target;
    const isNumber = type === "number" || 
                     ['preco_base', 'preco_aquisicao', 'peso_unitario', 'comprimento', 'largura', 'altura', 'cbm_unitario', 'estoque_minimo', 'estoque_atual', 'espessura_mm'].includes(name);

    setForm((prev) => ({
      ...prev,
      [name]: isNumber && value !== '' ? Number(value) : value,
    }));
  }

  function handleSelect(name: string, value: any) {
    // Converter valores de select para números quando apropriado
    const numericSelectFields = ['categoria_id', 'grupo_id', 'subgrupo_id', 'supplier_id'];
    const convertedValue = numericSelectFields.includes(name) && value !== '' ? Number(value) : value;
    
    setForm((prev) => ({ ...prev, [name]: convertedValue }));
  }

  function handleFilesSelected(files: File[]) {
    setNewImages((prev) => [...prev, ...files]);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit(form, newImages);
  }

  if (loading) return <div>{t("loading")}</div>;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Seção de Dados Gerais */}
      <div className="p-4 border rounded-lg">
        <SectionTitle>{t('generalData')}</SectionTitle>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <Label htmlFor="codigo">{t('code')} <span className="text-xs text-gray-500">({t('autoGenerated')})</span></Label>
            <Input 
              id="codigo" 
              name="codigo" 
              value={form.codigo} 
              onChange={handleChange} 
              disabled={true}
              className="bg-gray-100 text-gray-600 cursor-not-allowed"
              readOnly
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nome">{t('productName')}</Label>
            <Input id="nome" name="nome" value={form.nome} onChange={handleChange} required />
          </div>
          <div className="md:col-span-3 space-y-2">
            <Label htmlFor="descricao">{t('description')}</Label>
            <Textarea id="descricao" name="descricao" value={form.descricao || ''} onChange={handleChange} rows={3} />
          </div>
        </div>
      </div>

      {/* Seção de Classificação */}
      <div className="p-4 border rounded-lg">
        <SectionTitle>{t('classification')}</SectionTitle>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <Label htmlFor="categoria_id">{t('category')}</Label>
            <Select name="categoria_id" onValueChange={(v) => handleSelect('categoria_id', v)} value={form.categoria_id ? String(form.categoria_id) : ''}>
              <SelectTrigger><SelectValue placeholder={t('select')} /></SelectTrigger>
              <SelectContent>{categorias.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.nome}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="grupo_id">{t('group')}</Label>
            <Select name="grupo_id" onValueChange={(v) => handleSelect('grupo_id', v)} value={form.grupo_id ? String(form.grupo_id) : ''} disabled={!form.categoria_id || gruposFiltrados.length === 0}>
              <SelectTrigger><SelectValue placeholder={t('select')} /></SelectTrigger>
              <SelectContent>{gruposFiltrados.map(g => <SelectItem key={g.id} value={String(g.id)}>{g.nome}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="subgrupo_id">{t('subgroup')}</Label>
            <Select name="subgrupo_id" onValueChange={(v) => handleSelect('subgrupo_id', v)} value={form.subgrupo_id ? String(form.subgrupo_id) : ''} disabled={!form.grupo_id || subgruposFiltrados.length === 0}>
              <SelectTrigger><SelectValue placeholder={t('select')} /></SelectTrigger>
              <SelectContent>{subgruposFiltrados.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.nome}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
      </div>
      
      {/* Seção de Detalhes Comerciais */}
      <div className="p-4 border rounded-lg">
        <SectionTitle>{t('commercialDetails')}</SectionTitle>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <Label htmlFor="preco_base">{t('salePrice')}</Label>
            <Input id="preco_base" name="preco_base" type="number" value={form.preco_base || ''} onChange={handleChange} />
          </div>
          <div>
            <Label htmlFor="preco_aquisicao">{t('purchasePrice')}</Label>
            <Input id="preco_aquisicao" name="preco_aquisicao" type="number" value={form.preco_aquisicao || ''} onChange={handleChange} />
          </div>
          <div>
            <Label htmlFor="moeda">{t('currency')}</Label>
            <Select name="moeda" onValueChange={(v) => handleSelect('moeda', v)} value={form.moeda || 'USD'}>
              <SelectTrigger><SelectValue placeholder={t('select')} /></SelectTrigger>
              <SelectContent>{moedas.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
            </Select>
          </div>
           <div>
            <Label htmlFor="unidade">{t('unit')}</Label>
            <Input id="unidade" name="unidade" value={form.unidade || ''} onChange={handleChange} />
          </div>
        </div>
      </div>

      {/* Seção de Logística e Estoque */}
      <div className="p-4 border rounded-lg">
        <SectionTitle>{t('logisticsAndStock')}</SectionTitle>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <Label htmlFor="estoque_atual">{t('currentStock')}</Label>
            <Input id="estoque_atual" name="estoque_atual" type="number" value={form.estoque_atual || ''} onChange={handleChange} />
          </div>
          <div>
            <Label htmlFor="estoque_minimo">{t('minimumStock')}</Label>
            <Input id="estoque_minimo" name="estoque_minimo" type="number" value={form.estoque_minimo || ''} onChange={handleChange} />
          </div>
          <div>
            <Label htmlFor="peso_unitario">{t('unitWeight')}</Label>
            <Input id="peso_unitario" name="peso_unitario" type="number" value={form.peso_unitario || ''} onChange={handleChange} />
          </div>
          <div>
            <Label htmlFor="cbm_unitario">{t('unitCbm')}</Label>
            <Input id="cbm_unitario" name="cbm_unitario" type="number" value={form.cbm_unitario || ''} onChange={handleChange} />
          </div>
        </div>
      </div>
      
      {/* Seção de Dimensões */}
      <div className="p-4 border rounded-lg">
        <SectionTitle>{t('dimensions')}</SectionTitle>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <Label htmlFor="comprimento">{t('lengthMm')}</Label>
            <Input id="comprimento" name="comprimento" type="number" value={form.comprimento || ''} onChange={handleChange} />
          </div>
          <div>
            <Label htmlFor="largura">{t('widthMm')}</Label>
            <Input id="largura" name="largura" type="number" value={form.largura || ''} onChange={handleChange} />
          </div>
          <div>
            <Label htmlFor="altura">{t('heightMm')}</Label>
            <Input id="altura" name="altura" type="number" value={form.altura || ''} onChange={handleChange} />
          </div>
          <div>
            <Label htmlFor="espessura_mm">{t('thicknessMm')}</Label>
            <Input id="espessura_mm" name="espessura_mm" type="number" value={form.espessura_mm || ''} onChange={handleChange} />
          </div>
        </div>
      </div>

      {/* Seção Fiscal e Outros */}
      <div className="p-4 border rounded-lg">
        <SectionTitle>{t('fiscalAndOthers')}</SectionTitle>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <Label htmlFor="ncm">{t('ncm')}</Label>
            <Input id="ncm" name="ncm" value={form.ncm || ''} onChange={handleChange} />
          </div>
           <div>
            <Label htmlFor="ex_tarifario">{t('exTarifario')}</Label>
            <Input id="ex_tarifario" name="ex_tarifario" value={form.ex_tarifario || ''} onChange={handleChange} />
          </div>
           <div className="md:col-span-3">
            <Label htmlFor="descricao_ncm">{t('ncmDescription')}</Label>
            <Textarea id="descricao_ncm" name="descricao_ncm" value={form.descricao_ncm || ''} onChange={handleChange} rows={2} />
          </div>
          <div>
            <Label htmlFor="codigo_barras">{t('barcode')}</Label>
            <Input id="codigo_barras" name="codigo_barras" value={form.codigo_barras || ''} onChange={handleChange} />
          </div>
           <div>
            <Label htmlFor="origem">{t('origin')}</Label>
            <Select name="origem" onValueChange={(v) => handleSelect('origem', v)} value={form.origem || ''}>
              <SelectTrigger><SelectValue placeholder={t('select')} /></SelectTrigger>
              <SelectContent>{origens.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Seção de Fornecedor */}
      <div className="p-4 border rounded-lg">
        <SectionTitle>{t('supplier')}</SectionTitle>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="supplier_id">{t('supplier')}</Label>
            <Select name="supplier_id" onValueChange={(v) => handleSelect('supplier_id', v)} value={form.supplier_id ? String(form.supplier_id) : ''}>
              <SelectTrigger><SelectValue placeholder={t('select')} /></SelectTrigger>
              <SelectContent>{fornecedores.map(f => <SelectItem key={f.id} value={String(f.id)}>{f.nome_fantasia || f.nome_empresa}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="marca">{t('brand')}</Label>
            <Input id="marca" name="marca" value={form.marca || ''} onChange={handleChange} />
          </div>
          <div>
            <Label htmlFor="modelo">{t('model')}</Label>
            <Input id="modelo" name="modelo" value={form.modelo || ''} onChange={handleChange} />
          </div>
          <div>
            <Label htmlFor="origem">{t('origin')}</Label>
            <Select name="origem" onValueChange={(v) => handleSelect('origem', v)} value={form.origem || ''}>
              <SelectTrigger><SelectValue placeholder={t('select')} /></SelectTrigger>
              <SelectContent>{origens.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Seção de Imagens */}
      <div className="p-4 border rounded-lg">
        <SectionTitle>{t('images')}</SectionTitle>
        <ImageUpload
          onFilesSelected={handleFilesSelected}
          existingImages={existingImages}
          onImageRemove={onImageDelete}
          onSetCoverImage={onSetCoverImage}
          productId={form.id}
        />
      </div>

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
            {t("cancel")}
          </Button>
        )}
        <Button type="submit" disabled={saving}>
          {saving ? t("saving") : isEdit ? t("update") : t("create")}
        </Button>
      </div>
    </form>
  );
} 