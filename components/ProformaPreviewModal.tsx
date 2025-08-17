import React from "react";
import Script from "next/script";
import ProformaPreviewModel1 from "@/app/admin/documents/proforma-preview-model1";

interface ProformaPreviewModalProps {
  open: boolean;
  onClose: () => void;
  proformaData: any;
  proformaNumber: string | null;
}

const ProformaPreviewModal: React.FC<ProformaPreviewModalProps> = ({ open, onClose, proformaData, proformaNumber }) => {
  if (!open) return null;
  return (
    <>
      <Script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js" />
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl h-[90vh] flex flex-col">
          {/* Header */}
          <div className="flex justify-between items-center p-4 border-b">
            <h2 className="text-xl font-bold">Preview da Proforma - {proformaNumber}</h2>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const element = document.querySelector('.proforma-container');
                  if (element) {
                    import('html2pdf.js').then((html2pdf) => {
                      const opt = {
                        margin: [3, 5, 5, 8],
                        filename: `proforma-${proformaNumber}.pdf`,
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
                      html2pdf.default()
                        .from(element)
                        .set(opt)
                        .save();
                    });
                  } else {
                    alert('Erro: Não foi possível encontrar o conteúdo da proforma para download');
                  }
                }}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Download PDF
              </button>
              <button
                onClick={onClose}
                className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
              >
                Fechar
              </button>
            </div>
          </div>
          {/* Content */}
          <div className="flex-1 overflow-auto p-4">
            <div className="proforma-container bg-white shadow-lg" style={{ width: 760, margin: '0 auto', padding: '4px 8px 8px 4px', fontSize: 12, fontFamily: 'Arial, sans-serif', boxSizing: 'border-box' }}>
              <ProformaPreviewModel1 proformaData={proformaData} numero={proformaNumber || ''} isPopup={true} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ProformaPreviewModal; 