"use client"

import { useEffect, useState, useRef } from "react";
import { useParams, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { format } from 'date-fns';

const ProformaPreviewModel1 = dynamic(
  () => import("@/app/admin/documents/proforma-preview-model1"),
  { ssr: false }
);

const ProformaDownloadButton = dynamic(
  () => import("@/app/admin/documents/ProformaDownloadButton"),
  { ssr: false }
);

export default function ProformaViewPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  let proformaNumber = params.proformaNumber;
  if (Array.isArray(proformaNumber)) {
    proformaNumber = proformaNumber[0];
  }
  const [proforma, setProforma] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const proformaContentRef = useRef<HTMLDivElement>(null);

  // Novo: auto download
  const autoDownload = searchParams?.get('autoDownload') === '1';
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    async function fetchProforma() {
      setLoading(true);
      setError(null);
      try {
        if (!proformaNumber || typeof proformaNumber !== 'string') {
          throw new Error('Número da proforma inválido na URL.');
        }
        const res = await fetch(`/api/proforma?number=${encodeURIComponent(proformaNumber)}`);
        const data = await res.json();
        if (!data.success) throw new Error(data.error || "Erro ao buscar proforma");
        
        // CORREÇÃO DEFINITIVA: Garantir que o número da proforma seja sempre o correto
        let proformaData = data.data;
        if (proformaData.numero === 'PREVIEW' || !proformaData.numero || proformaData.numero === '') {
          proformaData = { ...proformaData, numero: proformaNumber };
        }
        
        setProforma(proformaData);
      } catch (err: any) {
        setError(err.message || "Erro ao buscar proforma");
      } finally {
        setLoading(false);
      }
    }
    if (proformaNumber) fetchProforma();
  }, [proformaNumber]);

  // Disparar download automático se ?autoDownload=1
  useEffect(() => {
    if (autoDownload && proforma && proformaContentRef.current && !downloaded) {
      setTimeout(() => {
        // @ts-ignore
        import("html2pdf.js").then((html2pdf) => {
          html2pdf.default()
            .from(proformaContentRef.current)
            .save(`proforma-${proforma.numero}.pdf`);
          setDownloaded(true);
        });
      }, 800);
    }
  }, [autoDownload, proforma, downloaded]);

  if (loading) return <div className="p-8 text-center">Carregando proforma...</div>;
  if (error) return <div className="p-8 text-center text-red-600">{error}</div>;
  if (!proforma) return <div className="p-8 text-center">Proforma não encontrada.</div>;

  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Proforma Invoice: {proforma.numero}</h1>
        <ProformaDownloadButton proformaData={proforma} />
      </div>
      <div ref={proformaContentRef} className="bg-white border rounded-lg shadow p-4">
        <ProformaPreviewModel1 proformaData={proforma} />
      </div>
      <div className="mt-6 flex justify-end">
        <Button onClick={() => window.print()}>Imprimir</Button>
      </div>
    </div>
  );
} 