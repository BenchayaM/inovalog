"use client"

import React from "react";
import { toWords } from 'number-to-words';

interface ProformaPreviewModel1Props {
  proformaData: {
    numero: string;
    dataEmissao: string;
    dataValidade: string;
    exportador: {
      nome: string;
      endereco: string;
      telefone: string;
      email: string;
      website?: string;
      logo?: string;
      carimbo_url?: string;
      pais?: string;
      cnpj?: string;
      razaoSocial?: string;
      companyName?: string;
      nome_empresa?: string;
      logo_url?: string;
      [key: string]: any;
    };
    cliente: {
      nome: string;
      endereco: string;
      telefone: string;
      email: string;
      attn: string;
      documento: string;
      cep: string;
      pais: string;
      [key: string]: any;
    };
    configuracao: {
      moeda: string;
      incoterm: string;
      porto: string;
      condicaoEntrega: string;
      tipoPagamento: string;
      observacoes: string;
      portoEmbarque?: string;
      portoDestino?: string;
    };
    items: Array<{
      itemNo: string;
      descricao: string;
      modelo: string;
      quantidade: number;
      unidade: string;
      precoUnitario: number;
      qtyPerCtn: number;
      totalCtns: number;
      cbmUnitario: number;
      observacoes: string;
      ncm?: string;
      pesoUnitario?: number;
      pesoTotal?: number;
    }>;
    servicos?: Array<{
      codigo: string;
      descricao: string;
      quantidade: number;
      precoUnitario: number;
      total: number;
    }>;
    dadosBancarios: {
      beneficiario: string;
      nomeBanco: string;
      enderecoBanco: string;
      numeroConta: string;
      swift: string;
      iban?: string;
      bankingInformation?: string;
      [key: string]: any;
    };
    totais: {
      subtotal: number;
      totalServicos: number;
      valorTotal: number;
      pesoTotal: number;
      cbmTotal: number;
    };
    frete?: {
      descricao: string;
      valor: number;
      origem: string;
      destino: string;
      observacoes?: string;
    };
    orderNumber?: string;
  };
}

export default function ProformaPreviewModel1({ proformaData }: ProformaPreviewModel1Props) {

  const formatCurrencyNoSymbol = (value: any) => {
    const num = Number(value);
    if (isNaN(num) || value === null || value === undefined) return "0.00";
    return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  const formatNumber = (value: any, decimals: number = 2) => {
    const num = Number(value);
    if (isNaN(num) || value === null || value === undefined) return "0.00";
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(num);
  };

  const calcularTotalItem = (item: any) => {
    const quantidade = Number(item.quantidade) || 0;
    const precoUnitario = Number(item.precoUnitario) || 0;
    return quantidade * precoUnitario;
  };

  const calcularSubtotal = () => {
    return proformaData.items.reduce((acc, item) => acc + calcularTotalItem(item), 0);
  };

  const calcularTotalGeral = () => {
    const subtotal = calcularSubtotal();
    const totalFrete = Number(proformaData.frete?.valor) || 0;
    return subtotal + totalFrete;
  };

  const calcularPesoTotal = () => {
    return proformaData.items.reduce((acc, item) => {
      const quantidade = Number(item.quantidade) || 0;
      const pesoUnitario = Number(item.pesoUnitario) || 0;
      const pesoTotal = Number(item.pesoTotal) || 0;
      const pesoItem = pesoTotal || (pesoUnitario * quantidade);
      return acc + pesoItem;
    }, 0);
  };

  const calcularCBMTotal = () => {
    return proformaData.items.reduce((acc, item) => {
      const quantidade = Number(item.quantidade) || 0;
      const cbmUnitario = Number(item.cbmUnitario) || 0;
      return acc + (cbmUnitario * quantidade);
    }, 0);
  };

  // Após a tabela de produtos/serviços e ANTES do bloco de informações bancárias:
  const totalAmount = calcularSubtotal() + (proformaData.servicos ? proformaData.servicos.reduce((acc, s) => acc + (Number(s.total) || 0), 0) : 0) + (Number(proformaData.frete?.valor) || 0);
  const safeTotalAmount = Number(totalAmount) || 0;
  const totalInWords = safeTotalAmount > 0 ? toWords(safeTotalAmount).replace(/\b\w/g, c => c.toUpperCase()) : "ZERO";

  return (
    <div style={{ width: 794, margin: '0 auto', background: '#fff', padding: 32 }}>
      {/* Cabeçalho com Logo e Dados do Exportador */}
      <div className="flex flex-col items-center mb-4">
        {proformaData.exportador.logo_url || proformaData.exportador.logo ? (
          <img
            src={
              proformaData.exportador.logo_url
                ? proformaData.exportador.logo_url
                : (proformaData.exportador.logo && (proformaData.exportador.logo.startsWith('/')
                  ? proformaData.exportador.logo
                  : `/exporters-logos/${proformaData.exportador.logo}`))
            }
            alt="Logo Exportador"
            className="h-32 object-contain mb-2"
            style={{ maxWidth: 180 }}
            onError={e => (e.currentTarget.style.display = 'none')}
          />
        ) : (
          <div className="h-20 mb-2 flex items-center justify-center text-gray-300" style={{maxWidth: 180}}>[LOGO]</div>
        )}
        <div className="text-2xl font-bold mb-1 text-center">
          {proformaData.exportador.nome_empresa || proformaData.exportador.nome || proformaData.exportador.razaoSocial || proformaData.exportador.companyName || "[EXPORTER NAME]"}
        </div>
        {proformaData.exportador.endereco && (
          <div style={{ whiteSpace: 'pre-line', textAlign: 'center', marginBottom: 8 }}>
            {proformaData.exportador.endereco}
          </div>
        )}
        {(proformaData.exportador.telefone || proformaData.exportador.email) && (
          <div style={{ fontSize: 14, textAlign: 'center' }}>
            {proformaData.exportador.telefone && <>Tel: {proformaData.exportador.telefone}</>}
            {proformaData.exportador.telefone && proformaData.exportador.email && ' | '}
            {proformaData.exportador.email && <>Email: {proformaData.exportador.email}</>}
            {proformaData.exportador.website && <> - {proformaData.exportador.website}</>}
          </div>
        )}
        {/* PROFORMA INVOICE centralizado */}
        <div style={{ fontSize: 32, textAlign: 'center', fontWeight: 'bold', marginTop: 8 }}>
          PROFORMA INVOICE
        </div>
        {/* Order Reference abaixo do PROFORMA INVOICE */}
        {proformaData.orderNumber && (
          <div style={{ fontSize: 12, color: '#6b7280', textAlign: 'center', marginTop: 2, marginBottom: 12 }}>
            Order Reference: {proformaData.orderNumber}
          </div>
        )}
      </div>

      {/* Informações do Comprador */}
      <div className="mb-4">
        {/* Linha superior: BUYER / IMPORTER à esquerda, PROFORMA INVOICE: PREVIEW ou número à direita */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="text-lg font-bold text-gray-800 mb-2 pb-1">
            BUYER / IMPORTER
          </div>
          <div style={{ fontWeight: 'bold', fontSize: 16, minWidth: 220, textAlign: 'right', marginBottom: 2 }}>
            PROFORMA INVOICE: {proformaData.numero && proformaData.numero !== 'PREVIEW' ? proformaData.numero : 'PREVIEW'}
          </div>
        </div>
        {/* Linha cinza horizontal em toda a extensão */}
        <div style={{ borderBottom: '2px solid #d1d5db', width: '100%', marginBottom: 8 }} />
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="font-semibold">{proformaData.cliente.nome}</div>
            <div>{proformaData.cliente.endereco}</div>
            {proformaData.cliente.cep && <div>Postal Code: {proformaData.cliente.cep}</div>}
            {proformaData.cliente.pais && <div>Country: {proformaData.cliente.pais}</div>}
          </div>
          <div>
            {proformaData.cliente.attn && <div><strong>Attn:</strong> {proformaData.cliente.attn}</div>}
            <div><strong>Tel:</strong> {proformaData.cliente.telefone}</div>
            <div><strong>Email:</strong> {proformaData.cliente.email}</div>
            {proformaData.cliente.documento && (
              <div>
                <strong>
                  {proformaData.cliente.documento.replace(/\D/g, '').length === 11
                    ? 'CPF:'
                    : proformaData.cliente.documento.replace(/\D/g, '').length === 14
                      ? 'CNPJ:'
                      : 'Document:'}
                </strong> {proformaData.cliente.documento}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Commercial Terms abaixo do importador */}
      <div className="mb-4">
        <div className="text-lg font-bold text-gray-800 mb-2 border-b border-gray-300 pb-1">
          COMMERCIAL TERMS
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div><strong>Currency:</strong> {proformaData.configuracao.moeda}</div>
            <div><strong>Incoterm:</strong> {proformaData.configuracao.incoterm}</div>
            <div><strong>Port of Loading:</strong> {proformaData.configuracao.portoEmbarque || '-'}</div>
            <div><strong>Port of Destination:</strong> {proformaData.configuracao.portoDestino || '-'}</div>
          </div>
          <div>
            <div><strong>Payment Terms:</strong> {proformaData.configuracao.tipoPagamento}</div>
            <div><strong>Delivery:</strong> {proformaData.configuracao.condicaoEntrega}</div>
            <div><strong>Validity:</strong> {proformaData.dataValidade}</div>
          </div>
        </div>
      </div>

      {/* Tabela de Produtos */}
      <div className="mb-6 overflow-x-auto">
        <table className="w-full border-collapse border border-gray-400 text-sm" style={{ width: '100%' }}>
          <thead>
            <tr>
              <th style={{ width: 32, borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#4B1818', color: '#fff' }}>Item</th>
              <th style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#4B1818', color: '#fff' }}>Product Description</th>
              <th style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#4B1818', color: '#fff' }}>NCM</th>
              <th style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#4B1818', color: '#fff' }}>Qty</th>
              <th style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#4B1818', color: '#fff' }}>Unit Price</th>
              <th style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#4B1818', color: '#fff' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {proformaData.items.map((item, idx) => (
              <React.Fragment key={idx}>
                <tr>
                  <td style={{ textAlign: 'center', borderLeft: '1px solid #888', borderRight: '1px solid #888' }}>{idx + 1}</td>
                  <td style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888' }}>{(item as any).nome || item.descricao || '-'}</td>
                  <td style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888' }}>{item.ncm || '-'}</td>
                  <td style={{ textAlign: 'center', borderLeft: '1px solid #888', borderRight: '1px solid #888' }}>{item.quantidade}</td>
                  <td style={{ textAlign: 'right', borderLeft: '1px solid #888', borderRight: '1px solid #888' }}>{formatCurrencyNoSymbol(item.precoUnitario)}</td>
                  <td style={{ textAlign: 'right', borderLeft: '1px solid #888', borderRight: '1px solid #888' }}>{formatCurrencyNoSymbol(item.quantidade * item.precoUnitario)}</td>
                </tr>
                {/* Linha de subtotal após o último produto */}
                {idx === proformaData.items.length - 1 && (
                  <tr>
                    <td colSpan={4} style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888', fontWeight: 'bold', textAlign: 'right', background: '#f3f4f6' }}>Subtotal</td>
                    <td style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#f3f4f6' }}></td>
                    <td style={{ textAlign: 'right', borderLeft: '1px solid #888', borderRight: '1px solid #888', fontWeight: 'bold', background: '#f3f4f6' }}>{formatCurrencyNoSymbol(calcularSubtotal())}</td>
                  </tr>
                )}
                {idx < proformaData.items.length - 1 && (
                  <tr>
                    <td colSpan={6} style={{padding:0}}><hr style={{margin:0, borderColor:'#e5e7eb', borderWidth:'1px 0 0 0'}} /></td>
                  </tr>
                )}
              </React.Fragment>
            ))}
            {/* Serviços (sem número de item) */}
            {proformaData.servicos && proformaData.servicos.length > 0 && proformaData.servicos.map((servico, idx) => (
              <tr key={`servico-${idx}`}> 
                <td style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888' }}></td>
                <td style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888' }}>{servico.descricao}</td>
                <td style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888' }}>-</td>
                <td style={{ textAlign: 'center', borderLeft: '1px solid #888', borderRight: '1px solid #888' }}>{servico.quantidade}</td>
                <td style={{ textAlign: 'right', borderLeft: '1px solid #888', borderRight: '1px solid #888' }}>{formatCurrencyNoSymbol(servico.precoUnitario)}</td>
                <td style={{ textAlign: 'right', borderLeft: '1px solid #888', borderRight: '1px solid #888' }}>{formatCurrencyNoSymbol(servico.total)}</td>
              </tr>
            ))}
            {/* Linha Total Amount após o último serviço/frete */}
            {(proformaData.servicos && proformaData.servicos.length > 0) || proformaData.frete ? (
              <tr>
                <td colSpan={4} style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888', fontWeight: 'bold', textAlign: 'right', background: '#f3f4f6' }}>Total Amount</td>
                <td style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#f3f4f6' }}></td>
                <td style={{ textAlign: 'right', borderLeft: '1px solid #888', borderRight: '1px solid #888', fontWeight: 'bold', background: '#f3f4f6' }}>{formatCurrencyNoSymbol(calcularSubtotal() + (proformaData.servicos ? proformaData.servicos.reduce((acc, s) => acc + (s.total || 0), 0) : 0) + (proformaData.frete?.valor || 0))}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {/* Valor por extenso */}
      <div className="mb-4 text-base font-semibold">
        Amount in words: {totalInWords} US dollars
      </div>

      {/* Dados Bancários */}
      {proformaData.dadosBancarios && proformaData.dadosBancarios.bankingInformation && (
        <div className="mb-6">
          <div className="text-lg font-bold text-gray-800 mb-2 border-b border-gray-300 pb-1">
            Banking Information
          </div>
          <div className="text-sm bg-gray-50 p-3 rounded whitespace-pre-line">
            {proformaData.dadosBancarios.bankingInformation}
          </div>
        </div>
      )}

      {/* Observações Especiais */}
      {proformaData.configuracao.observacoes && (
        <div className="mb-6">
          <div className="text-lg font-bold text-gray-800 mb-2 border-b border-gray-300 pb-1">
            SPECIAL TERMS & CONDITIONS
          </div>
          <div className="text-sm bg-gray-50 p-3 rounded">
            {proformaData.configuracao.observacoes}
          </div>
        </div>
      )}

      {/* Rodapé com Assinaturas */}
      <div className="flex justify-between items-end mt-8">
        <div className="text-xs text-gray-600">
          <div>This proforma invoice is valid for 30 days from the date of issue.</div>
          <div>All bank charges outside Brazil are for buyer's account.</div>
        </div>
        <div className="flex items-center space-x-8">
          {proformaData.exportador.carimbo_url && (
            <div className="text-center">
              <img 
                src={proformaData.exportador.carimbo_url} 
                alt="Company Stamp" 
                className="h-16 object-contain mb-2"
              />
            </div>
          )}
          <div className="text-center">
            <div className="border-t border-gray-400 w-32 mb-2"></div>
            <div className="text-sm font-semibold">Authorized Signature</div>
            <div className="text-xs text-gray-600">Seller/Exporter</div>
          </div>
        </div>
      </div>
    </div>
  );
} 