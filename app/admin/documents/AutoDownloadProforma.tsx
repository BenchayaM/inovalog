"use client"
import { useEffect, useRef } from "react";

interface AutoDownloadProformaProps {
  proformaData: any;
  proformaNumber: string;
  autoDownload?: boolean;
}

export default function AutoDownloadProforma({ 
  proformaData, 
  proformaNumber, 
  autoDownload = false 
}: AutoDownloadProformaProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  const handleDownload = async () => {
    if (contentRef?.current) {
      try {
        const html2pdf = (await import("html2pdf.js")).default;
        html2pdf()
          .from(contentRef.current)
          .save(`proforma-${proformaNumber}.pdf`);
      } catch (error) {
        console.error('Erro ao gerar PDF:', error);
      }
    }
  };

  useEffect(() => {
    if (autoDownload && contentRef.current && proformaData) {
      // Aguardar um pouco para garantir que o conteúdo foi renderizado
      setTimeout(async () => {
        await handleDownload();
      }, 500);
    }
  }, [autoDownload, proformaData]);

  return (
    <div ref={contentRef} className="hidden">
      {/* Conteúdo da proforma para download */}
      <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
        <div style={{ textAlign: 'center', marginBottom: '30px', borderBottom: '2px solid #333', paddingBottom: '20px' }}>
          <h1 style={{ margin: '0 0 10px 0' }}>INOVA LOG</h1>
          <p style={{ margin: '0 0 10px 0' }}>Proforma Invoice</p>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#2563eb' }}>{proformaNumber}</div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '30px' }}>
          <div>
            <strong>Data de Emissão:</strong> {new Date(proformaData.dataEmissao || Date.now()).toLocaleDateString('pt-BR')}
          </div>
          <div>
            <strong>Data de Validade:</strong> {new Date(proformaData.dataValidade || Date.now()).toLocaleDateString('pt-BR')}
          </div>
        </div>

        <div style={{ marginBottom: '30px' }}>
          <h3 style={{ marginBottom: '10px', color: '#2563eb' }}>Informações do Cliente</h3>
          <p><strong>Nome:</strong> {proformaData.cliente?.nome || 'N/A'}</p>
          <p><strong>Endereço:</strong> {proformaData.cliente?.endereco || 'N/A'}</p>
          <p><strong>Telefone:</strong> {proformaData.cliente?.telefone || 'N/A'}</p>
          <p><strong>Email:</strong> {proformaData.cliente?.email || 'N/A'}</p>
          <p><strong>Documento:</strong> {proformaData.cliente?.documento || 'N/A'}</p>
        </div>

        <h3>Itens da Proforma</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px' }}>
          <thead>
            <tr>
              <th style={{ border: '1px solid #ddd', padding: '8px', backgroundColor: '#f8f9fa', fontWeight: 'bold' }}>Item</th>
              <th style={{ border: '1px solid #ddd', padding: '8px', backgroundColor: '#f8f9fa', fontWeight: 'bold' }}>Descrição</th>
              <th style={{ border: '1px solid #ddd', padding: '8px', backgroundColor: '#f8f9fa', fontWeight: 'bold' }}>Quantidade</th>
              <th style={{ border: '1px solid #ddd', padding: '8px', backgroundColor: '#f8f9fa', fontWeight: 'bold' }}>Preço Unitário</th>
              <th style={{ border: '1px solid #ddd', padding: '8px', backgroundColor: '#f8f9fa', fontWeight: 'bold' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {(proformaData.items || []).map((item: any, index: number) => (
              <tr key={index}>
                <td style={{ border: '1px solid #ddd', padding: '8px' }}>{index + 1}</td>
                <td style={{ border: '1px solid #ddd', padding: '8px' }}>{item.descricao || item.name || 'N/A'}</td>
                <td style={{ border: '1px solid #ddd', padding: '8px' }}>{item.quantidade || 1}</td>
                <td style={{ border: '1px solid #ddd', padding: '8px' }}>${(item.precoUnitario || 0).toFixed(2)}</td>
                <td style={{ border: '1px solid #ddd', padding: '8px' }}>${((item.precoUnitario || 0) * (item.quantidade || 1)).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {(proformaData.servicos || []).length > 0 && (
          <>
            <h3>Serviços</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px' }}>
              <thead>
                <tr>
                  <th style={{ border: '1px solid #ddd', padding: '8px', backgroundColor: '#f8f9fa', fontWeight: 'bold' }}>Serviço</th>
                  <th style={{ border: '1px solid #ddd', padding: '8px', backgroundColor: '#f8f9fa', fontWeight: 'bold' }}>Quantidade</th>
                  <th style={{ border: '1px solid #ddd', padding: '8px', backgroundColor: '#f8f9fa', fontWeight: 'bold' }}>Preço Unitário</th>
                  <th style={{ border: '1px solid #ddd', padding: '8px', backgroundColor: '#f8f9fa', fontWeight: 'bold' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {(proformaData.servicos || []).map((servico: any, index: number) => (
                  <tr key={index}>
                    <td style={{ border: '1px solid #ddd', padding: '8px' }}>{servico.nome || servico.name || 'N/A'}</td>
                    <td style={{ border: '1px solid #ddd', padding: '8px' }}>{servico.quantidade || 1}</td>
                    <td style={{ border: '1px solid #ddd', padding: '8px' }}>${(servico.precoUnitario || 0).toFixed(2)}</td>
                    <td style={{ border: '1px solid #ddd', padding: '8px' }}>${((servico.precoUnitario || 0) * (servico.quantidade || 1)).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr>
              <td colSpan={4} style={{ textAlign: 'right', padding: '8px' }}><strong>Subtotal:</strong></td>
              <td style={{ border: '1px solid #ddd', padding: '8px' }}>
                ${((proformaData.items || []).reduce((sum: number, item: any) => sum + ((item.precoUnitario || 0) * (item.quantidade || 1)), 0)).toFixed(2)}
              </td>
            </tr>
            {((proformaData.servicos || []).reduce((sum: number, servico: any) => sum + ((servico.precoUnitario || 0) * (servico.quantidade || 1)), 0)) > 0 && (
              <tr>
                <td colSpan={4} style={{ textAlign: 'right', padding: '8px' }}><strong>Total Serviços:</strong></td>
                <td style={{ border: '1px solid #ddd', padding: '8px' }}>
                  ${((proformaData.servicos || []).reduce((sum: number, servico: any) => sum + ((servico.precoUnitario || 0) * (servico.quantidade || 1)), 0)).toFixed(2)}
                </td>
              </tr>
            )}
            <tr style={{ fontWeight: 'bold', backgroundColor: '#f8f9fa' }}>
              <td colSpan={4} style={{ textAlign: 'right', padding: '8px' }}><strong>Total:</strong></td>
              <td style={{ border: '1px solid #ddd', padding: '8px' }}>
                ${(
                  ((proformaData.items || []).reduce((sum: number, item: any) => sum + ((item.precoUnitario || 0) * (item.quantidade || 1)), 0)) +
                  ((proformaData.servicos || []).reduce((sum: number, servico: any) => sum + ((servico.precoUnitario || 0) * (servico.quantidade || 1)), 0))
                ).toFixed(2)}
              </td>
            </tr>
          </tbody>
        </table>

        {proformaData.configuracao?.observacoes && (
          <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#f8f9fa', borderLeft: '4px solid #2563eb' }}>
            <h4>Observações:</h4>
            <p>{proformaData.configuracao.observacoes}</p>
          </div>
        )}

        {proformaData.configuracao?.termosEspeciais && (
          <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#f8f9fa', borderLeft: '4px solid #2563eb' }}>
            <h4>Termos Especiais:</h4>
            <p>{proformaData.configuracao.termosEspeciais}</p>
          </div>
        )}

        <div style={{ marginTop: '40px', fontSize: '12px', color: '#666' }}>
          <p>Este documento é uma proforma invoice e não representa uma fatura final.</p>
          <p>Gerado em: {new Date().toLocaleString('pt-BR')}</p>
        </div>
      </div>
    </div>
  );
} 