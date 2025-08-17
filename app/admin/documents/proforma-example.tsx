"use client"

import ProformaPreview from "./proforma-preview"

export default function ProformaExample() {
  // Exemplo com dados completos incluindo fabricantes
  const proformaDataCompleta = {
    numero: "PI-2025-258",
    dataEmissao: "15/01/2025",
    dataValidade: "15/02/2025",
    exportador: {
      nome: "JIANJIAN TECHNOLOGY CO.,LIMITED",
      endereco:
        "Room 1318, 13/F, South Tower, World Finance Centre, Harbour City, 17 Canton Road, Tsim Sha Tsui, Kowloon, Hong Kong",
      telefone: "+852 2234 5678",
      email: "info@jianjian.com.hk",
      website: "www.jianjian.com.hk",
      logo: "/placeholder.svg?height=40&width=120&text=JIANJIAN+LOGO",
    },
    cliente: {
      nome: "Empresa ABC Ltda",
      endereco: "Endereço do cliente",
      telefone: "+1 234 567 8900",
      email: "cliente@exemplo.com",
      attn: "Sr. Empresa",
    },
    configuracao: {
      moeda: "EUR",
      incoterm: "CFR",
      porto: "Shanghai",
      condicaoEntrega: "30 days",
      tipoPagamento: "50% T/T in advance, 50% T/T before shipment",
      observacoes:
        "All goods must be delivered according to specifications. Quality inspection required before shipment.",
    },
    items: [
      {
        itemNo: "001",
        descricao: "Produto Industrial A",
        modelo: "MOD-001",
        quantidade: 2,
        unidade: "PCS",
        precoUnitario: 500.0,
        qtyPerCtn: 1,
        totalCtns: 2,
        cbmUnitario: 2.5,
        observacoes: "",
        ncm: "8471.30.12",
        // DADOS DO FABRICANTE - AGORA INCLUÍDOS!
        fabricante: {
          nome: "SHENZHEN INDUSTRIAL TECH CO., LTD",
          endereco: "Building A, Industrial Park, Shenzhen, Guangdong, China 518000",
          telefone: "+86 755 1234 5678",
          email: "factory@sztech.com",
        },
      },
      {
        itemNo: "002",
        descricao: "Produto Industrial B",
        modelo: "MOD-002",
        quantidade: 2,
        unidade: "PCS",
        precoUnitario: 125.0,
        qtyPerCtn: 1,
        totalCtns: 2,
        cbmUnitario: 1.2,
        observacoes: "",
        ncm: "8471.30.19",
        // DADOS DO FABRICANTE DIFERENTE
        fabricante: {
          nome: "GUANGZHOU MANUFACTURING CO., LTD",
          endereco: "Zone B, Export Processing Zone, Guangzhou, Guangdong, China 510000",
          telefone: "+86 20 8765 4321",
          email: "info@gzmanufacturing.com",
        },
      },
      {
        itemNo: "003",
        descricao: "Produto Industrial C",
        modelo: "MOD-003",
        quantidade: 1,
        unidade: "PCS",
        precoUnitario: 300.0,
        qtyPerCtn: 1,
        totalCtns: 1,
        cbmUnitario: 1.8,
        observacoes: "",
        ncm: "8471.30.20",
        // MESMO FABRICANTE DO ITEM 001 - SERÁ AGRUPADO!
        fabricante: {
          nome: "SHENZHEN INDUSTRIAL TECH CO., LTD",
          endereco: "Building A, Industrial Park, Shenzhen, Guangdong, China 518000",
          telefone: "+86 755 1234 5678",
          email: "factory@sztech.com",
        },
      },
    ],
    servicos: [
      {
        codigo: "INSP",
        descricao: "Quality Inspection Service",
        quantidade: 1,
        precoUnitario: 100.0,
        total: 100.0,
      },
    ],
    dadosBancarios: {
      // Banco Principal
      beneficiario: "JIANJIAN TECHNOLOGY CO.,LIMITED",
      nomeBanco: "HSBC HONG KONG",
      enderecoBanco: "1 Queen's Road Central, Hong Kong",
      numeroConta: "004-123-456789-001",
      swift: "HSBCHKHHHKH",
      iban: "HK50HSBC004123456789001",

      // Banco Intermediário (EXEMPLO)
      bancoIntermediario: {
        nome: "HSBC BANK USA, N.A.",
        endereco: "452 Fifth Avenue, New York, NY 10018, USA",
        swift: "HBUSUS33",
        routingNumber: "021001088",
      },

      // Banco Correspondente (EXEMPLO)
      bancoCorrespondente: {
        nome: "BANCO DO BRASIL S.A.",
        endereco: "SBS Quadra 1, Bloco A, Brasília, DF, Brazil",
        swift: "BRASBRRJXXX",
      },
    },
    totais: {
      subtotal: 1550.0,
      totalServicos: 100.0,
      valorTotal: 1650.0,
      pesoTotal: 0,
      cbmTotal: 7.4,
    },
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-4">Exemplo Completo - Proforma com Fabricantes</h2>
        <p className="text-gray-600 mb-4">
          Este exemplo mostra como a tabela de fabricantes aparece automaticamente quando os produtos têm dados de
          fabricante cadastrados.
        </p>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
          <h3 className="font-semibold text-yellow-800 mb-2">📋 Observe:</h3>
          <ul className="text-sm text-yellow-700 space-y-1">
            <li>
              • <strong>Items 001 e 003</strong> são do mesmo fabricante (Shenzhen) - aparecerão agrupados
            </li>
            <li>
              • <strong>Item 002</strong> é de fabricante diferente (Guangzhou) - linha separada
            </li>
            <li>
              • <strong>Dados bancários completos</strong> com banco intermediário e correspondente
            </li>
            <li>
              • <strong>Tabela de fabricantes</strong> aparece automaticamente antes das assinaturas
            </li>
          </ul>
        </div>
      </div>

      <ProformaPreview proformaData={proformaDataCompleta} />
    </div>
  )
}
