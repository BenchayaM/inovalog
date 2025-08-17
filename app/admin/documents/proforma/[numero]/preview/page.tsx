"use client"

import { notFound } from "next/navigation";
import dynamic from "next/dynamic";
import ProformaDownloadButton from "../../../ProformaDownloadButton";
import Script from "next/script";
import { useState, useEffect } from "react";

const ProformaPreviewModel1 = dynamic(
  () => import("../../../proforma-preview-model1"),
  { ssr: false }
);

export default function ProformaPreviewPage(props: { params: { numero: string } }) {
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
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">Carregando proforma...</div>
    </div>;
  }

  if (!proformaData) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center text-red-600">Proforma não encontrada</div>
    </div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Script html2pdf */}
      <Script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js" />
      
      {/* Header com botões */}
      <div className="bg-white border-b p-4">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-gray-800">Proforma Invoice - {numero}</h1>
            <p className="text-sm text-gray-600">Preview da proforma com layout aprovado (dados do snapshot)</p>
          </div>
          <div className="flex gap-2">
            <ProformaDownloadButton proformaData={proformaData} />
            <button 
              onClick={() => window.print()} 
              className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              Imprimir
            </button>
          </div>
        </div>
      </div>
      
      {/* Container para o PDF com o layout exato da proforma */}
              <div className="flex justify-center p-6">
          <div className="proforma-container bg-white shadow-lg" style={{ width: 760, margin: '0 auto', padding: '4px 8px 8px 4px', fontSize: 12, fontFamily: 'Arial, sans-serif', boxSizing: 'border-box' }}>
            {/* Renderizar a proforma com o layout aprovado usando dados do snapshot */}
            <ProformaPreviewModel1 proformaData={proformaData} numero={numero} />
          </div>
        </div>
    </div>
  );
} 