import React from "react";

interface ProformaPreviewModel2Props {
  proformaData: any; // Estrutura dos dados da proforma (a definir na integração)
}

export default function ProformaPreviewModel2({ proformaData }: ProformaPreviewModel2Props) {
  // Exemplo de estrutura de dados esperada:
  // proformaData = {
  //   numero, data, exportador, cliente, itens, servicos, nw, gw, valorPorExtenso, banco, condicoes, carimboUrl, ...
  // }

  console.log('DEBUG - clienteData para preview:', proformaData.cliente);

  return (
    <div className="bg-white text-black p-6 w-full" style={{ minWidth: 1200 }}>
      {/* Cabeçalho */}
      <div className="text-center mb-2">
        <div className="font-bold text-lg">NOME DA EMPRESA EXPORTADORA</div>
        <div className="text-xs">ENDEREÇO DA EMPRESA EXPORTADORA</div>
        <div className="text-xs">PROFORMA INVOICE</div>
      </div>

      {/* Dados do comprador e PI */}
      <div className="grid grid-cols-2 gap-2 mb-2 text-xs">
        <div>
          <div>BUYER:</div>
          <div className="border-b border-black h-4 mb-1" />
        </div>
        <div>
          <div>PI. NO: __________</div>
          <div>PI. DATE: __________</div>
          <div>CONTAINER TYPE: __________</div>
          <div>SHIPMENT: __________</div>
          <div>DELIVERY ROUTE: FROM: __________ TO: __________</div>
          <div>DELIVERY DATE: __________</div>
        </div>
      </div>

      {/* Price Term e Payment */}
      <div className="flex flex-row gap-8 mb-2 text-xs">
        <div>PRICE TERM: __________</div>
        <div>PAYMENT: __________</div>
      </div>

      {/* Tabela de produtos */}
      <table className="w-full border text-xs mb-2">
        <thead>
          <tr className="border-b">
            <th className="border">DESCRIPTION</th>
            <th className="border">NCM</th>
            <th className="border">THICK MM</th>
            <th className="border">LENGTH MM</th>
            <th className="border">WIDTH MM</th>
            <th className="border">SHEETS/CRATE</th>
            <th className="border">CRATES/CNTR</th>
            <th className="border">TOTAL CRATES</th>
            <th className="border">TOTAL CNTRS</th>
            <th className="border">UNIT PRICE USD/SQM</th>
            <th className="border">TOTAL SQM</th>
            <th className="border">TOTAL USD</th>
            <th className="border">NW</th>
            <th className="border">GW</th>
          </tr>
        </thead>
        <tbody>
          {/* Mapear itens da proforma aqui */}
          {/* Exemplo:
          {proformaData.items.map((item, idx) => (
            <tr key={idx}>
              <td className="border">{item.descricao}</td>
              <td className="border">{item.ncm}</td>
              <td className="border">{item.thick}</td>
              <td className="border">{item.length}</td>
              <td className="border">{item.width}</td>
              <td className="border">{item.sheetsPerCrate}</td>
              <td className="border">{item.cratesPerCntr}</td>
              <td className="border">{item.totalCrates}</td>
              <td className="border">{item.totalCntrs}</td>
              <td className="border">{item.unitPrice}</td>
              <td className="border">{item.totalSqm}</td>
              <td className="border">{item.totalUsd}</td>
              <td className="border">{item.nw}</td>
              <td className="border">{item.gw}</td>
            </tr>
          ))}
          */}
        </tbody>
      </table>

      {/* Serviços (aparece só se houver) */}
      {/* {proformaData.servicos && proformaData.servicos.length > 0 && (
        <div className="mb-2 text-xs">
          <div className="font-bold">SERVICE:</div>
          <ul>
            {proformaData.servicos.map((srv, idx) => (
              <li key={idx}>{srv.descricao} - {srv.valor}</li>
            ))}
          </ul>
        </div>
      )} */}

      {/* Total Amount e valor por extenso */}
      <div className="flex flex-row gap-8 mb-2 text-xs">
        <div>TOTAL AMOUNT: __________</div>
        <div>({/* Valor por extenso aqui */} )</div>
      </div>

      {/* Beneficiary Bank Information */}
      <div className="mb-2 text-xs">
        <div className="font-bold">BENEFICIARY BANK INFORMATION</div>
        <div>BENEFICIARY: __________</div>
        <div>BANK: __________</div>
        <div>A/C NO.: __________</div>
        <div>SWIFT: __________</div>
      </div>

      {/* Sales Conditions */}
      <div className="mb-2 text-xs">
        <div className="font-bold">SALES CONDITIONS:</div>
        <ol className="list-decimal ml-4">
          <li>VALIDITY: __________</li>
          <li>QUALITY: __________</li>
          <li>PACKING: __________</li>
          <li>BANK CHARGES: __________</li>
          <li>QUALITY CLAIMS: __________</li>
          <li>BREAKAGE CLAIMS: __________</li>
        </ol>
      </div>

      {/* Rodapé: assinatura, carimbo, observações finais */}
      <div className="flex flex-row justify-between items-end mt-6 text-xs">
        <div>
          <div className="text-red-600">Proforma invoice only valid after manual signature.</div>
          <div>Service Email: __________</div>
          <div>Cp/Whatsapp: __________</div>
        </div>
        <div className="text-center">
          {/* Carimbo do exportador aqui (imagem) */}
          {proformaData.exportador?.carimbo_url && (
            <img src={proformaData.exportador.carimbo_url} alt="Carimbo" className="h-16 object-contain" />
          )}
        </div>
        <div className="text-right">
          <div>CONFIRMED BY THE SELLER:</div>
          <div>CONFIRMED BY THE BUYER:</div>
        </div>
      </div>
    </div>
  );
} 