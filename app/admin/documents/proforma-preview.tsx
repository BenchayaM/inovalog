"use client"

import { useState, useEffect } from "react";

interface ProformaPreviewProps {
  proformaData: {
    numero: string
    dataEmissao: string
    dataValidade: string
    exportador: {
      nome: string
      endereco: string
      telefone: string
      email: string
      website?: string
      logo?: string
      pais?: string
      // Campos dinâmicos adicionais
      [key: string]: any
    }
    cliente: {
      nome: string
      endereco: string
      telefone: string
      email: string
      attn: string
      documento: string
      cep: string
      pais: string
      // Campos dinâmicos adicionais
      [key: string]: any
    }
    configuracao: {
      moeda: string
      incoterm: string
      porto: string
      condicaoEntrega: string
      tipoPagamento: string
      observacoes: string
    }
    items: Array<{
      itemNo: string
      descricao: string
      modelo: string
      quantidade: number
      unidade: string
      precoUnitario: number
      qtyPerCtn: number
      totalCtns: number
      cbmUnitario: number
      observacoes: string
      ncm?: string
      name?: string
      unitPrice?: number
      totalPrice?: number
      quantity?: number
      // Dados do fabricante/supplier
      fabricante?: {
        nome: string
        endereco: string
        telefone?: string
        email?: string
        [key: string]: any
      }
      supplier?: {
        nome: string
        endereco: string
        telefone?: string
        email?: string
        [key: string]: any
      }
    }>
    servicos?: Array<{
      codigo: string
      descricao: string
      quantidade: number
      precoUnitario: number
      total: number
    }>
    dadosBancarios: {
      // Banco principal
      beneficiario: string
      nomeBanco: string
      enderecoBanco: string
      numeroConta: string
      swift: string
      iban?: string
      routingNumber?: string
      bankCode?: string
      branchCode?: string

      // Banco intermediário (se houver)
      bancoIntermediario?: {
        nome: string
        endereco: string
        swift: string
        iban?: string
        routingNumber?: string
        bankCode?: string
        [key: string]: any
      }

      // Banco correspondente (se houver)
      bancoCorrespondente?: {
        nome: string
        endereco: string
        swift: string
        iban?: string
        routingNumber?: string
        [key: string]: any
      }

      // Outros campos dinâmicos
      [key: string]: any
    }
    totais: {
      subtotal: number
      totalServicos: number
      valorTotal: number
      pesoTotal: number
      cbmTotal: number
      quantidadeTotal?: number
    }
    frete?: {
      descricao: string
      valor: number
      origem: string
      destino: string
      observacoes?: string
    }
    loadingPortName?: string
    destinationPortName?: string
  }
}

export default function ProformaPreview({ proformaData }: ProformaPreviewProps) {
  // LOGS DE DEBUG - REMOVER DEPOIS
  console.log('=== DEBUG PROFORMA PREVIEW ===');
  console.log('ProformaData completo:', proformaData);
  console.log('Items:', proformaData.items);
  console.log('Totais do backend:', proformaData.totais);
  
  // Log de cada item individual
  if (proformaData.items && Array.isArray(proformaData.items)) {
    proformaData.items.forEach((item, index) => {
      console.log(`Item ${index + 1}:`, {
        itemNo: item.itemNo,
        descricao: item.descricao,
        name: item.name,
        quantidade: item.quantidade,
        quantity: item.quantity,
        precoUnitario: item.precoUnitario,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice
      });
    });
  }

  // Remover/reduzir o uso dos cálculos locais para totais e usar os valores do backend
  // const calcularTotalItem = (item: any) => item.quantidade * item.precoUnitario;
  // const calcularTotalGeral = ...

  // Função para obter o valor total (usando backend)
  const getTotal = () => {
    // Se houver frete, some ao valorTotal do backend
    const frete = proformaData.frete?.valor || 0;
    return (proformaData.totais?.valorTotal || 0) + frete;
  };

  // Função para obter o subtotal (usando backend)
  const getSubtotal = () => proformaData.totais?.subtotal || 0;

  // Função para obter o total de serviços (usando backend)
  const getTotalServicos = () => proformaData.totais?.totalServicos || 0;

  // Função para obter o total de CBM (usando backend)
  const getCBMTotal = () => proformaData.totais?.cbmTotal || 0;

  // Função para obter o total de quantidade (usando backend)
  const getQuantidadeTotal = () => {
    if (!proformaData.items || !Array.isArray(proformaData.items)) {
      return 0
    }
    const total = proformaData.items.reduce((acc, item) => acc + (item.quantidade || 0), 0);
    console.log('getQuantidadeTotal - resultado:', total);
    return total;
  };

  // Adicione a função robusta:
  const getQuantidadeTotalRobusto = () => {
    if (!proformaData.items || !Array.isArray(proformaData.items)) return 0;
    const total = proformaData.items.reduce(
      (acc, item) => acc + (Number(item.quantidade ?? item.quantity ?? 0)), 0
    );
    console.log('getQuantidadeTotalRobusto - resultado:', total);
    console.log('getQuantidadeTotalRobusto - detalhes dos itens:', proformaData.items.map(item => ({
      quantidade: item.quantidade,
      quantity: item.quantity,
      calculado: Number(item.quantidade ?? item.quantity ?? 0)
    })));
    return total;
  };

  // Função para calcular CBM total (para compatibilidade)
  const calcularCBMTotal = () => {
    if (!proformaData.items || !Array.isArray(proformaData.items)) {
      return 0
    }
    return proformaData.items.reduce((acc, item) => {
      const quantidade = Number(item.quantidade) || 0;
      const cbmUnitario = Number(item.cbmUnitario) || 0;
      return acc + (cbmUnitario * quantidade);
    }, 0);
  };

  // Função para extrair fabricantes únicos dos produtos
  const getFabricantesUnicos = () => {
    const fabricantesMap = new Map()

    if (!proformaData.items || !Array.isArray(proformaData.items)) {
      return []
    }

    proformaData.items.forEach((item) => {
      const fabricante = item.fabricante || item.supplier
      if (fabricante && fabricante.nome) {
        const key = `${fabricante.nome}-${fabricante.endereco}`
        if (!fabricantesMap.has(key)) {
          fabricantesMap.set(key, {
            nome: fabricante.nome,
            endereco: fabricante.endereco,
            telefone: fabricante.telefone,
            email: fabricante.email,
            produtos: [],
          })
        }
        fabricantesMap.get(key).produtos.push(item.itemNo)
      }
    })

    return Array.from(fabricantesMap.values())
  }

  // Função para renderizar campos dinâmicos do exportador
  const renderExportadorFields = (): JSX.Element[] => {
    const fields: JSX.Element[] = []
    const exportador = proformaData.exportador

    // Campos obrigatórios
    fields.push(
      <p key="endereco">
        <strong>Address:</strong> {exportador.endereco}
      </p>,
      <p key="telefone">
        <strong>Tel:</strong> {exportador.telefone}
      </p>,
      <p key="email">
        <strong>Email:</strong> {exportador.email}
      </p>,
    )

    // Campos opcionais/dinâmicos
    if (exportador.website) {
      fields.push(
        <p key="website">
          <strong>Website:</strong> {exportador.website}
        </p>,
      )
    }

    // Outros campos dinâmicos (excluindo os já renderizados)
    const excludeFields = ["nome", "endereco", "telefone", "email", "website", "logo"]
    Object.entries(exportador).forEach(([key, value]) => {
      if (!excludeFields.includes(key) && value) {
        const label = key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, " $1")
        fields.push(
          <p key={key}>
            <strong>{label}:</strong> {value}
          </p>,
        )
      }
    })

    return fields
  }

  // Função para renderizar campos dinâmicos do cliente
  const renderClienteFields = (): JSX.Element[] => {
    const fields: JSX.Element[] = []
    const cliente = proformaData.cliente

    // Campos obrigatórios
    fields.push(
      <p key="nome">
        <strong>Company:</strong> {cliente.nome}
      </p>,
      <p key="endereco">
        <strong>Address:</strong> {cliente.endereco}
      </p>,
      <p key="attn">
        <strong>Attn:</strong> {cliente.attn}
      </p>,
      <p key="telefone">
        <strong>Tel:</strong> {cliente.telefone}
      </p>,
      <p key="email">
        <strong>Email:</strong> {cliente.email}
      </p>,
    )

    // Outros campos dinâmicos
    const excludeFields = ["nome", "endereco", "attn", "telefone", "email"]
    Object.entries(cliente).forEach(([key, value]) => {
      if (!excludeFields.includes(key) && value) {
        const label = key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, " $1")
        fields.push(
          <p key={key}>
            <strong>{label}:</strong> {value}
          </p>,
        )
      }
    })

    return fields
  }

  // Função para renderizar dados bancários completos (incluindo intermediário)
  const renderDadosBancarios = (): JSX.Element[] => {
    const sections: JSX.Element[] = []
    const bancarios = proformaData.dadosBancarios

    // Mapeamento de campos para labels em inglês
    const fieldLabels: { [key: string]: string } = {
      beneficiario: "BENEFICIARY",
      nomeBanco: "BANK NAME",
      enderecoBanco: "BANK ADDRESS",
      numeroConta: "A/C NO",
      swift: "SWIFT",
      iban: "IBAN",
      routingNumber: "ROUTING NUMBER",
      bankCode: "BANK CODE",
      branchCode: "BRANCH CODE",
    }

    // 1. Banco Principal
    const bancoPrincipalFields: JSX.Element[] = []
    const excludeFields = ["bancoIntermediario", "bancoCorrespondente"]

    Object.entries(bancarios).forEach(([key, value]) => {
      if (!excludeFields.includes(key) && value && typeof value !== "object") {
        const label = fieldLabels[key] || key.toUpperCase().replace(/([A-Z])/g, " $1")
        bancoPrincipalFields.push(
          <div key={key} className="grid grid-cols-4 gap-1">
            <div className="font-medium">{label}:</div>
            <div className="col-span-3">{value}</div>
          </div>,
        )
      }
    })

    if (bancoPrincipalFields.length > 0) {
      sections.push(
        <div key="banco-principal" className="mb-3">
          <div className="font-medium text-xs mb-1 text-blue-900">BENEFICIARY BANK:</div>
          {bancoPrincipalFields}
        </div>,
      )
    }

    // 2. Banco Intermediário (se houver)
    if (bancarios.bancoIntermediario) {
      const intermediarioFields: JSX.Element[] = []
      Object.entries(bancarios.bancoIntermediario).forEach(([key, value]) => {
        if (value) {
          const label = fieldLabels[key] || key.toUpperCase().replace(/([A-Z])/g, " $1")
          intermediarioFields.push(
            <div key={key} className="grid grid-cols-4 gap-1">
              <div className="font-medium">{label}:</div>
              <div className="col-span-3">{value}</div>
            </div>,
          )
        }
      })

      if (intermediarioFields.length > 0) {
        sections.push(
          <div key="banco-intermediario" className="mb-3">
            <div className="font-medium text-xs mb-1 text-blue-900">INTERMEDIARY BANK:</div>
            {intermediarioFields}
          </div>,
        )
      }
    }

    // 3. Banco Correspondente (se houver)
    if (bancarios.bancoCorrespondente) {
      const correspondenteFields: JSX.Element[] = []
      Object.entries(bancarios.bancoCorrespondente).forEach(([key, value]) => {
        if (value) {
          const label = fieldLabels[key] || key.toUpperCase().replace(/([A-Z])/g, " $1")
          correspondenteFields.push(
            <div key={key} className="grid grid-cols-4 gap-1">
              <div className="font-medium">{label}:</div>
              <div className="col-span-3">{value}</div>
            </div>,
          )
        }
      })

      if (correspondenteFields.length > 0) {
        sections.push(
          <div key="banco-correspondente" className="mb-3">
            <div className="font-medium text-xs mb-1 text-blue-900">CORRESPONDENT BANK:</div>
            {correspondenteFields}
          </div>,
        )
      }
    }

    return sections
  }

  const fabricantes = getFabricantesUnicos() || []

  // Remover o estado e o useEffect relacionados à quantidadeTotal

  return (
    <div className="bg-white text-black min-h-screen p-8 font-sans">
      {/* Título Central */}
      <div className="text-center mb-6">
        <h2 className="text-3xl font-bold text-blue-900 tracking-wide mb-1">PROFORMA INVOICE</h2>
        <div className="text-gray-700 text-base font-medium mb-2 flex flex-col md:flex-row justify-center items-center gap-2 md:gap-6">
          <span>No. {proformaData.numero || 'PREVIEW'}</span>
          <span>Date: {proformaData.dataEmissao || new Date().toLocaleDateString()}</span>
          <span>Valid Until: {proformaData.dataValidade || new Date().toLocaleDateString()}</span>
        </div>
      </div>

      {/* Blocos Exportador/Importador */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 text-xs">
        <div className="border border-gray-300 rounded-lg p-4">
          <h3 className="text-xs font-bold text-gray-800 mb-2 border-b border-gray-200 pb-1 uppercase tracking-wide">SELLER / EXPORTER</h3>
          <div className="space-y-1 text-xs">
            <div><span className="font-semibold">{proformaData.exportador?.nome || "__________"}</span></div>
            <div><span className="font-medium">Address:</span> {proformaData.exportador?.endereco || "__________"}</div>
            <div><span className="font-medium">Country:</span> {proformaData.exportador?.pais || "__________"}</div>
            <div><span className="font-medium">Tel:</span> {proformaData.exportador?.telefone || "__________"}</div>
            <div><span className="font-medium">Email:</span> {proformaData.exportador?.email || "__________"}</div>
          </div>
        </div>
        <div className="border border-gray-300 rounded-lg p-4">
          <h3 className="text-xs font-bold text-gray-800 mb-2 border-b border-gray-200 pb-1 uppercase tracking-wide">BUYER / IMPORTER</h3>
          <div className="space-y-1 text-xs">
            <div><span className="font-semibold">{proformaData.cliente?.nome || "__________"}</span></div>
            <div><span className="font-medium">CNPJ/CPF:</span> {proformaData.cliente?.documento || "__________"}</div>
            <div><span className="font-medium">Address:</span> {proformaData.cliente?.endereco || "__________"}</div>
            <div><span className="font-medium">Postal Code:</span> {proformaData.cliente?.cep || "__________"}</div>
            <div><span className="font-medium">Country:</span> {proformaData.cliente?.pais || "__________"}</div>
            <div><span className="font-medium">Tel:</span> {proformaData.cliente?.telefone || "__________"}</div>
            <div><span className="font-medium">Email:</span> {proformaData.cliente?.email || "__________"}</div>
          </div>
        </div>
      </div>

      {/* Configurações Comerciais */}
      {/*
      <div className="bg-gray-50 border border-gray-300 rounded-lg p-4 mb-8">
        <h3 className="text-lg font-bold text-gray-800 mb-3 border-b border-gray-200 pb-2">
          COMMERCIAL TERMS
        </h3>
        <div className="grid grid-cols-3 gap-6">
          <div>
            <p className="text-sm text-gray-600"><strong>Currency:</strong></p>
            <p className="font-semibold">{proformaData.configuracao.moeda}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600"><strong>Incoterm:</strong></p>
            <p className="font-semibold">{proformaData.configuracao.incoterm}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600"><strong>Port:</strong></p>
            <p className="font-semibold">{proformaData.configuracao.porto}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600"><strong>Delivery:</strong></p>
            <p className="font-semibold">{proformaData.configuracao.condicaoEntrega}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600"><strong>Payment:</strong></p>
            <p className="font-semibold">{proformaData.configuracao.tipoPagamento}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600"><strong>Total CBM:</strong></p>
            <p className="font-semibold">{calcularCBMTotal().toFixed(2)} m³</p>
          </div>
        </div>
      </div>
      */}

      {/* Informações Principais */}
      <div className="p-4 text-xs">
        {/* Informações da Proforma */}
        <div className="text-xs font-medium mb-1">
          Payment Terms: {proformaData.configuracao?.tipoPagamento || ''}
        </div>

        {/* Tabela de Produtos */}
        <div className="mb-4">
          <table key={proformaData.items?.length || 0} className="w-full border-collapse border text-xs">
            <thead>
              <tr className="bg-blue-900 text-white">
                <th className="border border-white p-1 text-xs font-medium">ITEM</th>
                <th className="border border-white p-1 text-xs font-medium">DESCRIPTION</th>
                <th className="border border-white p-1 text-xs font-medium">NCM</th>
                <th className="border border-white p-1 text-xs font-medium">NW</th>
                <th className="border border-white p-1 text-xs font-medium">CBM</th>
                <th className="border border-white p-1 text-xs font-medium">QTY</th>
                <th className="border border-white p-1 text-xs font-medium">UNIT PRICE</th>
                <th className="border border-white p-1 text-xs font-medium">AMOUNT</th>
              </tr>
            </thead>
            <tbody>
              {(proformaData.items || []).map((item, index) => (
                <tr key={index} className="border">
                  <td className="border p-1 text-xs text-center">{item.itemNo || index + 1}</td>
                  <td className="border p-1 text-xs">
                    <div className="text-xs">{item.descricao || item.name || '-'}</div>
                    {item.modelo && <div className="text-gray-600 text-xs">Model: {item.modelo}</div>}
                  </td>
                  <td className="border p-1 text-xs text-center">{item.ncm || "-"}</td>
                  <td className="border p-1 text-xs text-center">-</td>
                  <td className="border p-1 text-xs text-center">{(Number(item.cbmUnitario ?? 0) * Number(item.quantidade ?? item.quantity ?? 0)).toFixed(2)}</td>
                  <td className="border p-1 text-xs text-center">{item.quantidade ?? item.quantity ?? 0}</td>
                  <td className="border p-1 text-xs text-center">
                    {proformaData.configuracao?.moeda || 'USD'} {Number(item.precoUnitario || item.unitPrice || 0).toFixed(2)}
                  </td>
                  <td className="border p-1 text-xs text-center">
                    {proformaData.configuracao?.moeda || 'USD'} {(Number(item.quantidade ?? item.quantity ?? 0) * Number(item.precoUnitario || item.unitPrice || 0)).toFixed(2)}
                  </td>
                </tr>
              ))}

              {/* Frete (só aparece para CIF/CFR) */}
              {proformaData.frete && proformaData.frete.valor > 0 && (
                <tr className="border bg-yellow-50">
                  <td className="border p-1 text-xs text-center font-medium">FRT</td>
                  <td className="border p-1 text-xs">
                    <div className="font-medium text-xs">{proformaData.frete.descricao || 'Freight'}</div>
                    <div className="text-gray-600 text-xs">
                      {proformaData.frete.origem || ''} → {proformaData.frete.destino || ''}
                    </div>
                  </td>
                  <td className="border p-1 text-xs text-center">-</td>
                  <td className="border p-1 text-xs text-center">-</td>
                  <td className="border p-1 text-xs text-center">-</td>
                  <td className="border p-1 text-xs text-center">1</td>
                  <td className="border p-1 text-xs text-center">
                    {proformaData.configuracao?.moeda || 'USD'} {proformaData.frete.valor.toFixed(2)}
                  </td>
                  <td className="border p-1 text-xs text-center font-medium">
                    {proformaData.configuracao?.moeda || 'USD'} {proformaData.frete.valor.toFixed(2)}
                  </td>
                </tr>
              )}

              {/* Serviços */}
              {(proformaData.servicos || []).map((servico, index) => (
                <tr key={`servico-${index}`} className="border bg-green-50">
                  <td className="border p-1 text-xs text-center font-medium">{proformaData.items?.length + index + 1}</td>
                  <td className="border p-1 text-xs">
                    <div className="font-medium text-xs">{servico.descricao || 'Service'}</div>
                    <div className="text-gray-600 text-xs">Service</div>
                  </td>
                  <td className="border p-1 text-xs text-center">-</td>
                  <td className="border p-1 text-xs text-center">-</td>
                  <td className="border p-1 text-xs text-center">-</td>
                  <td className="border p-1 text-xs text-center">{servico.quantidade || 1}</td>
                  <td className="border p-1 text-xs text-center">
                    {proformaData.configuracao?.moeda || 'USD'} {Number(servico.precoUnitario || 0).toFixed(2)}
                  </td>
                  <td className="border p-1 text-xs text-center font-medium">
                    {proformaData.configuracao?.moeda || 'USD'} {(Number(servico.quantidade || 1) * Number(servico.precoUnitario || 0)).toFixed(2)}
                  </td>
                </tr>
              ))}

              {/* Total */}
              <tr className="border bg-gray-100 font-medium">
                <td className="border p-1 text-xs text-center">TOTAL</td>
                <td className="border p-1 text-xs text-center">-</td>
                <td className="border p-1 text-xs text-center">-</td>
                <td className="border p-1 text-xs text-center">-</td>
                <td className="border p-1 text-xs text-center">{getCBMTotal().toFixed(2)}</td>
                <td className="border p-1 text-xs text-center">
                  {(() => {
                    const soma = (proformaData.items || []).reduce(
                      (acc, item) => acc + Number(item.quantity ?? item.quantidade ?? 0),
                      0
                    );
                    return soma;
                  })()}
                </td>
                <td className="border p-1 text-xs text-center">-</td>
                <td className="border p-1 text-xs text-center font-bold">
                  {proformaData.configuracao?.moeda || 'USD'} {(() => {
                    const itemsTotal = (proformaData.items || []).reduce((acc, item) => acc + (Number(item.quantidade ?? item.quantity ?? 0) * Number(item.precoUnitario || item.unitPrice || 0)), 0);
                    const servicesTotal = (proformaData.servicos || []).reduce((acc, servico) => acc + (Number(servico.quantidade || 1) * Number(servico.precoUnitario || 0)), 0);
                    return (itemsTotal + servicesTotal).toFixed(2);
                  })()}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Observações */}
        <div className="mb-4">
          <h3 className="bg-blue-900 text-white p-1.5 text-xs font-medium">Additional Notes:</h3>
          <div className="border border-t-0 p-3 text-xs">
            <div className="text-xs space-y-1">
              {proformaData.configuracao?.observacoes && (
                <div>
                  <p className="font-medium text-xs">Additional Notes:</p>
                  <p className="whitespace-pre-wrap text-xs">{proformaData.configuracao.observacoes}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Informações Bancárias Completas */}
        <div className="mb-4">
          <h3 className="bg-blue-900 text-white p-1.5 text-xs font-medium">**BANKING INFORMATION**</h3>
          <div className="border border-t-0 p-3 text-xs">
            <div className="text-xs space-y-2">{proformaData.dadosBancarios ? renderDadosBancarios() : <div>No banking information available</div>}</div>
          </div>
        </div>

        {/* NOVA SEÇÃO: Tabela de Fabricantes/Suppliers */}
        {fabricantes && fabricantes.length > 0 && (
          <div className="mb-4">
            <h3 className="bg-blue-900 text-white p-1.5 text-xs font-medium">**MANUFACTURERS / SUPPLIERS**</h3>
            <div className="border border-t-0">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border p-1 text-xs font-medium text-left">ITEMS</th>
                    <th className="border p-1 text-xs font-medium text-left">MANUFACTURER / SUPPLIER</th>
                    <th className="border p-1 text-xs font-medium text-left">ADDRESS</th>
                    <th className="border p-1 text-xs font-medium text-left">CONTACT</th>
                  </tr>
                </thead>
                <tbody>
                  {fabricantes.map((fabricante, index) => (
                    <tr key={index} className="border">
                      <td className="border p-1 text-xs">{fabricante.produtos?.join(", ") || ''}</td>
                      <td className="border p-1 text-xs font-medium">{fabricante.nome || ''}</td>
                      <td className="border p-1 text-xs">{fabricante.endereco || ''}</td>
                      <td className="border p-1 text-xs">
                        {fabricante.telefone && <div>Tel: {fabricante.telefone}</div>}
                        {fabricante.email && <div>Email: {fabricante.email}</div>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Assinaturas */}
        <div className="border text-xs">
          <h3 className="bg-blue-900 text-white p-1.5 text-xs font-medium text-center">AUTHORISED SIGNATORY</h3>
          <div className="grid grid-cols-3 gap-0">
            <div className="border-r p-3 text-center min-h-[80px]">
              <div className="text-xs font-medium mb-1">PURCHASE ORDER TERMS AND CONDITIONS</div>
              <div className="text-xs">COMPLIANT WITH THE SUPPLY AGREEMENT</div>
              <div className="text-xs">AS AGREED BETWEEN THE TWO PARTIES</div>
            </div>
            <div className="border-r p-3 text-center min-h-[80px]">
              <div className="text-xs font-medium mb-1">SELLER SIGNATURE:</div>
              <div className="mt-4">
                {proformaData.exportador?.carimbo_url && (
                  <img 
                    src={proformaData.exportador.carimbo_url} 
                    alt="Carimbo do Exportador" 
                    className="h-12 w-auto mx-auto object-contain"
                  />
                )}
              </div>
            </div>
            <div className="p-3 text-center min-h-[80px]">
              <div className="text-xs font-medium mb-1">PURCHASER SIGNATURE:</div>
            </div>
          </div>
        </div>

        {/* Após a tabela de produtos, adicione: */}
        <div className="text-xs font-medium my-2 text-center">
          Price Term: {proformaData.configuracao?.incoterm || ''} &nbsp;|&nbsp;
          Loading Port: {proformaData.loadingPortName || proformaData.configuracao?.porto || ''} &nbsp;|&nbsp;
          Destination Port: {proformaData.destinationPortName || proformaData.configuracao?.porto || ''} &nbsp;|&nbsp;
          Currency: {proformaData.configuracao?.moeda || 'USD'} &nbsp;|&nbsp;
          Payment Terms: {proformaData.configuracao?.tipoPagamento || ''}
        </div>
      </div>
    </div>
  )
}
