"use client"

interface ProformaPreviewModelo2Props {
  proformaData: {
    numero: string
    dataEmissao: string
    dataValidade: string
    exportador: {
      nome: string
      endereco: string
      telefone: string
      email: string
      website?: string
      logo?: string
    }
    cliente: {
      nome: string
      endereco: string
      telefone: string
      email: string
      attn: string
    }
    configuracao: {
      moeda: string
      incoterm: string
      porto: string
      condicaoEntrega: string
      tipoPagamento: string
      observacoes: string
    }
    items: Array<{
      itemNo: string
      descricao: string
      modelo: string
      ncm?: string // Adicionar campo NCM
      espessura: number // mm
      comprimento: number // mm
      largura: number // mm
      sheets: number // número de folhas por crate
      crates: number // número de crates por container
      areaTotal: number // m² (será calculado automaticamente)
      precoUnitario: number // preço por m²
      valorTotal: number // valor total do item
      pesoLiquido: number // KGS
      pesoBruto: number // KGS
    }>
    servicos?: Array<{
      codigo: string
      descricao: string
      quantidade: number
      precoUnitario: number
      total: number
    }>
    dadosBancarios: {
      beneficiario: string
      nomeBanco: string
      enderecoBanco: string
      numeroConta: string
      swift: string
    }
    totais: {
      subtotal: number
      totalServicos: number
      valorTotal: number
      pesoTotal: number
      cbmTotal: number
    }
  }
}

export default function ProformaPreviewModelo2({ proformaData }: ProformaPreviewModelo2Props) {
  const calcularTotaisGerais = () => {
    const totalSheets = proformaData.items.reduce((acc, item) => acc + (item.sheets || 0) * (item.crates || 0), 0)
    const totalCrates = proformaData.items.reduce((acc, item) => acc + (item.crates || 0), 0)

    const totalM2 = proformaData.items.reduce((acc, item) => {
      const areaPerSheet = ((item.comprimento || 0) * (item.largura || 0)) / 1000000
      const totalSheetsItem = (item.sheets || 0) * (item.crates || 0)
      return acc + areaPerSheet * totalSheetsItem
    }, 0)

    const totalPesoLiquido = proformaData.items.reduce((acc, item) => acc + (item.pesoLiquido || 0), 0)
    const totalPesoBruto = proformaData.items.reduce((acc, item) => acc + (item.pesoBruto || 0), 0)

    const totalValor = proformaData.items.reduce((acc, item) => {
      const areaPerSheet = ((item.comprimento || 0) * (item.largura || 0)) / 1000000
      const totalSheetsItem = (item.sheets || 0) * (item.crates || 0)
      const itemTotalM2 = areaPerSheet * totalSheetsItem
      return acc + itemTotalM2 * (item.precoUnitario || 0)
    }, 0)

    const totalServicos = proformaData.servicos?.reduce((acc, servico) => acc + servico.total, 0) || 0

    return {
      totalM2,
      totalSheets,
      totalCrates,
      totalPesoLiquido,
      totalPesoBruto,
      totalValor: totalValor + totalServicos,
    }
  }

  const totais = calcularTotaisGerais()

  return (
    <div className="bg-white border rounded-lg shadow-lg max-w-6xl mx-auto">
      {/* Título Central */}
      <div className="text-center py-4 border-b">
        <h1 className="text-3xl font-bold text-blue-900 mb-1">PROFORMA INVOICE</h1>
        <div className="flex justify-center items-center gap-6 text-base text-gray-600">
          <span>No. {proformaData.numero}</span>
          <span>Date: {proformaData.dataEmissao}</span>
        </div>
      </div>

      {/* Header com Importador e Exportador */}
      <div className="grid grid-cols-2 gap-6 p-4 border-b">
        {/* Importador */}
        <div>
          <h3 className="bg-blue-900 text-white p-1.5 text-xs font-medium">Importer information</h3>
          <div className="border border-t-0 p-3">
            <div className="text-xs space-y-0.5">
              <p>
                <strong>Company:</strong> {proformaData.cliente.nome}
              </p>
              <p>
                <strong>Address:</strong> {proformaData.cliente.endereco}
              </p>
              <p>
                <strong>Attn:</strong> {proformaData.cliente.attn}
              </p>
              <p>
                <strong>Tel:</strong> {proformaData.cliente.telefone}
              </p>
              <p>
                <strong>Email:</strong> {proformaData.cliente.email}
              </p>
            </div>
          </div>
        </div>

        {/* Exportador */}
        <div>
          <h3 className="bg-blue-900 text-white p-1.5 text-xs font-medium">Exporter information</h3>
          <div className="border border-t-0 p-3">
            <div className="flex items-center gap-2 mb-1">
              {proformaData.exportador.logo && (
                <img src={proformaData.exportador.logo || "/placeholder.svg"} alt="Logo" className="h-6 w-auto" />
              )}
              <h2 className="text-sm font-bold text-blue-900">{proformaData.exportador.nome}</h2>
            </div>
            <div className="text-xs space-y-0.5">
              <p>
                <strong>Address:</strong> {proformaData.exportador.endereco}
              </p>
              <p>
                <strong>Tel:</strong> {proformaData.exportador.telefone}
              </p>
              <p>
                <strong>Email:</strong> {proformaData.exportador.email}
              </p>
              {proformaData.exportador.website && (
                <p>
                  <strong>Website:</strong> {proformaData.exportador.website}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Informações Principais */}
      <div className="p-4">
        {/* Informações da Proforma */}
        <div className="grid grid-cols-5 gap-2 mb-4">
          <div className="bg-blue-900 text-white p-1.5 text-center text-xs font-medium">Price term</div>
          <div className="bg-blue-900 text-white p-1.5 text-center text-xs font-medium">Loading port</div>
          <div className="bg-blue-900 text-white p-1.5 text-center text-xs font-medium">Payment terms</div>
          <div className="bg-blue-900 text-white p-1.5 text-center text-xs font-medium">Currency</div>
          <div className="bg-blue-900 text-white p-1.5 text-center text-xs font-medium">Destination port</div>
          <div className="p-1.5 text-center text-xs border">{proformaData.configuracao.incoterm}</div>
          <div className="p-1.5 text-center text-xs border">{proformaData.configuracao.porto}</div>
          <div className="p-1.5 text-center text-xs border">{proformaData.configuracao.tipoPagamento}</div>
          <div className="p-1.5 text-center text-xs border font-medium">{proformaData.configuracao.moeda}</div>
          <div className="p-1.5 text-center text-xs border">{proformaData.configuracao.porto}</div>
        </div>

        {/* Tabela de Produtos - Modelo 2 (m²) */}
        <div className="mb-4">
          <table className="w-full border-collapse border text-xs">
            <thead>
              <tr className="bg-blue-900 text-white">
                <th className="border border-white p-1 text-xs font-medium w-16" rowSpan={2}>
                  Number of containers
                </th>
                <th className="border border-white p-1 text-xs font-medium" rowSpan={2}>
                  Description
                </th>
                <th className="border border-white p-1 text-xs font-medium w-20" rowSpan={2}>
                  NCM
                </th>
                <th className="border border-white p-1 text-xs font-medium" colSpan={3}>
                  Size
                </th>
                <th className="border border-white p-1 text-xs font-medium w-16" rowSpan={2}>
                  Sheets
                  <br />
                  Per crates
                </th>
                <th className="border border-white p-1 text-xs font-medium w-16" rowSpan={2}>
                  Crates
                  <br />
                  Per container
                </th>
                <th className="border border-white p-1 text-xs font-medium w-20" rowSpan={2}>
                  Total m²
                </th>
                <th className="border border-white p-1 text-xs font-medium w-24" rowSpan={2}>
                  U. price {proformaData.configuracao.moeda}
                </th>
                <th className="border border-white p-1 text-xs font-medium w-24" rowSpan={2}>
                  Amount {proformaData.configuracao.moeda}
                </th>
                <th className="border border-white p-1 text-xs font-medium w-16" rowSpan={2}>
                  NW KGS
                </th>
                <th className="border border-white p-1 text-xs font-medium w-16" rowSpan={2}>
                  GW KGS
                </th>
              </tr>
              <tr className="bg-blue-900 text-white">
                <th className="border border-white p-1 text-xs font-medium w-16">Thick mm</th>
                <th className="border border-white p-1 text-xs font-medium w-20">Length mm</th>
                <th className="border border-white p-1 text-xs font-medium w-20">Width mm</th>
              </tr>
            </thead>
            <tbody>
              {proformaData.items.map((item, index) => {
                // Cálculo correto: área por sheet × sheets per crate × crates per container
                const areaPerSheet = ((item.comprimento || 0) * (item.largura || 0)) / 1000000
                const totalSheets = (item.sheets || 0) * (item.crates || 0)
                const totalM2 = areaPerSheet * totalSheets

                return (
                  <tr key={index} className="border">
                    <td className="border p-1 text-xs text-center">{item.itemNo}</td>
                    <td className="border p-1 text-xs">
                      <div className="font-medium">{item.descricao}</div>
                      {item.modelo && <div className="text-gray-600 text-xs">{item.modelo}</div>}
                    </td>
                    <td className="border p-1 text-xs text-center">{item.ncm || "-"}</td>
                    <td className="border p-1 text-xs text-center font-medium text-blue-600">{item.espessura || 0}</td>
                    <td className="border p-1 text-xs text-center font-medium text-blue-600">
                      {(item.comprimento || 0).toLocaleString()}
                    </td>
                    <td className="border p-1 text-xs text-center font-medium text-blue-600">
                      {(item.largura || 0).toLocaleString()}
                    </td>
                    <td className="border p-1 text-xs text-center">{item.sheets || 0}</td>
                    <td className="border p-1 text-xs text-center">{item.crates || 0}</td>
                    <td className="border p-1 text-xs text-center font-medium text-green-600">{totalM2.toFixed(2)}</td>
                    <td className="border p-1 text-xs text-center">{(item.precoUnitario || 0).toFixed(2)}</td>
                    <td className="border p-1 text-xs text-center font-medium">
                      {(totalM2 * (item.precoUnitario || 0)).toFixed(2)}
                    </td>
                    <td className="border p-1 text-xs text-center">{(item.pesoLiquido || 0).toLocaleString()}</td>
                    <td className="border p-1 text-xs text-center">{(item.pesoBruto || 0).toLocaleString()}</td>
                  </tr>
                )
              })}

              {/* Total */}
              <tr className="border bg-gray-100 font-medium">
                <td className="border p-1 text-xs text-center font-bold">TOTAL</td>
                <td className="border p-1 text-xs text-center">-</td>
                <td className="border p-1 text-xs text-center">-</td>
                <td className="border p-1 text-xs text-center">-</td>
                <td className="border p-1 text-xs text-center">-</td>
                <td className="border p-1 text-xs text-center">-</td>
                <td className="border p-1 text-xs text-center font-bold">{totais.totalSheets}</td>
                <td className="border p-1 text-xs text-center font-bold">{totais.totalCrates}</td>
                <td className="border p-1 text-xs text-center font-bold text-green-600">{totais.totalM2.toFixed(2)}</td>
                <td className="border p-1 text-xs text-center">-</td>
                <td className="border p-1 text-xs text-center font-bold text-green-600">
                  {proformaData.configuracao.moeda} {totais.totalValor.toFixed(2)}
                </td>
                <td className="border p-1 text-xs text-center font-bold">{totais.totalPesoLiquido.toLocaleString()}</td>
                <td className="border p-1 text-xs text-center font-bold">{totais.totalPesoBruto.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Observações */}
        <div className="mb-4">
          <h3 className="bg-blue-900 text-white p-1.5 text-xs font-medium">Additional notes:</h3>
          <div className="border border-t-0 p-3">
            <div className="text-xs space-y-1">
              {proformaData.configuracao.observacoes && (
                <div>
                  <p className="font-medium">Additional Notes:</p>
                  <p className="whitespace-pre-wrap">{proformaData.configuracao.observacoes}</p>
                </div>
              )}
              <div className="mt-2">
                <p className="font-medium">Delivery Time:</p>
                <p>{proformaData.configuracao.condicaoEntrega}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Informações Bancárias */}
        <div className="mb-4">
          <h3 className="bg-blue-900 text-white p-1.5 text-xs font-medium">**Banking information**</h3>
          <div className="border border-t-0 p-3">
            <div className="text-xs space-y-1">
              <div className="grid grid-cols-4 gap-1">
                <div className="font-medium">BENEFICIARY:</div>
                <div className="col-span-3">{proformaData.dadosBancarios.beneficiario}</div>
              </div>
              <div className="grid grid-cols-4 gap-1">
                <div className="font-medium">BANK NAME:</div>
                <div className="col-span-3">{proformaData.dadosBancarios.nomeBanco}</div>
              </div>
              <div className="grid grid-cols-4 gap-1">
                <div className="font-medium">BANK ADDRESS:</div>
                <div className="col-span-3">{proformaData.dadosBancarios.enderecoBanco}</div>
              </div>
              <div className="grid grid-cols-4 gap-1">
                <div className="font-medium">A/C NO:</div>
                <div className="col-span-3">{proformaData.dadosBancarios.numeroConta}</div>
              </div>
              <div className="grid grid-cols-4 gap-1">
                <div className="font-medium">SWIFT:</div>
                <div className="col-span-3">{proformaData.dadosBancarios.swift}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Assinaturas */}
        <div className="border">
          <h3 className="bg-blue-900 text-white p-1.5 text-xs font-medium text-center">Authorised signatory</h3>
          <div className="grid grid-cols-3 gap-0">
            <div className="border-r p-3 text-center min-h-[80px]">
              <div className="text-xs font-medium mb-1">PURCHASE ORDER TERMS AND CONDITIONS</div>
              <div className="text-xs">COMPLIANT WITH THE SUPPLY AGREEMENT</div>
              <div className="text-xs">AS AGREED BETWEEN THE TWO PARTIES</div>
            </div>
            <div className="border-r p-3 text-center min-h-[80px]">
              <div className="text-xs font-medium mb-1">SELLER SIGNATURE:</div>
              <div className="mt-4">
                <div className="w-12 h-12 border-2 border-blue-900 rounded-full mx-auto flex items-center justify-center">
                  <div className="text-xs text-blue-900 font-bold">SEAL</div>
                </div>
              </div>
            </div>
            <div className="p-3 text-center min-h-[80px]">
              <div className="text-xs font-medium mb-1">PURCHASER SIGNATURE:</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
