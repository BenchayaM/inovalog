"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import './export-pdf.css'; // Adicione este import para garantir que o CSS seja aplicado

export default function ExportOrderPDFPage() {
  const params = useParams();
  const orderId = params.id;
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function fetchOrder() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/orders/${orderId}`);
        if (!res.ok) throw new Error("Pedido não encontrado");
        const data = await res.json();
        setOrder(data.data);
      } catch (err: any) {
        setError(err.message || "Erro ao buscar pedido");
        setOrder(null);
      } finally {
        setLoading(false);
      }
    }
    if (orderId) fetchOrder();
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
      pdf.save(`Itens_Pedido_${order?.number || order?.id}.pdf`);
    };
  };

  if (loading) return <div className="p-8 text-center">Carregando...</div>;
  if (error) return <div className="p-8 text-center text-red-600">{error}</div>;
  if (!order) return <div className="p-8 text-center">Pedido não encontrado</div>;

  // Cálculos dos totais
  const subtotalProdutos = order.items?.reduce((total, item) => total + Number(item.totalPrice || item.total || 0), 0) || 0;
  const totalServicos = (order.services ?? []).reduce((total, service) => total + (Number(service.value) * Number(service.quantity)), 0);
  const outrosCustos = order.taxes || order.impostos || 0;
  const totalPedido = subtotalProdutos + totalServicos + outrosCustos;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-8">
      <h1 className="text-2xl font-bold mb-4">Exportar Itens do Pedido</h1>
      <div ref={tableRef} className="pdf-export-area bg-white p-4 rounded shadow mb-6" style={{paddingLeft: 40, paddingRight: 40}}>
        <div className="pdf-title">Itens do Pedido - {order?.number || order?.id}</div>
        <div className="w-full">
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
              {(order.items ?? []).filter(Boolean).length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted-foreground border border-transparent px-2 py-1">
                    Nenhum item
                  </td>
                </tr>
              ) : (
                (order.items ?? []).filter(Boolean).map((item: any, idx: number) => (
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
        {(order.services ?? []).length > 0 && (
          <div className="mt-6">
            <h3 className="font-semibold text-base mb-2">Outros Custos</h3>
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
                  {(order.services ?? []).map((service: any, idx: number) => (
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
      </div>
      <Button onClick={handleExportPDF} disabled={!order.items || order.items.length === 0}>
        Download PDF
      </Button>
    </div>
  );
} 