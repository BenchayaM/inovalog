"use client"
import React, { useState } from "react";
import { toWords } from 'number-to-words';

interface ProformaPreviewModel1Props {
  proformaData: any;
  isPopup?: boolean;
  numero?: string; // Novo: número explícito opcional
}

export default function ProformaPreviewModel1(props: ProformaPreviewModel1Props) {
  const { proformaData, isPopup, numero } = props;
  const [logoError, setLogoError] = useState(false);
  const [stampError, setStampError] = useState(false);

  // Garantir que o número da proforma sempre aparece corretamente
  let numeroProforma = numero || proformaData?.numero;
  if ((!numeroProforma || numeroProforma === 'PREVIEW') && typeof window !== 'undefined') {
    const pathParts = window.location.pathname.split('/');
    const proformaFromUrl = pathParts.find(part => part.startsWith('PI-'));
    if (proformaFromUrl) {
      numeroProforma = proformaFromUrl;
    }
  }
  // Nunca mostrar vazio em documentos reais
  const numeroProformaExibido = numeroProforma && numeroProforma !== 'PREVIEW' ? numeroProforma : '-';

  // Função para calcular quantos itens cabem por página
  const calculateItemsPerPage = () => {
    // Estimativa baseada no tamanho da fonte e altura da linha
    const itemHeight = 30; // altura estimada por item em pixels
    const availableHeight = 800; // altura disponível em pixels (A4 - margens)
    return Math.floor(availableHeight / itemHeight);
  };

  // Função para dividir itens em páginas se necessário
  const splitItemsIntoPages = (items: any[]) => {
    const itemsPerPage = calculateItemsPerPage();
    const pages: any[][] = [];
    
    for (let i = 0; i < items.length; i += itemsPerPage) {
      pages.push(items.slice(i, i + itemsPerPage));
    }
    
    return pages;
  };

  // DEBUG: Log completo dos dados recebidos
  console.log("[DEBUG] ProformaPreviewModel1 - Dados recebidos:", proformaData);
  console.log("[DEBUG] ProformaPreviewModel1 - Items:", proformaData?.items);
  console.log("[DEBUG] ProformaPreviewModel1 - Exportador:", proformaData?.exportador);
  console.log("[DEBUG] ProformaPreviewModel1 - Cliente:", proformaData?.cliente);
  console.log("[DEBUG] ProformaPreviewModel1 - Configuração:", proformaData?.configuracao);
  console.log("[DEBUG] ProformaPreviewModel1 - Número original:", proformaData?.numero);
  console.log("[DEBUG] ProformaPreviewModel1 - Número corrigido:", numeroProforma);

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
    const quantidade = Number(item.quantity ?? item.quantidade ?? 0);
    // Usa valorProforma se existir e não for null, senão precoUnitario
    const preco = (item.valorProforma !== undefined && item.valorProforma !== null) ? Number(item.valorProforma) : Number(item.precoUnitario ?? item.unitPrice ?? 0) || 0;
    return quantidade * preco;
  };

  const calcularSubtotal = () => {
    if (!proformaData || !Array.isArray(proformaData.items)) return 0;
    return proformaData.items.reduce((acc, item) => acc + calcularTotalItem(item), 0);
  };

  const calcularTotalServicos = () => {
    if (!proformaData || !Array.isArray(proformaData.servicos) || proformaData.servicos.length === 0) return 0;
    return proformaData.servicos.reduce((acc, servico) => acc + (Number(servico.total) || 0), 0);
  };

  const calcularTotalGeral = () => {
    const subtotal = calcularSubtotal();
    const totalServicos = calcularTotalServicos();
    const totalFrete = proformaData && proformaData.frete ? Number(proformaData.frete.valor) || 0 : 0;
    return subtotal + totalServicos + totalFrete;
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

  // Calcular total final para extenso
  const totalAmount = calcularTotalGeral();
  const safeTotalAmount = Number(totalAmount) || 0;
  const totalInWords = safeTotalAmount > 0 ? toWords(safeTotalAmount).replace(/\b\w/g, c => c.toUpperCase()) : "ZERO";

  // Verificar se há informações bancárias
  // Não precisa mais de hasBankingInfo, só bankingInformation

  // Estilos condicionais baseados no contexto
  const containerStyle = isPopup 
    ? { 
        width: '100%', 
        maxWidth: '100%', 
        margin: '0 auto', 
        background: '#fff', 
        padding: '4px 8px 8px 4px', 
        fontSize: 12, 
        fontFamily: 'Arial, sans-serif', 
        marginTop: 0, 
        paddingTop: 0,
        boxSizing: 'border-box' as const
      }
    : { 
        width: 760, 
        margin: '0 auto', 
        background: '#fff', 
        padding: '4px 8px 8px 4px', 
        fontSize: 12, 
        fontFamily: 'Arial, sans-serif', 
        marginTop: 0, 
        paddingTop: 0 
      };

  return (
    <div style={{...containerStyle, pageBreakAfter: 'auto', orphans: 2, widows: 2}}>
      {/* Cabeçalho com Logo e Dados do Exportador */}
      <div className="flex flex-col items-center mb-1" style={{ marginTop: 0, marginBottom: 8 }}>
        {(proformaData && proformaData.exportador && (proformaData.exportador.logo_url || proformaData.exportador.logo)) && !logoError ? (
          <img
            src={
              proformaData.exportador.logo_url
                ? proformaData.exportador.logo_url
                : proformaData.exportador.logo
            }
            alt="Logo do Exportador"
            style={{ maxHeight: 60, maxWidth: 180, objectFit: 'contain', marginBottom: 4 }}
            onError={() => setLogoError(true)}
          />
        ) : null}
        <div className="text-xl font-bold mb-1 text-center" style={{ fontSize: 18, marginTop: 0 }}>
          {proformaData && proformaData.exportador
            ? (
              proformaData.exportador.nome_empresa ||
              proformaData.exportador.nome ||
              proformaData.exportador.razaoSocial ||
              proformaData.exportador.companyName ||
              "[EXPORTER NAME]"
            )
            : "[EXPORTER NAME]"}
        </div>
        {proformaData && proformaData.exportador && proformaData.exportador.endereco && (
          <div style={{ whiteSpace: 'pre-line', textAlign: 'center', marginBottom: 4, fontSize: 11, marginTop: 0 }}>
            {proformaData.exportador.endereco}
          </div>
        )}
        {proformaData && proformaData.exportador && (proformaData.exportador.telefone || proformaData.exportador.email) && (
          <div style={{ fontSize: 11, textAlign: 'center', marginTop: 0 }}>
            {proformaData.exportador.telefone && <>Tel: {proformaData.exportador.telefone}</>}
            {proformaData.exportador.telefone && proformaData.exportador.email && ' | '}
            {proformaData.exportador.email && <>Email: {proformaData.exportador.email}</>}
            {proformaData.exportador.website && <> - {proformaData.exportador.website}</>}
          </div>
        )}
        {/* PROFORMA INVOICE centralizado */}
        <div className="text-center mb-6">
          <h2 className="text-3xl font-bold text-blue-900 tracking-wide mb-1">PROFORMA INVOICE</h2>
          <div className="text-gray-700 text-base font-medium mb-2 flex flex-col md:flex-row justify-center items-center gap-2 md:gap-6">
            <span>No. {numeroProformaExibido}</span>
            <span>Date: {(proformaData && proformaData.dataEmissao) ? proformaData.dataEmissao : new Date().toLocaleDateString()}</span>
            <span>Valid Until: {(proformaData && proformaData.dataValidade) ? proformaData.dataValidade : new Date().toLocaleDateString()}</span>
          </div>
        </div>
        {/* Order Reference abaixo do PROFORMA INVOICE */}
        {proformaData && proformaData.orderNumber && (
          <div style={{ fontSize: 10, color: '#6b7280', textAlign: 'center', marginTop: 2, marginBottom: 8 }}>
            Order Reference: {proformaData.orderNumber}
          </div>
        )}
      </div>

      {/* Informações do Comprador */}
      <div className="mb-3">
        {/* Linha superior: BUYER / IMPORTER à esquerda, PROFORMA INVOICE: PREVIEW ou número à direita */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="text-lg font-bold text-gray-800 mb-2 pb-1">
            BUYER / IMPORTER
          </div>
          <div style={{ fontWeight: 'bold', fontSize: 16, minWidth: 220, textAlign: 'right', marginBottom: 2 }}>
            PROFORMA INVOICE: {numeroProformaExibido}
          </div>
        </div>
        {/* Linha cinza horizontal em toda a extensão */}
        <div style={{ borderBottom: '2px solid #d1d5db', width: '100%', marginBottom: 8 }} />
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="font-semibold">{proformaData && proformaData.cliente && proformaData.cliente.nome}</div>
            <div>{proformaData && proformaData.cliente && proformaData.cliente.endereco}</div>
            {proformaData && proformaData.cliente && proformaData.cliente.cep && <div>Postal Code: {proformaData.cliente.cep}</div>}
            {proformaData && proformaData.cliente && proformaData.cliente.cidade && <div>City: {proformaData.cliente.cidade}</div>}
            {proformaData && proformaData.cliente && proformaData.cliente.estado && <div>State: {proformaData.cliente.estado}</div>}
            {proformaData && proformaData.cliente && proformaData.cliente.pais && <div>Country: {proformaData.cliente.pais}</div>}
          </div>
          <div>
            {proformaData && proformaData.cliente && proformaData.cliente.attn && <div><strong>Attn:</strong> {proformaData.cliente.attn}</div>}
            <div><strong>Tel:</strong> {proformaData && proformaData.cliente && proformaData.cliente.telefone}</div>
            <div><strong>Email:</strong> {proformaData && proformaData.cliente && proformaData.cliente.email}</div>
            {proformaData && proformaData.cliente && proformaData.cliente.documento && (
              <div><strong>Documento:</strong> {proformaData.cliente.documento}</div>
            )}
          </div>
        </div>
      </div>

      {/* Commercial Terms abaixo do importador */}
      <div className="mb-3">
        <div className="text-lg font-bold text-gray-800 mb-2 border-b border-gray-300 pb-1">
          COMMERCIAL TERMS
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div><strong>Currency:</strong> {proformaData && proformaData.configuracao && proformaData.configuracao.moeda ? proformaData.configuracao.moeda : 'USD'}</div>
            <div><strong>Incoterm:</strong> {proformaData && proformaData.configuracao && proformaData.configuracao.incoterm}</div>
            <div><strong>Port of Loading:</strong> {proformaData && proformaData.configuracao && proformaData.configuracao.portoEmbarque || '-'}</div>
            <div><strong>Port of Destination:</strong> {proformaData && proformaData.configuracao && proformaData.configuracao.portoDestino || '-'}</div>
          </div>
          <div>
            <div><strong>Payment Terms:</strong> {proformaData && proformaData.configuracao && proformaData.configuracao.tipoPagamento}</div>
            <div><strong>Delivery:</strong> {proformaData && proformaData.configuracao && proformaData.configuracao.condicaoEntrega}</div>
            <div><strong>Validity:</strong> {proformaData && proformaData.dataValidade}</div>
          </div>
        </div>
      </div>

      {/* Tabela de Produtos */}
      <div className="mb-3" style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
        <table className="w-full border-collapse border border-gray-400 text-xs" style={{ width: '100%', fontSize: 10, tableLayout: 'fixed', minWidth: '100%', pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                      <thead>
              <tr>
                <th style={{ width: '8%', borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#4B1818', color: '#fff', padding: 4 }}>Item</th>
                <th style={{ width: '35%', borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#4B1818', color: '#fff', padding: 4 }}>Product Description</th>
                <th style={{ width: '15%', borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#4B1818', color: '#fff', padding: 4 }}>NCM</th>
                <th style={{ width: '10%', borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#4B1818', color: '#fff', padding: 4 }}>Qty</th>
                <th style={{ width: '15%', borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#4B1818', color: '#fff', padding: 4 }}>Unit Price</th>
                <th style={{ width: '17%', borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#4B1818', color: '#fff', padding: 4 }}>Total</th>
              </tr>
            </thead>
          <tbody>
            {proformaData && Array.isArray(proformaData.items) ? (
              proformaData.items.map((item, idx) => (
                <React.Fragment key={idx}>
                  <tr style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                    <td style={{ width: '8%', textAlign: 'center', borderLeft: '1px solid #888', borderRight: '1px solid #888', padding: 4, pageBreakInside: 'avoid', breakInside: 'avoid' }}>{idx + 1}</td>
                    <td style={{ width: '35%', borderLeft: '1px solid #888', borderRight: '1px solid #888', padding: 4, whiteSpace: 'normal', wordBreak: 'break-word', pageBreakInside: 'avoid', breakInside: 'avoid' }}>{item.descricao || item.name || '-'}</td>
                    <td style={{ width: '15%', borderLeft: '1px solid #888', borderRight: '1px solid #888', padding: 4, pageBreakInside: 'avoid', breakInside: 'avoid' }}>{item.ncm || '-'}</td>
                    <td style={{ width: '10%', textAlign: 'center', borderLeft: '1px solid #888', borderRight: '1px solid #888', padding: 4, pageBreakInside: 'avoid', breakInside: 'avoid' }}>{item.quantidade ?? item.quantity ?? 0}</td>
                    <td style={{ width: '15%', textAlign: 'right', borderLeft: '1px solid #888', borderRight: '1px solid #888', padding: 4, pageBreakInside: 'avoid', breakInside: 'avoid' }}>{formatCurrencyNoSymbol(item.precoUnitario ?? item.unitPrice ?? 0)}</td>
                    <td style={{ width: '17%', textAlign: 'right', borderLeft: '1px solid #888', borderRight: '1px solid #888', padding: 4, pageBreakInside: 'avoid', breakInside: 'avoid' }}>{formatCurrencyNoSymbol((item.quantidade ?? item.quantity ?? 0) * (item.valorProforma !== undefined && item.valorProforma !== null ? item.valorProforma : (item.precoUnitario ?? item.unitPrice ?? 0)))}</td>
                  </tr>
                  {/* Rodapé de totais ajustado conforme presença de serviços */}
                  {idx === proformaData.items.length - 1 && (
                    proformaData.servicos && proformaData.servicos.length > 0 ? (
                      <>
                        <tr>
                          <td colSpan={3} style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888', fontWeight: 'bold', textAlign: 'right', background: '#f3f4f6', padding: 4 }}>Subtotal</td>
                          <td style={{ textAlign: 'center', borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#f3f4f6', padding: 4 }}>
                            {(() => {
                              const soma = proformaData.items.reduce((acc, item) => acc + Number(item.quantity ?? item.quantidade ?? 0), 0);
                              console.log("Soma quantidade (model1):", soma, proformaData.items);
                              return soma;
                            })()}
                          </td>
                          <td style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#f3f4f6', padding: 4 }}></td>
                          <td style={{ textAlign: 'right', borderLeft: '1px solid #888', borderRight: '1px solid #888', fontWeight: 'bold', background: '#f3f4f6', padding: 4 }}>
                            {formatCurrencyNoSymbol(
                              proformaData.items.reduce(
                                (acc, item) =>
                                  acc + ((item.quantidade ?? item.quantity ?? 0) * (item.valorProforma !== undefined && item.valorProforma !== null ? item.valorProforma : (item.precoUnitario ?? item.unitPrice ?? 0))),
                                0
                              )
                            )}
                          </td>
                        </tr>
                      </>
                    ) : (
                      <tr>
                        <td colSpan={3} style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888', fontWeight: 'bold', textAlign: 'right', background: '#f3f4f6', padding: 4 }}>Total</td>
                        <td style={{ textAlign: 'center', borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#f3f4f6', padding: 4 }}>
                          {proformaData.items.reduce((acc, item) => acc + Number(item.quantity ?? item.quantidade ?? 0), 0)}
                        </td>
                        <td style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#f3f4f6', padding: 4 }}></td>
                        <td style={{ textAlign: 'right', borderLeft: '1px solid #888', borderRight: '1px solid #888', fontWeight: 'bold', background: '#f3f4f6', padding: 4 }}>
                          {formatCurrencyNoSymbol(
                            proformaData.items.reduce(
                              (acc, item) =>
                                acc + ((item.quantidade ?? item.quantity ?? 0) * (item.valorProforma !== undefined && item.valorProforma !== null ? item.valorProforma : (item.precoUnitario ?? item.unitPrice ?? 0))),
                              0
                            )
                          )}
                        </td>
                      </tr>
                    )
                  )}
                  {idx < proformaData.items.length - 1 && (
                    <tr>
                      <td colSpan={6} style={{padding:0}}><hr style={{margin:0, borderColor:'#e5e7eb', borderWidth:'1px 0 0 0'}} /></td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            ) : (
              <tr><td colSpan={8} style={{ textAlign: 'center', color: '#888' }}>Nenhum item encontrado</td></tr>
            )}
            {/* Serviços (sem número de item) */}
            {proformaData && Array.isArray(proformaData.servicos) && proformaData.servicos.length > 0 && proformaData.servicos.map((servico, idx) => (
              <tr key={`servico-${idx}`} style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}> 
                <td style={{ width: '8%', borderLeft: '1px solid #888', borderRight: '1px solid #888', padding: 4, pageBreakInside: 'avoid', breakInside: 'avoid' }}></td>
                <td style={{ width: '35%', borderLeft: '1px solid #888', borderRight: '1px solid #888', padding: 4, pageBreakInside: 'avoid', breakInside: 'avoid' }}>{servico.descricao}</td>
                <td style={{ width: '15%', borderLeft: '1px solid #888', borderRight: '1px solid #888', padding: 4, pageBreakInside: 'avoid', breakInside: 'avoid' }}>-</td>
                <td style={{ width: '10%', textAlign: 'center', borderLeft: '1px solid #888', borderRight: '1px solid #888', padding: 4, pageBreakInside: 'avoid', breakInside: 'avoid' }}>{servico.quantidade}</td>
                <td style={{ width: '15%', textAlign: 'right', borderLeft: '1px solid #888', borderRight: '1px solid #888', padding: 4, pageBreakInside: 'avoid', breakInside: 'avoid' }}>{formatCurrencyNoSymbol(servico.precoUnitario)}</td>
                <td style={{ width: '17%', textAlign: 'right', borderLeft: '1px solid #888', borderRight: '1px solid #888', padding: 4, pageBreakInside: 'avoid', breakInside: 'avoid' }}>{formatCurrencyNoSymbol(servico.total)}</td>
              </tr>
            ))}
            {/* Linha Total Amount após o último serviço/frete */}
            {proformaData && Array.isArray(proformaData.servicos) && proformaData.servicos.length > 0 && (
              <tr>
                <td colSpan={4} style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888', fontWeight: 'bold', textAlign: 'right', background: '#f3f4f6', padding: 4 }}>Total Amount</td>
                <td style={{ borderLeft: '1px solid #888', borderRight: '1px solid #888', background: '#f3f4f6', padding: 4 }}></td>
                <td style={{ textAlign: 'right', borderLeft: '1px solid #888', borderRight: '1px solid #888', fontWeight: 'bold', background: '#f3f4f6', padding: 4 }}>{formatCurrencyNoSymbol(calcularTotalGeral())}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Valor por extenso */}
      <div className="mb-3" style={{ fontSize: 10, fontWeight: 500 }}>
        Amount in words: {totalInWords} {proformaData && proformaData.configuracao && proformaData.configuracao.moeda ? proformaData.configuracao.moeda : 'USD'} dollars
      </div>

      {/* Dados Bancários */}
      {proformaData && proformaData.dadosBancarios && proformaData.dadosBancarios.bankingInformation && (
        <div className="mb-3">
          <div className="text-base font-bold text-gray-800 mb-1 border-b border-gray-300 pb-1" style={{ fontSize: 13 }}>
            Informações Bancárias
          </div>
          <div style={{ fontSize: 12, whiteSpace: 'pre-line' }}>{proformaData.dadosBancarios.bankingInformation}</div>
        </div>
      )}

      {/* Observações Especiais */}
      {proformaData && proformaData.configuracao && proformaData.configuracao.observacoes && (
        <div className="mb-4">
          <div className="text-lg font-bold text-gray-800 mb-2 border-b border-gray-300 pb-1">
            SPECIAL TERMS & CONDITIONS
          </div>
          <div style={{ fontSize: 12, whiteSpace: 'pre-line' }}>{proformaData.configuracao.observacoes}</div>
        </div>
      )}

      {/* Rodapé com Assinaturas */}
      <div className="flex justify-center items-end mt-4" style={{ gap: '400px' }}>
        {/* Bloco do Exportador */}
        <div className="flex flex-col items-center" style={{ minWidth: 180, justifyContent: 'flex-end' }}>
          {proformaData && proformaData.exportador && proformaData.exportador.carimbo_url && !stampError && (
            <div className="text-center" style={{ margin: 0, padding: 0, lineHeight: 1, position: 'relative', marginBottom: 8 }}>
              <img 
                src={proformaData.exportador.carimbo_url} 
                alt="Carimbo do Exportador"
                style={{ maxHeight: 80, maxWidth: 200, objectFit: 'contain', margin: 0, padding: 0 }}
                onError={() => setStampError(true)}
              />
            </div>
          )}
          <div className="text-center">
            <div className="border-t border-gray-400 w-32 mb-1"></div>
            <div style={{ fontSize: 12, fontWeight: 600 }}>Authorized Signature</div>
            <div style={{ fontSize: 10, color: '#4B5563' }}>Seller/Exporter</div>
          </div>
        </div>
        {/* Bloco do Importador */}
        <div className="flex flex-col items-center" style={{ minWidth: 180 }}>
          <div className="border-t border-gray-400 w-32 mb-1"></div>
         <div style={{ fontSize: 12, fontWeight: 600 }}>Authorized Signature</div>
         <div style={{ fontSize: 10, color: '#4B5563' }}>Buyer/Importer</div>
        </div>
      </div>
    </div>
  );
} 