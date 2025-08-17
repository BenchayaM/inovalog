"use client"

import { notFound } from "next/navigation";
import dynamic from "next/dynamic";
import ProformaDownloadButton from "../../../ProformaDownloadButton";
import Script from "next/script";
import ProformaDownloadClient from "./ProformaDownloadClient";
import { useState, useEffect } from "react";

const ProformaPreviewModel1 = dynamic(
  () => import("../../../proforma-preview-model1"),
  { ssr: false }
);

export default function ProformaDownloadPage(props: { params: { numero: string } }) {
  const { params } = props;
  const numero = typeof params.numero === 'string' ? params.numero : params.numero;

  // Buscar dados da proforma usando a API de snapshot
  // Esta API retorna exatamente os mesmos dados usados no preview do formulário
  const [proformaData, setProformaData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchProformaData() {
      try {
        const response = await fetch(`/api/proforma/${numero}/snapshot`);
        if (!response.ok) {
          throw new Error('Proforma não encontrada');
        }
        const result = await response.json();
        if (!result.success) {
          throw new Error(result.error || 'Erro ao buscar proforma');
        }
        setProformaData(result.data);
      } catch (error) {
        console.error('Erro ao buscar proforma:', error);
      } finally {
        setLoading(false);
      }
    }

    if (numero) {
      fetchProformaData();
    }
  }, [numero]);

  if (loading) {
    return <div className="min-h-screen bg-white flex items-center justify-center">
      <div className="text-center">Carregando proforma...</div>
    </div>;
  }

  if (!proformaData) {
    return <div className="min-h-screen bg-white flex items-center justify-center">
      <div className="text-center text-red-600">Proforma não encontrada</div>
    </div>;
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Script html2pdf */}
      <Script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js" />
      
      {/* Header com botão de download */}
      <div className="container mx-auto p-6">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold text-gray-800">Proforma Invoice - {numero}</h1>
          <ProformaDownloadButton proformaData={proformaData} />
        </div>
      </div>
      
      {/* Container para o PDF com o layout exato da proforma */}
      <div className="proforma-container" style={{ width: 760, margin: '0 auto', background: '#fff', padding: '4px 8px 8px 4px', fontSize: 12, fontFamily: 'Arial, sans-serif', boxSizing: 'border-box' }}>
        {/* Renderizar a proforma com o layout aprovado usando dados do snapshot */}
        <ProformaPreviewModel1 proformaData={proformaData} />
      </div>
      
      {/* Componente cliente para download automático */}
      <ProformaDownloadClient numero={numero} />
    </div>
  );
} 