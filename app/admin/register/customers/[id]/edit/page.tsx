"use client"

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Loader2, Plus, Trash2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTranslation } from "@/lib/TranslationProvider";
import { Table, TableBody, TableCell, TableHeader, TableRow, TableHead } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";

// Supondo que a interface Customer já exista e seja importável ou definida aqui
interface Customer {
  id: number;
  nome: string;
  tipo: "empresa" | "pessoa_fisica";
  // Adicione todos os outros campos do cliente aqui
  [key: string]: any; 
}

interface DiscountRule {
  id?: number;
  customer_id?: number;
  category_id: string | null;
  group_id: string | null;
  subgroup_id: string | null;
  product_id: string | null;
  type: 'desconto' | 'acrescimo';
  value: number;
  observacao?: string;
}

export default function EditCustomerPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams();
  const { id } = params;

  const [formData, setFormData] = useState<Partial<Customer>>({
    nome: '',
    tipo: 'empresa',
    doc_empresa: '',
    doc_pessoal: '',
    contato_nome: '',
    contato_email: '',
    contato_telefone: '',
    contato_cargo: '',
    endereco: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    estado: '',
    cep: '',
    pais: 'Brasil',
    username: '',
    password: '',
    ativo: 1,
    '2fa_enabled': 0,
    email_notifications_enabled: 1,
    customer_group_id: null,
    desconto_padrao: 0,
    acrescimo_padrao: 0,
    limite_credito: 0,
    cond_pagamento: '',
    observacoes: '',
  });
  const [discountRules, setDiscountRules] = useState<DiscountRule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  // Estados para carregar dados para os seletores de regras de desconto
  const [categories, setCategories] = useState([]);
  const [groups, setGroups] = useState([]);
  const [subgroups, setSubgroups] = useState([]);
  const [products, setProducts] = useState([]);

  const [allPorts, setAllPorts] = useState<any[]>([]);
  const [selectedPorts, setSelectedPorts] = useState<number[]>([]);

  useEffect(() => {
    // Funções para buscar dados para os seletores
    const fetchDataForSelectors = async () => {
        try {
            const [catRes, prodRes] = await Promise.all([
                fetch('/api/product-categories'),
                fetch('/api/products-catalog-simple') 
            ]);
            const catData = await catRes.json();
            const prodData = await prodRes.json();

            if (catData.success) setCategories(catData.data);
            if (prodData.success) setProducts(prodData.data);
            // Grupos e subgrupos podem ser derivados das categorias ou buscados separadamente se necessário
        } catch (error) {
            console.error("Failed to fetch data for selectors:", error);
        }
    };
    fetchDataForSelectors();
  }, []);

  // Carregar todos os portos disponíveis
  useEffect(() => {
    fetch('/api/shipping-ports')
      .then(res => res.json())
      .then(data => setAllPorts(data.data || []));
  }, []);

  // Carregar os portos do cliente (edição)
  useEffect(() => {
    if (id) {
      fetch(`/api/customers/${id}/ports`)
        .then(res => res.json())
        .then(data => setSelectedPorts((data.data || []).map((p: any) => p.id)));
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      const fetchCustomer = async () => {
        setIsLoading(true);
        try {
          const response = await fetch(`/api/customers/${id}`);
          const result = await response.json();
          if (result.success) {
            const customerData = result.data;
            // O password não vem da API, então não tentamos defini-lo
            const { password, ...restOfData } = customerData;
            
            // Garantir que todos os campos tenham valores padrão para evitar erro de inputs controlados/não controlados
            const sanitizedData = {
              nome: restOfData.nome || '',
              tipo: restOfData.tipo || 'empresa',
              doc_empresa: restOfData.doc_empresa || '',
              doc_pessoal: restOfData.doc_pessoal || '',
              contato_nome: restOfData.contato_nome || '',
              contato_email: restOfData.contato_email || '',
              contato_telefone: restOfData.contato_telefone || '',
              contato_cargo: restOfData.contato_cargo || '',
              endereco: restOfData.endereco || '',
              numero: restOfData.numero || '',
              complemento: restOfData.complemento || '',
              bairro: restOfData.bairro || '',
              cidade: restOfData.cidade || '',
              estado: restOfData.estado || '',
              cep: restOfData.cep || '',
              pais: restOfData.pais || 'Brasil',
              username: restOfData.username || '',
              password: '', // Sempre vazio para edição
              ativo: restOfData.ativo !== null && restOfData.ativo !== undefined ? restOfData.ativo : 1,
              '2fa_enabled': restOfData['2fa_enabled'] !== null && restOfData['2fa_enabled'] !== undefined ? restOfData['2fa_enabled'] : 0,
              email_notifications_enabled: restOfData.email_notifications_enabled !== null && restOfData.email_notifications_enabled !== undefined ? restOfData.email_notifications_enabled : 1,
              customer_group_id: restOfData.customer_group_id || null,
              desconto_padrao: restOfData.desconto_padrao !== null && restOfData.desconto_padrao !== undefined ? restOfData.desconto_padrao : 0,
              acrescimo_padrao: restOfData.acrescimo_padrao !== null && restOfData.acrescimo_padrao !== undefined ? restOfData.acrescimo_padrao : 0,
              limite_credito: restOfData.limite_credito !== null && restOfData.limite_credito !== undefined ? restOfData.limite_credito : 0,
              cond_pagamento: restOfData.cond_pagamento || '',
              observacoes: restOfData.observacoes || '',
              ...restOfData // Manter outros campos que possam existir
            };
            
            setFormData(sanitizedData);
            setDiscountRules(customerData.discountRules || []);
          } else {
            setMessage({ type: "error", text: result.message || "Cliente não encontrado." });
          }
        } catch (error) {
          setMessage({ type: "error", text: "Erro ao carregar dados do cliente." });
        } finally {
          setIsLoading(false);
        }
      };
      fetchCustomer();
    }
  }, [id]);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    // @ts-ignore
    const finalValue = type === 'checkbox' ? (e.target.checked ? 1 : 0) : value;
    setFormData(prev => ({ ...prev, [name]: finalValue }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleRuleChange = (index: number, field: keyof DiscountRule, value: any) => {
    const newRules = [...discountRules];
    newRules[index] = { ...newRules[index], [field]: value };
    setDiscountRules(newRules);
  };

  const addDiscountRule = () => {
    setDiscountRules([
        ...discountRules,
        { category_id: null, group_id: null, subgroup_id: null, product_id: null, type: 'desconto', value: 0 },
    ]);
  };

  const removeDiscountRule = (index: number) => {
    setDiscountRules(discountRules.filter((_, i) => i !== index));
  };


  const handleSave = async () => {
    setIsSaving(true);
    setMessage({ type: "", text: "" });

    // Remove o campo de senha se estiver vazio, para não sobreescrever com um valor em branco
    const dataToSend: any = { ...formData };
    if (dataToSend.password === '') {
        delete dataToSend.password;
    }

    try {
      const response = await fetch(`/api/customers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dataToSend),
      });

      const result = await response.json();

      if (result.success) {
        setMessage({ type: "success", text: "Cliente atualizado com sucesso!" });
        setTimeout(() => router.push('/admin/register/customers'), 1500);
      } else {
        setMessage({ type: "error", text: result.message || "Erro ao salvar cliente." });
      }

    } catch (error) {
      setMessage({ type: "error", text: "Erro de conexão com o servidor." });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <p className="ml-2">Carregando cliente...</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="max-w-4xl mx-auto p-6">
      {/* Bloco: Informações Básicas */}
      <section className="mb-8">
        <h3 className="text-lg font-semibold mb-4">{t('Informações Básicas')}</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="nome">{t('Nome Completo / Razão Social')} *</Label>
            <Input id="nome" name="nome" value={formData.nome} onChange={handleChange} placeholder="Global Tech Solutions" />
          </div>
          <div>
            <Label htmlFor="tipo">{t('Tipo de Cliente')} *</Label>
            <Select value={formData.tipo} onValueChange={value => handleSelectChange('tipo', value)}>
              <SelectTrigger><SelectValue placeholder={t('Selecione o tipo')} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="empresa">{t('Empresa')}</SelectItem>
                <SelectItem value="pessoa_fisica">{t('Pessoa Física')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 mt-4">
          <div>
            <Label htmlFor="doc_empresa">{t('CNPJ')}</Label>
            <Input id="doc_empresa" name="doc_empresa" value={formData.doc_empresa} onChange={handleChange} placeholder="12.345.678/0001-90" />
          </div>
          <div>
            <Label htmlFor="doc_pessoal">{t('CPF')}</Label>
            <Input id="doc_pessoal" name="doc_pessoal" value={formData.doc_pessoal} onChange={handleChange} placeholder="123.456.789-00" />
          </div>
        </div>
        {/* Campo multi-select de portos de destino */}
        <div className="mt-6 mb-2">
          <Label className="block font-medium mb-2">Portos de Destino</Label>
          <select
            multiple
            className="w-full border rounded p-2"
            value={selectedPorts.map(String)}
            onChange={e => {
              const options = Array.from(e.target.selectedOptions);
              setSelectedPorts(options.map(opt => Number(opt.value)));
            }}
          >
            {allPorts.filter((port: any) => port.ativo).map((port: any) => (
              <option key={port.id} value={port.id}>
                {port.nome} - {port.cidade} ({port.pais})
              </option>
            ))}
          </select>
          <small className="text-muted-foreground">Segure Ctrl (Windows) ou Command (Mac) para selecionar múltiplos portos.</small>
        </div>
      </section>

      {/* Bloco: Contato */}
      <section className="mb-8">
        <h3 className="text-lg font-semibold mb-4">{t('Contato')}</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="contato_nome">{t('Contato Principal')}</Label>
            <Input id="contato_nome" name="contato_nome" value={formData.contato_nome} onChange={handleChange} placeholder={t('Nome do contato')} />
          </div>
          <div>
            <Label htmlFor="contato_cargo">{t('Cargo')}</Label>
            <Input id="contato_cargo" name="contato_cargo" value={formData.contato_cargo} onChange={handleChange} placeholder={t('Cargo do contato')} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 mt-4">
          <div>
            <Label htmlFor="contato_email">Email</Label>
            <Input id="contato_email" name="contato_email" value={formData.contato_email} onChange={handleChange} placeholder="contato@empresa.com" />
          </div>
          <div>
            <Label htmlFor="contato_telefone">{t('Telefone')}</Label>
            <Input id="contato_telefone" name="contato_telefone" value={formData.contato_telefone} onChange={handleChange} placeholder="+55 11 99999-9999" />
          </div>
        </div>
        <div className="mt-4">
          <Label htmlFor="endereco">{t('Endereço')}</Label>
          <Textarea id="endereco" name="endereco" value={formData.endereco} onChange={handleChange} placeholder={t('Av. Principal, 123, Sala 4B')} rows={2} />
        </div>
        <div className="grid grid-cols-4 gap-4 mt-4">
          <div>
            <Label htmlFor="numero">{t('Número')}</Label>
            <Input id="numero" name="numero" value={formData.numero} onChange={handleChange} placeholder="123" />
          </div>
          <div>
            <Label htmlFor="complemento">{t('Complemento')}</Label>
            <Input id="complemento" name="complemento" value={formData.complemento} onChange={handleChange} placeholder={t('Sala 4B')} />
          </div>
          <div>
            <Label htmlFor="bairro">{t('Bairro')}</Label>
            <Input id="bairro" name="bairro" value={formData.bairro} onChange={handleChange} placeholder={t('Centro')} />
          </div>
          <div>
            <Label htmlFor="cidade">{t('Cidade')}</Label>
            <Input id="cidade" name="cidade" value={formData.cidade} onChange={handleChange} placeholder={t('São Paulo')} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 mt-4">
          <div>
            <Label htmlFor="estado">{t('Estado')}</Label>
            <Input id="estado" name="estado" value={formData.estado} onChange={handleChange} placeholder={t('SP')} />
          </div>
          <div>
            <Label htmlFor="cep">{t('CEP')}</Label>
            <Input id="cep" name="cep" value={formData.cep} onChange={handleChange} placeholder="01000-000" />
          </div>
        </div>
        <div className="mt-4">
          <Label htmlFor="pais">{t('País')}</Label>
          <Input id="pais" name="pais" value={formData.pais} onChange={handleChange} placeholder={t('Brasil')} />
        </div>
      </section>

      {/* Bloco: Acesso ao Sistema */}
      <section className="mb-8">
        <h3 className="text-lg font-semibold mb-4">{t('Acesso ao Sistema')}</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="username">{t('Usuário de Login')} *</Label>
            <Input id="username" name="username" value={formData.username} onChange={handleChange} placeholder="usuario.cliente" autoComplete="username" />
            <p className="text-xs text-muted-foreground mt-1">{t('Este será o nome de usuário para acesso ao sistema.')}</p>
          </div>
          <div>
            <Label htmlFor="password">{t('Senha')}</Label>
            <Input id="password" name="password" type="password" value={formData.password} onChange={handleChange} placeholder="••••••••" autoComplete="new-password" />
            <p className="text-xs text-muted-foreground mt-1">{t('Mínimo de 8 caracteres, com letras e números.')}</p>
          </div>
        </div>
        <div className="flex items-center gap-4 mt-4">
          <div className="flex items-center gap-2">
            <Label htmlFor="ativo">{t('Ativo')}</Label>
            <Switch id="ativo" checked={!!formData.ativo} onCheckedChange={checked => setFormData(prev => ({ ...prev, ativo: checked ? 1 : 0 }))} />
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="2fa_enabled">2FA</Label>
            <Switch id="2fa_enabled" checked={!!formData['2fa_enabled']} onCheckedChange={checked => setFormData(prev => ({ ...prev, ['2fa_enabled']: checked ? 1 : 0 }))} />
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="email_notifications_enabled">{t('Notificações por Email')}</Label>
            <Switch id="email_notifications_enabled" checked={!!formData.email_notifications_enabled} onCheckedChange={checked => setFormData(prev => ({ ...prev, email_notifications_enabled: checked ? 1 : 0 }))} />
          </div>
        </div>
      </section>

      {/* Bloco: Comercial */}
      <section className="mb-8">
        <h3 className="text-lg font-semibold mb-4">{t('Comercial')}</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="limite_credito">{t('Limite de Crédito')}</Label>
            <Input id="limite_credito" name="limite_credito" type="number" step="0.01" value={formData.limite_credito} onChange={handleChange} placeholder="50000.00" />
          </div>
          <div>
            <Label htmlFor="cond_pagamento">{t('Condição de Pagamento')}</Label>
            <Input id="cond_pagamento" name="cond_pagamento" value={formData.cond_pagamento} onChange={handleChange} placeholder={t('30/60/90 dias')} />
          </div>
        </div>
        <div className="mt-4">
          <Label htmlFor="observacoes">{t('Observações')}</Label>
          <Textarea id="observacoes" name="observacoes" value={formData.observacoes} onChange={handleChange} placeholder={t('Notas internas sobre o cliente, condições especiais, etc.')} rows={3} />
        </div>
        {/* Regras de desconto/acréscimo */}
        <div className="mt-6">
          <Label className="font-semibold">{t('Regras de Desconto/Acréscimo')}</Label>
          <Table className="mt-2">
            <TableHeader>
              <TableRow>
                <TableHead>{t('Categoria')}</TableHead>
                <TableHead>{t('Tipo')}</TableHead>
                <TableHead>{t('Percentual (%)')}</TableHead>
                <TableHead>{t('Observação')}</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {discountRules.map((rule, idx) => (
                <TableRow key={idx}>
                  <TableCell>
                    <Input value={rule.category_id || ''} onChange={e => handleRuleChange(idx, 'category_id', e.target.value)} placeholder={t('Categoria')} />
                  </TableCell>
                  <TableCell>
                    <Select value={rule.type} onValueChange={v => handleRuleChange(idx, 'type', v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="desconto">{t('Desconto')}</SelectItem>
                        <SelectItem value="acrescimo">{t('Acréscimo')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Input type="number" value={rule.value} onChange={e => handleRuleChange(idx, 'value', Number(e.target.value))} placeholder="0" min={-100} max={100} />
                  </TableCell>
                  <TableCell>
                    <Input value={rule.observacao || ''} onChange={e => handleRuleChange(idx, 'observacao', e.target.value)} placeholder={t('Observação')} />
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" onClick={() => removeDiscountRule(idx)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Button type="button" variant="outline" size="sm" className="mt-2" onClick={addDiscountRule}>
            <Plus className="h-4 w-4 mr-1" /> {t('Adicionar Regra')}
          </Button>
        </div>
      </section>

      {message.text && (
        <div className={`mt-4 p-2 rounded-md text-sm ${message.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
          {message.text}
        </div>
      )}

      <div className="flex justify-end gap-4 mt-8">
        <Button variant="outline" type="button" onClick={() => router.back()}>{t('Cancelar')}</Button>
        <Button type="submit" disabled={isSaving}>{isSaving ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : null}{t('Salvar')}</Button>
      </div>
    </form>
  );
} 