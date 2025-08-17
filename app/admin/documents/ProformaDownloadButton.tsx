"use client"
import { useRef, useEffect } from "react";
import html2pdf from "html2pdf.js";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

export default function ProformaDownloadButton({ proformaData }: { proformaData: any }) {
  const handleDownload = () => {
    // Buscar o elemento que contém a proforma renderizada
    const proformaElement = document.querySelector('.proforma-container');
    
    if (proformaElement) {
      console.log('Iniciando download da proforma:', proformaData.numero);
      
      // CORREÇÃO DEFINITIVA: Determinar o nome do arquivo baseado no número da proforma
      let filename = 'proforma-invoice.pdf';
      
      // Se o número da proforma for PREVIEW ou vazio, tentar extrair da URL
      let proformaNumber = proformaData.numero;
      if (!proformaNumber || proformaNumber === 'PREVIEW' || proformaNumber === '') {
        // Extrair número da proforma da URL atual
        const urlParams = new URLSearchParams(window.location.search);
        const pathParts = window.location.pathname.split('/');
        const proformaFromUrl = pathParts[pathParts.length - 1];
        if (proformaFromUrl && proformaFromUrl.startsWith('PI-')) {
          proformaNumber = proformaFromUrl;
        }
      }
      
      if (proformaNumber && proformaNumber !== 'PREVIEW' && proformaNumber !== '') {
        filename = `proforma-${proformaNumber}.pdf`;
      } else if (proformaData.orderNumber) {
        filename = `proforma-${proformaData.orderNumber}.pdf`;
      }
      
      console.log('Nome do arquivo determinado:', filename);
      
      // Configurações do html2pdf para melhor qualidade
      const opt = {
        margin: [3, 5, 5, 8],
        filename: filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { 
          scale: 1.5,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff',
          width: 760,
          height: undefined,
          scrollY: 0,
          scrollX: 0
        },
        jsPDF: { 
          unit: 'mm', 
          format: 'a4', 
          orientation: 'portrait',
          compress: true,
          putOnlyUsedFonts: true
        }
      };

      // Aguardar um pouco para garantir que tudo foi renderizado
      setTimeout(() => {
        html2pdf()
          .from(proformaElement)
          .set(opt)
          .save()
          .then(() => {
            console.log('PDF gerado com sucesso');
          })
          .catch((error) => {
            console.error('Erro ao gerar PDF:', error);
            alert('Erro ao gerar PDF. Tente novamente.');
          });
      }, 500);
    } else {
      console.error('Elemento .proforma-container não encontrado');
      alert('Erro: Não foi possível encontrar o conteúdo da proforma para download');
    }
  };

  return (
    <Button onClick={handleDownload} className="flex items-center gap-2">
      <Download className="h-4 w-4" />
      Download PDF
    </Button>
  );
} 