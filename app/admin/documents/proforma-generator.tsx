"use client"

import type React from "react"
import { useState } from "react"
import ProformaPreviewDetailed from "./ProformaPreviewDetailed" // Import ProformaPreviewDetailed
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card" // Import Card components
import { Label } from "@/components/ui/label" // Import Label component
import { AlertCircle } from "lucide-react" // Import AlertCircle component

interface FreteConfig {
  descricao: string
  valor: number
  origem: string
  destino: string
  observacoes?: string
}

interface FormData {
  exporter: string
  currency: string
  paymentTerms: string
  incoterm: string
  frete?: FreteConfig
}

interface ProformaGeneratorProps {
  orderNumber: string
}

const ProformaPreview = ({ orderNumber, exporter, currency, paymentTerms, incoterm, products, proformaData }: any) => {
  return (
    <div>
      <p>Order Number: {orderNumber}</p>
      <p>Exporter: {exporter}</p>
      <p>Currency: {currency}</p>
      <p>Payment Terms: {paymentTerms}</p>
      <p>Incoterm: {incoterm}</p>
      <p>Products: {JSON.stringify(products)}</p>
      {proformaData && (
        <>
          <p>Proforma Number: {proformaData.numero}</p>
          <p>Issue Date: {proformaData.dataEmissao}</p>
        </>
      )}
    </div>
  )
}

const ProformaGenerator: React.FC<ProformaGeneratorProps> = ({ orderNumber }) => {
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState<FormData>({
    exporter: "",
    currency: "",
    paymentTerms: "",
    incoterm: "",
  })

  const mockProducts = [
    { id: 1, name: "Product A", quantity: 10 },
    { id: 2, name: "Product B", quantity: 5 },
  ]

  const nextStep = () => {
    setStep(step + 1)
  }

  const prevStep = () => {
    setStep(step - 1)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const renderRevisaoStep = () => {
    const numeroProforma = "PI-2024-001"
    const dataAtual = new Date().toLocaleDateString()
    const dataValidade = new Date(new Date().setDate(new Date().getDate() + 30)).toLocaleDateString()
    const exportadorSelecionado = {
      nome: "Exportador Exemplo",
      endereco: "Rua do Exportador, 123",
      telefone: "+55 11 1234-5678",
      email: "exportador@exemplo.com",
      website: "www.exportadorexemplo.com",
      logo: "logo.png",
      dadosBancarios: {
        beneficiario: "Beneficiario Exemplo",
        nomeBanco: "Banco Exemplo",
        enderecoBanco: "Rua do Banco, 456",
        numeroConta: "123456789",
        swift: "SWIFT123",
      },
    }
    const incotermSelecionado = { codigo: "CIF" }
    const portoSelecionado = { nome: "Porto de Santos" }
    const condicaoEntregaSelecionada = { descricao: "Entrega Imediata" }
    const tipoPagamentoSelecionado = { termosPadrao: "30 dias" }
    const configuracao = {
      moeda: "USD",
      observacoes: "Observações da Configuração",
    }
    const produtos = [
      {
        descricao: "Produto A",
        modelo: "Modelo A",
        quantidade: 10,
        unidade: "UN",
        precoUnitario: 100,
        cbmUnitario: 0.1,
        observacoes: "Observações do Produto A",
      },
    ]
    const servicosSelecionados = [
      {
        codigo: "SERV001",
        nome: "Serviço A",
        quantidade: 2,
        precoUnitario: 50,
      },
    ]
    const subtotal = produtos.reduce((acc, produto) => acc + produto.quantidade * produto.precoUnitario, 0)
    const totalServicos = servicosSelecionados.reduce(
      (acc, servico) => acc + servico.quantidade! * servico.precoUnitario,
      0,
    )
    const valorTotal = subtotal + totalServicos
    const pesoTotal = produtos.reduce((acc, produto) => acc + produto.quantidade * 1, 0)
    const cbmTotal = produtos.reduce((acc, produto) => acc + produto.quantidade * produto.cbmUnitario, 0)

    const incoterms = [
      { id: 1, codigo: "CIF" },
      { id: 2, codigo: "FOB" },
    ] // Declare incoterms
    const portos = [{ id: 1, nome: "Porto de Santos" }] // Declare portos
    const condicoesEntrega = [{ id: 1, descricao: "Entrega Imediata" }] // Declare condicoesEntrega
    const tiposPagamento = [{ id: 1, termosPadrao: "30 dias" }] // Declare tiposPagamento

    return (
      <div className="space-y-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-blue-900 mb-4">Configuração Selecionada</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="font-medium text-gray-600">Exportador:</span>
              <p className="text-gray-900">{formData.exporter}</p>
            </div>
            <div>
              <span className="font-medium text-gray-600">Moeda:</span>
              <p className="text-gray-900">{formData.currency}</p>
            </div>
            <div>
              <span className="font-medium text-gray-600">Pagamento:</span>
              <p className="text-gray-900">{formData.paymentTerms}</p>
            </div>
            <div>
              <span className="font-medium text-gray-600">Incoterm:</span>
              <p className="text-gray-900">{formData.incoterm}</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Resumo Final</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-blue-600">{mockProducts.length}</div>
              <div className="text-sm text-gray-600">Produtos</div>
            </div>
            <div className="bg-white p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-green-600">USD 1.250</div>
              <div className="text-sm text-gray-600">Valor Total</div>
            </div>
            <div className="bg-white p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-orange-600">47.000 MT</div>
              <div className="text-sm text-gray-600">Peso Total</div>
            </div>
            <div className="bg-white p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-purple-600">7.400 CBM</div>
              <div className="text-sm text-gray-600">Volume Total</div>
            </div>
          </div>
        </div>

        {/* Visualização Completa da Proforma */}
        <div className="bg-white border border-gray-200 rounded-lg">
          <div className="p-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Visualização da Proforma</h3>
            <p className="text-sm text-gray-600">Prévia do documento que será gerado</p>
          </div>
          <div className="p-4">
            <ProformaPreview
              orderNumber={orderNumber}
              exporter={formData.exporter}
              currency={formData.currency}
              paymentTerms={formData.paymentTerms}
              incoterm={formData.incoterm}
              products={mockProducts}
            />
          </div>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fillRule="evenodd"
                  d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-yellow-800">Atenção!</h3>
              <div className="mt-2 text-sm text-yellow-700">
                <p>
                  Após clicar em "Gerar Proforma", o documento será criado e ficará disponível na aba Documentos para o
                  cliente e administrador. O status do pedido será atualizado para "Aprovado".
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const isStep1Valid =
    formData.exporter &&
    formData.currency &&
    formData.paymentTerms &&
    formData.incoterm &&
    (!["CIF", "CFR"].includes(formData.incoterm) || (formData.frete?.descricao && formData.frete?.valor > 0))

  const exportadorSelecionado = {
    nome: "Exportador Exemplo",
    endereco: "Rua do Exportador, 123",
    telefone: "+55 11 1234-5678",
    email: "exportador@exemplo.com",
    website: "www.exportadorexemplo.com",
    logo: "logo.png",
    dadosBancarios: {
      beneficiario: "Beneficiario Exemplo",
      nomeBanco: "Banco Exemplo",
      enderecoBanco: "Rua do Banco, 456",
      numeroConta: "123456789",
      swift: "SWIFT123",
    },
  }
  const incotermSelecionado = { codigo: "CIF" }
  const portoSelecionado = { nome: "Porto de Santos" }
  const condicaoEntregaSelecionada = { descricao: "Entrega Imediata" }
  const tipoPagamentoSelecionado = { termosPadrao: "30 dias" }
  const configuracao = {
    moeda: "USD",
    observacoes: "Observações da Configuração",
  }
  const produtos = [
    {
      descricao: "Produto A",
      modelo: "Modelo A",
      quantidade: 10,
      unidade: "UN",
      precoUnitario: 100,
      cbmUnitario: 0.1,
      observacoes: "Observações do Produto A",
    },
  ]
  const servicosSelecionados = [
    {
      codigo: "SERV001",
      nome: "Serviço A",
      quantidade: 2,
      precoUnitario: 50,
    },
  ]
  const subtotal = produtos.reduce((acc, produto) => acc + produto.quantidade * produto.precoUnitario, 0)
  const totalServicos = servicosSelecionados.reduce(
    (acc, servico) => acc + servico.quantidade! * servico.precoUnitario,
    0,
  )
  const valorTotal = subtotal + totalServicos
  const pesoTotal = produtos.reduce((acc, produto) => acc + produto.quantidade * 1, 0)
  const cbmTotal = produtos.reduce((acc, produto) => acc + produto.quantidade * produto.cbmUnitario, 0)
  const dataValidade = new Date(new Date().setDate(new Date().getDate() + 30)).toLocaleDateString()

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold mb-4">Gerador de Proforma</h1>

      {/* Stepper */}
      <div className="flex justify-between mb-8">
        <div className={`step ${step === 1 ? "active" : ""}`}>1. Configuração</div>
        <div className={`step ${step === 2 ? "active" : ""}`}>2. Produtos</div>
        <div className={`step ${step === 3 ? "active" : ""}`}>3. Revisão</div>
      </div>

      {/* Step 1: Configuration */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="form-control">
            <label className="label">
              <span className="label-text">Exportador</span>
            </label>
            <select name="exporter" className="select select-bordered" onChange={handleChange}>
              <option disabled selected>
                Selecione o exportador
              </option>
              <option>Empresa A</option>
              <option>Empresa B</option>
            </select>
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Moeda</span>
            </label>
            <select name="currency" className="select select-bordered" onChange={handleChange}>
              <option disabled selected>
                Selecione a moeda
              </option>
              <option>USD</option>
              <option>EUR</option>
            </select>
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Termos de Pagamento</span>
            </label>
            <input
              type="text"
              name="paymentTerms"
              placeholder="Insira os termos de pagamento"
              className="input input-bordered"
              onChange={handleChange}
            />
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Incoterm</span>
            </label>
            <select name="incoterm" className="select select-bordered" onChange={handleChange}>
              <option disabled selected>
                Selecione o Incoterm
              </option>
              <option>CIF</option>
              <option>FOB</option>
            </select>
          </div>

          {/* Campo de Frete - só aparece para CIF/CFR */}
          {["CIF", "CFR"].includes(formData.incoterm) && (
            <div className="mt-6 p-4 border rounded-lg bg-blue-50">
              <h3 className="text-lg font-semibold text-blue-900 mb-4">🚢 Configuração de Frete</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Descrição do Frete</span>
                  </label>
                  <input
                    type="text"
                    placeholder="OCEAN FREIGHT"
                    className="input input-bordered"
                    value={formData.frete?.descricao || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        frete: {
                          ...formData.frete,
                          descricao: e.target.value,
                          valor: formData.frete?.valor || 0,
                          origem: formData.frete?.origem || "",
                          destino: formData.frete?.destino || "",
                        },
                      })
                    }
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Valor do Frete ({formData.currency || "USD"})</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="2550.00"
                    className="input input-bordered"
                    value={formData.frete?.valor || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        frete: {
                          ...formData.frete,
                          descricao: formData.frete?.descricao || "",
                          valor: Number.parseFloat(e.target.value) || 0,
                          origem: formData.frete?.origem || "",
                          destino: formData.frete?.destino || "",
                        },
                      })
                    }
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Porto de Origem</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Hong Kong"
                    className="input input-bordered"
                    value={formData.frete?.origem || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        frete: {
                          ...formData.frete,
                          descricao: formData.frete?.descricao || "",
                          valor: formData.frete?.valor || 0,
                          origem: e.target.value,
                          destino: formData.frete?.destino || "",
                        },
                      })
                    }
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Porto de Destino</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Santos, Brazil"
                    className="input input-bordered"
                    value={formData.frete?.destino || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        frete: {
                          ...formData.frete,
                          descricao: formData.frete?.descricao || "",
                          valor: formData.frete?.valor || 0,
                          origem: formData.frete?.origem || "",
                          destino: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              </div>

              {formData.frete?.valor > 0 && (
                <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded">
                  <p className="text-sm text-green-800">
                    ✅ Frete será incluído como item na proforma:{" "}
                    <strong>
                      {formData.currency} {formData.frete.valor.toFixed(2)}
                    </strong>
                  </p>
                </div>
              )}
            </div>
          )}

          <button className="btn btn-primary" onClick={nextStep} disabled={!isStep1Valid}>
            Próximo
          </button>
        </div>
      )}

      {/* Step 2: Products (Mock) */}
      {step === 2 && (
        <div>
          <h2>Produtos (Mock)</h2>
          <ul>
            {mockProducts.map((product) => (
              <li key={product.id}>
                {product.name} - Quantidade: {product.quantity}
              </li>
            ))}
          </ul>
          <button className="btn btn-secondary" onClick={prevStep}>
            Anterior
          </button>
          <button className="btn btn-primary" onClick={nextStep}>
            Próximo
          </button>
        </div>
      )}

      {/* Step 3: Review */}
      {step === 3 && (
        <div className="space-y-6">
          {/* Resumo da Configuração */}
          <Card>
            <CardHeader>
              <CardTitle>Configuração da Proforma</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <Label>Exportador</Label>
                  <p className="font-medium">{exportadorSelecionado?.nome || "Não selecionado"}</p>
                </div>
                <div>
                  <Label>Moeda</Label>
                  <p className="font-medium">{configuracao.moeda}</p>
                </div>
                <div>
                  <Label>Incoterm</Label>
                  <p className="font-medium">{incotermSelecionado.codigo || "Não selecionado"}</p>
                </div>
                <div>
                  <Label>Porto</Label>
                  <p className="font-medium">{portoSelecionado.nome || "Não selecionado"}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Resumo dos Totais */}
          <Card>
            <CardHeader>
              <CardTitle>Resumo dos Totais</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <p className="text-2xl font-bold text-blue-900">{mockProducts.length}</p>
                  <p className="text-sm text-gray-600">Produtos</p>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <p className="text-2xl font-bold text-green-900">
                    {configuracao.moeda} {(valorTotal + (formData.frete?.valor || 0)).toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-600">Valor Total</p>
                </div>
                {["CIF", "CFR"].includes(formData.incoterm) && formData.frete?.valor && (
                  <div className="text-center p-4 bg-yellow-50 rounded-lg">
                    <p className="text-2xl font-bold text-yellow-900">
                      {configuracao.moeda} {formData.frete.valor.toLocaleString()}
                    </p>
                    <p className="text-sm text-gray-600">Frete Incluído</p>
                  </div>
                )}
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <p className="text-2xl font-bold text-orange-900">{pesoTotal.toFixed(3)} MT</p>
                  <p className="text-sm text-gray-600">Peso Total</p>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <p className="text-2xl font-bold text-purple-900">{cbmTotal.toFixed(3)} CBM</p>
                  <p className="text-sm text-gray-600">Volume Total</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* VISUALIZAÇÃO DA PROFORMA - AQUI É ONDE DEVE APARECER */}
          <Card>
            <CardHeader>
              <CardTitle>Visualização da Proforma Invoice</CardTitle>
              <p className="text-sm text-muted-foreground">Preview do documento que será gerado</p>
            </CardHeader>
            <CardContent className="p-0">
              <div className="border rounded-lg overflow-hidden">
                <ProformaPreviewDetailed
                  proformaData={{
                    numero: `PI-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 1000)).padStart(3, "0")}`,
                    dataEmissao: new Date().toLocaleDateString("en-GB"),
                    dataValidade: dataValidade,
                    exportador: exportadorSelecionado,
                    cliente: {
                      nome: "Cliente Exemplo",
                      endereco: "Endereço do Cliente",
                      telefone: "+1 234 567 8900",
                      email: "cliente@exemplo.com",
                      attn: "Sr. João Silva",
                    },
                    configuracao: {
                      moeda: configuracao.moeda,
                      incoterm: incotermSelecionado.codigo,
                      porto: portoSelecionado.nome,
                      condicaoEntrega: condicaoEntregaSelecionada.descricao,
                      tipoPagamento: tipoPagamentoSelecionado.termosPadrao,
                      observacoes: configuracao.observacoes,
                    },
                    // Adicionar dados de frete
                    frete: ["CIF", "CFR"].includes(formData.incoterm) ? formData.frete : undefined,
                    items: produtos.map((produto, index) => ({
                      itemNo: (index + 1).toString().padStart(3, "0"),
                      descricao: produto.descricao,
                      modelo: produto.modelo,
                      quantidade: produto.quantidade,
                      unidade: produto.unidade,
                      precoUnitario: produto.precoUnitario,
                      qtyPerCtn: 10,
                      totalCtns: Math.ceil(produto.quantidade / 10),
                      cbmUnitario: produto.cbmUnitario,
                      observacoes: produto.observacoes,
                    })),
                    servicos: servicosSelecionados.map((servico) => ({
                      codigo: servico.codigo,
                      descricao: servico.nome,
                      quantidade: servico.quantidade!,
                      precoUnitario: servico.precoUnitario,
                      total: servico.quantidade! * servico.precoUnitario,
                    })),
                    dadosBancarios: exportadorSelecionado?.dadosBancarios || {
                      beneficiario: "",
                      nomeBanco: "",
                      enderecoBanco: "",
                      numeroConta: "",
                      swift: "",
                    },
                    totais: {
                      subtotal,
                      totalServicos,
                      valorTotal: valorTotal + (formData.frete?.valor || 0), // Incluir frete no total
                      pesoTotal,
                      cbmTotal,
                    },
                  }}
                  onEdit={(stepNumber) => setStep(stepNumber)}
                  showEditButtons={false}
                />
              </div>
            </CardContent>
          </Card>

          {/* Aviso */}
          <Card className="border-yellow-200 bg-yellow-50">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-yellow-900">Atenção!</h4>
                  <p className="text-sm text-yellow-800 mt-1">
                    Após clicar em "Gerar Proforma", o documento será criado e ficará disponível na seção de documentos.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <style jsx>{`
        .step {
          text-sm font-semibold text-gray-600;
        }
        .step.active {
          text-blue-600;
        }
      `}</style>
    </div>
  )
}

export default ProformaGenerator
