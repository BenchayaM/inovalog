"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import './order-preview.css';

export default function OrderViewPage() {
  const params = useParams();
  const orderId = params.id;
  const [orderData, setOrderData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function fetchOrderData() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/orders/${orderId}`);
        if (!response.ok) {
          throw new Error('Pedido não encontrado');
        }
        const result = await response.json();
        if (!result.success) {
          throw new Error(result.error || 'Erro ao buscar pedido');
        }
        setOrderData(result.data);
      } catch (error) {
        console.error('Erro ao buscar pedido:', error);
        setError(error instanceof Error ? error.message : 'Erro desconhecido');
      } finally {
        setLoading(false);
      }
    }

    if (orderId) {
      fetchOrderData();
    }
  }, [orderId]);

  const handleExportPDF = async () => {
    if (!tableRef.current) return;
    const contentDiv = tableRef.current as HTMLElement;
    const pdf = new jsPDF({ orientation: "p", unit: "pt", format: "a4" });
    const pageWidth = pdf.internal.pageSize.getWidth();
    
    // Carregar a logo como imagem base64
    const logoImg = new window.Image();
    logoImg.src = "/inova-log-logo.png";
    logoImg.onload = async () => {
      // Calcular proporção da logo
      const logoWidth = 120;
      const aspectRatio = logoImg.naturalWidth / logoImg.naturalHeight;
      const logoHeight = logoWidth / aspectRatio;
      const logoX = (pageWidth - logoWidth) / 2;
      pdf.addImage(logoImg, 'PNG', logoX, 32, logoWidth, logoHeight);
      
      // Captura o restante do conteúdo (tabela, totais)
      const canvas = await html2canvas(contentDiv, { scale: 1 });
      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      let imgWidth = canvas.width;
      let imgHeight = canvas.height;
      if (imgWidth > pageWidth) {
        const scale = pageWidth / imgWidth;
        imgWidth = pageWidth;
        imgHeight = imgHeight * scale;
      }
      const contentX = (pageWidth - imgWidth) / 2;
      pdf.addImage(imgData, 'JPEG', contentX, 48 + logoHeight, imgWidth, imgHeight, undefined, 'FAST');
      pdf.save(`Pedido_${orderData?.number || orderData?.id}.pdf`);
    };
  };

  if (loading) {
    return <div className="container mx-auto p-6">
      <div className="text-center">Carregando pedido...</div>
    </div>;
  }

  if (error) {
    return <div className="container mx-auto p-6">
      <div className="text-center text-red-600">{error}</div>
    </div>;
  }

  if (!orderData) {
    return <div className="container mx-auto p-6">
      <div className="text-center text-red-600">Pedido não encontrado</div>
    </div>;
  }

  // Cálculos dos totais
  const subtotalProdutos = orderData.items?.reduce((total: number, item: any) => total + Number(item.totalPrice || item.total || 0), 0) || 0;
  const totalServicos = (orderData.services ?? []).reduce((total: number, service: any) => total + (Number(service.value) * Number(service.quantity)), 0);
  const outrosCustos = orderData.taxes || orderData.impostos || 0;
  const totalPedido = subtotalProdutos + totalServicos + outrosCustos;

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Visualização do Pedido</h1>
        <Button onClick={handleExportPDF} className="flex items-center gap-2">
          <Download className="h-4 w-4" />
          Download PDF
        </Button>
      </div>
      
      <div ref={tableRef} className="pdf-export-area bg-white p-4 rounded shadow mb-6" style={{paddingLeft: 40, paddingRight: 40}}>
        <div className="pdf-title">Pedido - {orderData?.number || orderData?.id}</div>
        
        {/* Informações do Cliente */}
        <div className="mb-6">
          <h3 className="font-semibold text-base mb-2">INFORMAÇÕES DO CLIENTE</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p><strong>Nome:</strong> {orderData.cliente?.nome || 'N/A'}</p>
              <p><strong>Email:</strong> {orderData.cliente?.email || 'N/A'}</p>
              <p><strong>Telefone:</strong> {orderData.cliente?.telefone || 'N/A'}</p>
            </div>
            <div>
              <p><strong>Endereço:</strong> {orderData.cliente?.endereco || 'N/A'}</p>
              <p><strong>Cidade:</strong> {orderData.cliente?.cidade || 'N/A'}</p>
              <p><strong>Estado:</strong> {orderData.cliente?.estado || 'N/A'}</p>
            </div>
          </div>
        </div>

        {/* Itens do Pedido */}
        <div className="w-full">
          <h3 className="font-semibold text-base mb-2">ITENS DO PEDIDO</h3>
          <table className="w-full caption-bottom text-sm table-fixed">
            <thead>
              <tr>
                <th className="border border-transparent px-2 py-1 w-12"></th>
                <th className="border border-transparent px-2 py-1 text-left w-24">Código</th>
                <th className="border border-transparent px-2 py-1 text-left w-48">Produto</th>
                <th className="border border-transparent px-2 py-1 text-left w-20">Unidade</th>
                <th className="border border-transparent px-2 py-1 text-right w-16">Qtd</th>
                <th className="border border-transparent px-2 py-1 text-right w-24">V. Unitário</th>
                <th className="border border-transparent px-2 py-1 text-right w-24">Total</th>
              </tr>
            </thead>
            <tbody>
              {(orderData.items ?? []).filter(Boolean).length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted-foreground border border-transparent px-2 py-1">
                    Nenhum item
                  </td>
                </tr>
              ) : (
                (orderData.items ?? []).filter(Boolean).map((item: any, idx: number) => (
                  <tr key={item.id || idx}>
                    <td className="border border-transparent px-2 py-1 w-12">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.nome || item.name || 'Produto'} width={48} height={48} style={{ borderRadius: 4, background: '#f3f4f6' }} />
                      ) : (
                        <div style={{ width: 48, height: 48, background: '#f3f4f6', borderRadius: 4 }} />
                      )}
                    </td>
                    <td className="border border-transparent px-2 py-1 text-left w-24">{item.codigo || item.code || '-'}</td>
                    <td className="border border-transparent px-2 py-1 text-left w-48">{item.nome || item.name || '-'}</td>
                    <td className="border border-transparent px-2 py-1 text-left w-20">{item.unidade || item.unit || '-'}</td>
                    <td className="border border-transparent px-2 py-1 text-right w-16">{item.quantidade || item.quantity || '-'}</td>
                    <td className="border border-transparent px-2 py-1 text-right w-24">{item.unitPrice !== undefined && item.unitPrice !== null ? `$ ${Number(item.unitPrice).toFixed(2)}` : '-'}</td>
                    <td className="border border-transparent px-2 py-1 text-right w-24">{item.totalPrice !== undefined && item.totalPrice !== null ? `$ ${Number(item.totalPrice).toFixed(2)}` : '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Serviços Extras */}
        {(orderData.services ?? []).length > 0 && (
          <div className="mt-6">
            <h3 className="font-semibold text-base mb-2">SERVIÇOS EXTRAS</h3>
            <div className="w-full">
              <table className="w-full caption-bottom text-sm table-fixed">
                <thead>
                  <tr>
                    <th className="border border-transparent px-2 py-1 w-12">&nbsp;</th>
                    <th className="border border-transparent px-2 py-1 text-left w-24">&nbsp;</th>
                    <th className="border border-transparent px-2 py-1 text-left w-48">Descrição</th>
                    <th className="border border-transparent px-2 py-1 text-left w-20">&nbsp;</th>
                    <th className="border border-transparent px-2 py-1 text-right w-16">Qtd</th>
                    <th className="border border-transparent px-2 py-1 text-right w-24">V. Unitário</th>
                    <th className="border border-transparent px-2 py-1 text-right w-24">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(orderData.services ?? []).map((service: any, idx: number) => (
                    <tr key={service.id || idx}>
                      <td className="border border-transparent px-2 py-1 w-12">&nbsp;</td>
                      <td className="border border-transparent px-2 py-1 text-left w-24">&nbsp;</td>
                      <td className="border border-transparent px-2 py-1 text-left w-48">{service.name}</td>
                      <td className="border border-transparent px-2 py-1 text-left w-20">&nbsp;</td>
                      <td className="border border-transparent px-2 py-1 text-right w-16">1</td>
                      <td className="border border-transparent px-2 py-1 text-right w-24">$ {Number(service.value).toFixed(2)}</td>
                      <td className="border border-transparent px-2 py-1 text-right w-24">$ {Number(service.value).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Totais */}
        <div className="grid grid-cols-8 mt-4">
          <div className="col-span-2"></div>
          <div className="col-span-4 mx-auto space-y-1 min-w-[200px]">
            <div className="grid grid-cols-1 items-center">
              <p className="text-sm text-muted-foreground text-center">Total Produtos: $ {subtotalProdutos.toFixed(2)}</p>
            </div>
            <div className="grid grid-cols-1 items-center">
              <p className="text-sm text-muted-foreground text-center">Outros Custos: $ {(totalServicos + outrosCustos).toFixed(2)}</p>
            </div>
            <div className="grid grid-cols-1 items-center border-t pt-1 mt-1">
              <p className="text-base font-bold text-center">Total Pedido: $ {totalPedido.toFixed(2)}</p>
            </div>
          </div>
          <div className="col-span-2"></div>
        </div>

        {/* Observações */}
        {orderData.observacoes && (
          <div className="mt-6 p-4 bg-gray-50 rounded">
            <h3 className="font-semibold text-base mb-2">OBSERVAÇÕES:</h3>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{orderData.observacoes}</p>
          </div>
        )}
      </div>
    </div>
  );
} 