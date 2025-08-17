"use client"
import { useEffect } from "react";

interface ProformaDownloadClientProps {
  numero: string;
}

export default function ProformaDownloadClient({ numero }: ProformaDownloadClientProps) {
  useEffect(() => {
    // Aguardar o carregamento da página e do script html2pdf
    const handleDownload = () => {
      // Aguardar um pouco para garantir que o conteúdo foi renderizado
      setTimeout(() => {
        // Tentar fazer o download automático
        try {
          // Verificar se html2pdf está disponível
          if (typeof window !== 'undefined' && (window as any).html2pdf) {
            const element = document.querySelector('.proforma-container');
            if (element) {
              console.log('Iniciando download da proforma:', numero);
              (window as any).html2pdf()
                .from(element)
                .save(`proforma-${numero}.pdf`);
            } else {
              console.error('Elemento .proforma-container não encontrado');
            }
          } else {
            console.log('html2pdf não disponível, tentando impressão...');
            // Fallback: tentar imprimir a página
            window.print();
          }
        } catch (error) {
          console.log('Erro no download automático:', error);
          // Fallback: tentar imprimir a página
          window.print();
        }
      }, 2000); // Aumentar o tempo de espera para garantir que tudo carregou
    };

    // Executar o download quando a página carregar
    handleDownload();
  }, [numero]);

  return null; // Este componente não renderiza nada visualmente
} 