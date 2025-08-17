"use client"

import { notFound } from "next/navigation";
import dynamic from "next/dynamic";
import { executeQuery } from "@/lib/database";
import ProformaDownloadButton from "../../ProformaDownloadButton";
import { useState, useEffect } from "react";

const ProformaPreviewModel1 = dynamic(
  () => import("../../proforma-preview-model1"),
  { ssr: false }
);

export default function ProformaViewPage(props: { params: { numero: string } }) {
  const { params } = props;
  const numero = typeof params.numero === 'string' ? params.numero : params.numero;

  // Buscar dados da proforma usando a API de snapshot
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
    return <div className="container mx-auto p-6">
      <div className="text-center">Carregando proforma...</div>
    </div>;
  }

  if (!proformaData) {
    return <div className="container mx-auto p-6">
      <div className="text-center text-red-600">Proforma não encontrada</div>
    </div>;
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Visualização da Proforma Invoice</h1>
        <ProformaDownloadButton proformaData={proformaData} />
      </div>
      <div>
        <ProformaPreviewModel1 proformaData={proformaData} />
      </div>
    </div>
  );
} 