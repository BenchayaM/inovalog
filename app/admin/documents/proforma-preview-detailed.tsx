"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Eye, Edit, FileText, AlertCircle } from "lucide-react"
import ProformaPreview from "./proforma-preview"
import { useState, useEffect } from "react"

interface ProformaPreviewDetailedProps {
  proformaData: any
  shippingPorts: any[]
  onEdit?: (step: number) => void
  showEditButtons?: boolean
  onItemsChange?: (items: any[]) => void
  onServicesChange?: (servicos: any[]) => void
  cleanPreview?: boolean
}

export default function ProformaPreviewDetailed({
  proformaData,
  shippingPorts,
  onEdit,
  showEditButtons = true,
  onItemsChange,
  onServicesChange,
  cleanPreview = false,
}: ProformaPreviewDetailedProps) {
  // Estado local para edição dos produtos e serviços
  const [items, setItems] = useState(
    proformaData.items.map((item: any) => ({
      ...item,
      valorProforma: item.valorProforma !== undefined ? item.valorProforma : item.precoUnitario,
    }))
  )
  const [servicos, setServicos] = useState(proformaData.servicos || [])
  const [novoServico, setNovoServico] = useState({ descricao: "", precoUnitario: "", quantidade: "1", codigo: "" })

  // Função para atualizar valor proforma
  const handleValorProformaChange = (idx: number, value: string) => {
    setItems(items => items.map((item, i) => i === idx ? { ...item, valorProforma: value } : item))
  }

  // Funções para serviços extras
  const handleAddServico = () => {
    if (!novoServico.descricao || !novoServico.precoUnitario) return;
    setServicos(servs => [
      ...servs,
      {
        descricao: novoServico.descricao,
        precoUnitario: Number(novoServico.precoUnitario),
        quantidade: Number(novoServico.quantidade),
        codigo: novoServico.codigo || `S${servs.length + 1}`,
        total: Number(novoServico.precoUnitario) * Number(novoServico.quantidade),
      },
    ])
    setNovoServico({ descricao: "", precoUnitario: "", quantidade: "1", codigo: "" })
  }
  const handleRemoveServico = (idx: number) => {
    setServicos(servs => servs.filter((_, i) => i !== idx))
  }
  const handleServicoChange = (idx: number, field: string, value: string) => {
    setServicos(servs => servs.map((s, i) => i === idx ? { ...s, [field]: value, total: field === "precoUnitario" || field === "quantidade" ? Number(field === "precoUnitario" ? value : s.precoUnitario) * Number(field === "quantidade" ? value : s.quantidade) : s.total } : s))
  }

  // Cálculos
  const subtotalProdutos = items.reduce(
    (acc: number, item: any) => acc + item.quantidade * (Number(item.valorProforma) || item.precoUnitario),
    0,
  )
  const subtotalPedido = items.reduce(
    (acc: number, item: any) => acc + item.quantidade * item.precoUnitario,
    0,
  )
  const totalServicos = servicos.reduce((acc: number, servico: any) => acc + (Number(servico.total) || 0), 0)
  const valorTotal = subtotalProdutos + totalServicos
  const diferenca = subtotalPedido - subtotalProdutos
  const cbmTotal = items.reduce(
    (acc: number, item: any) => acc + (item.cbmUnitario || 0) * item.quantidade,
    0,
  )

  // Notificar o pai sempre que items ou servicos mudarem
  useEffect(() => { if (onItemsChange) onItemsChange(items) }, [items])
  useEffect(() => { if (onServicesChange) onServicesChange(servicos) }, [servicos])

  const loadingPort = shippingPorts.find(p => p.id.toString() === proformaData.shippingPortId);
  const destinationPort = shippingPorts.find(p => p.id.toString() === proformaData.destinationPortId);

  return (
    <div className="space-y-6">
      {/* --- BLOCO DE REVISÃO E AVISO (INATIVO TEMPORARIAMENTE) --- */}
      {/*
      {!cleanPreview && (
        <Card>
          <CardHeader>
            ...
          </CardHeader>
        </Card>
      )}
      {!cleanPreview && (
        <Card className="border-orange-200 bg-orange-50">
          <CardContent className="p-4">
            ...
          </CardContent>
        </Card>
      )}
      */}

      {/* === INÍCIO VISUAL DA PROFORMA INVOICE === */}
      <div className={`bg-white border rounded-lg shadow-lg ${cleanPreview ? 'border-0 shadow-none' : ''}`}>
        <ProformaPreview proformaData={{
          ...proformaData,
          items: items,
          servicos: servicos,
          totais: {
            ...proformaData.totais,
            subtotal: subtotalProdutos,
            totalServicos: totalServicos,
            valorTotal: valorTotal,
            cbmTotal: cbmTotal,
          },
          loadingPortName: loadingPort ? `${loadingPort.codigo} - ${loadingPort.nome} (${loadingPort.pais})` : '',
          destinationPortName: destinationPort ? `${destinationPort.codigo} - ${destinationPort.nome} (${destinationPort.pais})` : '',
        }} />
      </div>
    </div>
  )
}
