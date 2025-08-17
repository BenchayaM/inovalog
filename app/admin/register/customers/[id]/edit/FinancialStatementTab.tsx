"use client"

import { useEffect, useState } from "react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface FinancialStatementTabProps {
  customerId: string | string[]
}

export default function FinancialStatementTab({ customerId }: FinancialStatementTabProps) {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!customerId) return
    setLoading(true)
    fetch(`/api/customers/${customerId}/financial-statement`)
      .then(res => res.json())
      .then(json => {
        if (json.success) {
          setData(json)
        } else {
          setError(json.error || "Erro ao buscar extrato financeiro")
        }
      })
      .catch(() => setError("Erro ao buscar extrato financeiro"))
      .finally(() => setLoading(false))
  }, [customerId])

  if (loading) return <div className="p-4">Carregando extrato financeiro...</div>
  if (error) return <div className="p-4 text-red-600">{error}</div>
  if (!data) return null

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Resumo Financeiro</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div className="text-gray-600 text-sm">Total de Pedidos</div>
              <div className="text-lg font-bold">{data.totalPedidos?.toLocaleString(undefined, { style: 'currency', currency: 'USD' })}</div>
            </div>
            <div>
              <div className="text-gray-600 text-sm">Total Pago</div>
              <div className="text-lg font-bold text-green-700">{data.totalPago?.toLocaleString(undefined, { style: 'currency', currency: 'USD' })}</div>
            </div>
            <div>
              <div className="text-gray-600 text-sm">Crédito Disponível</div>
              <div className="text-lg font-bold text-blue-700">{data.totalCreditoDisponivel?.toLocaleString(undefined, { style: 'currency', currency: 'USD' })}</div>
            </div>
            <div>
              <div className="text-gray-600 text-sm">Crédito Usado</div>
              <div className="text-lg font-bold text-purple-700">{data.totalCreditoUsado?.toLocaleString(undefined, { style: 'currency', currency: 'USD' })}</div>
            </div>
            <div>
              <div className="text-gray-600 text-sm">Saldo a Pagar</div>
              <div className="text-lg font-bold text-red-700">{data.saldoAPagar?.toLocaleString(undefined, { style: 'currency', currency: 'USD' })}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-2 mb-2">
        <Button variant="outline">Registrar Pagamento</Button>
        <Button variant="outline">Registrar Crédito</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pedidos</CardTitle>
        </CardHeader>
        <CardContent>
          <table className="w-full text-xs">
            <thead>
              <tr>
                <th className="text-left">Número</th>
                <th>Data</th>
                <th>Valor</th>
                <th>Moeda</th>
              </tr>
            </thead>
            <tbody>
              {data.orders?.map((order: any) => (
                <tr key={order.id}>
                  <td>{order.numero}</td>
                  <td>{order.data_pedido?.slice(0,10)}</td>
                  <td>{Number(order.valor_total).toLocaleString(undefined, { style: 'currency', currency: order.moeda || 'USD' })}</td>
                  <td>{order.moeda}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Proformas</CardTitle>
        </CardHeader>
        <CardContent>
          <table className="w-full text-xs">
            <thead>
              <tr>
                <th className="text-left">Número</th>
                <th>Pedido</th>
                <th>Data</th>
                <th>Valor</th>
                <th>Moeda</th>
              </tr>
            </thead>
            <tbody>
              {data.proformas?.map((p: any) => (
                <tr key={p.id}>
                  <td>{p.numero}</td>
                  <td>{p.order_id}</td>
                  <td>{p.data_emissao?.slice(0,10)}</td>
                  <td>{Number(p.subtotal).toLocaleString(undefined, { style: 'currency', currency: p.moeda || 'USD' })}</td>
                  <td>{p.moeda}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pagamentos</CardTitle>
        </CardHeader>
        <CardContent>
          <table className="w-full text-xs">
            <thead>
              <tr>
                <th>Data</th>
                <th>Valor</th>
                <th>Origem</th>
                <th>Pedido</th>
                <th>Proforma</th>
                <th>Observação</th>
              </tr>
            </thead>
            <tbody>
              {data.pagamentos?.map((p: any) => (
                <tr key={p.id}>
                  <td>{p.data_pagamento?.slice(0,19).replace('T',' ')}</td>
                  <td>{Number(p.valor_pago).toLocaleString(undefined, { style: 'currency', currency: 'USD' })}</td>
                  <td>{p.origem}</td>
                  <td>{p.order_id}</td>
                  <td>{p.proforma_id}</td>
                  <td>{p.observacao}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Créditos</CardTitle>
        </CardHeader>
        <CardContent>
          <table className="w-full text-xs">
            <thead>
              <tr>
                <th>Data</th>
                <th>Valor</th>
                <th>Descrição</th>
                <th>Usado em Pagamento</th>
              </tr>
            </thead>
            <tbody>
              {data.creditos?.map((c: any) => (
                <tr key={c.id}>
                  <td>{c.data_credito?.slice(0,19).replace('T',' ')}</td>
                  <td>{Number(c.valor).toLocaleString(undefined, { style: 'currency', currency: 'USD' })}</td>
                  <td>{c.descricao}</td>
                  <td>{c.usado_em_pagamento_id ? `Sim (${c.usado_em_pagamento_id})` : 'Não'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
} 