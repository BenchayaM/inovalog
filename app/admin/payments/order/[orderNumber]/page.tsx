"use client"

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/lib/TranslationProvider';
import { useParams, useRouter } from 'next/navigation';
import { PedidoStatusBadge } from '@/components/PedidoStatusBadge';
import { ArrowLeft } from 'lucide-react';
import PaymentChat from '@/components/PaymentChat';

export default function AdminOrderSummaryPage() {
  const { t } = useTranslation();
  const params = useParams();
  const router = useRouter();
  const orderNumber = params.orderNumber;

  const [orderData, setOrderData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clientId, setClientId] = useState<number | null>(null);
  const [totalPurchases, setTotalPurchases] = useState<number>(0);
  const [clientName, setClientName] = useState<string>("");
  const [clientCredit, setClientCredit] = useState<number>(0);
  const [totalOrders, setTotalOrders] = useState<number>(0);

  // Log de acesso à página
  useEffect(() => {
    console.log('=== LOG ACESSO PÁGINA DETALHES PEDIDO ADMIN ===')
    console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
    console.log('Número do Pedido:', orderNumber)
    console.log('URL:', window.location.href)
    console.log('User Agent:', navigator.userAgent)
    console.log('================================================')
  }, [orderNumber]);

  // Função para buscar dados do pedido
  const fetchOrderData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Buscar pedido pelo número
      const resOrder = await fetch(`/api/orders/by-number/${orderNumber}?t=${Date.now()}&v=${Math.random()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });
      const orderResult = await resOrder.json();
      
      if (!orderResult.success) {
        setError(orderResult.error || "Erro ao buscar pedido");
        return;
      }

      const order = orderResult.data;
      console.log('Dados do pedido recebidos:', order);
      console.log('Dados da proforma:', order.proforma);
      setOrderData(order);
      setClientId(order.customer_id);

      // Buscar dados financeiros do cliente
      const resClient = await fetch(`/api/customers/${order.customer_id}/financial-statement`);
      const clientResult = await resClient.json();
      
      if (clientResult.success) {
        setTotalPurchases(clientResult.totalPurchases || 0);
        setClientCredit(clientResult.clientCredit || 0);
        setClientName(order.cliente_nome || "");
        setTotalOrders(clientResult.totalOrders || 0);
      }
    } catch (err: any) {
      console.error("Erro ao buscar dados:", err);
      setError(err.message || "Erro ao carregar dados");
    } finally {
      setLoading(false);
    }
  };

  // Buscar dados do pedido
  useEffect(() => {
    if (orderNumber) {
      fetchOrderData();
    }
  }, [orderNumber]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    })
      .format(value)
      .replace('US$', '$');
  };



  if (loading) {
    return (
      <div className="container mx-auto p-4 md:p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <p>{t("loadingOrderData")}</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-4 md:p-6">
        <div className="text-center">
          <h2 className="text-xl font-bold text-red-600 mb-2">{t("error")}</h2>
          <p className="text-gray-600">{error}</p>
          <Button 
            onClick={() => window.location.reload()} 
            className="mt-4"
          >
            {t("tryAgain")}
          </Button>
        </div>
      </div>
    );
  }

  if (!orderData) {
    return (
      <div className="container mx-auto p-4 md:p-6">
        <div className="text-center">
          <h2 className="text-xl font-bold text-gray-600 mb-2">{t("orderNotFound")}</h2>
          <p className="text-gray-500">{t("orderNotFoundMessage", { orderNumber })}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-4">
        <Button 
          variant="outline" 
          size="icon" 
          onClick={() => {
            console.log('=== LOG BOTÃO VOLTAR PÁGINA DETALHES PEDIDO ===')
            console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
            console.log('Número do Pedido:', orderNumber)
            console.log('URL atual:', window.location.href)
            console.log('=================================================')
            router.back();
          }}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{t("orderDetails")}</h1>
          <p className="text-gray-600">{t("order")}: {orderData.numero}</p>
        </div>
        <Button 
          onClick={fetchOrderData}
          variant="outline"
          size="sm"
          className="flex items-center gap-2"
        >
          ↻ {t("refresh")}
        </Button>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">{t("clientCredit")}</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(clientCredit)}</p>
                <p className="text-xs text-muted-foreground">{t("creditAvailableForFuturePurchases")}</p>
              </div>
              <div className="rounded-full bg-green-100 p-3">
                <div className="h-5 w-5 text-green-600">$</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">{t("totalPaid")}</p>
                <p className="text-2xl font-bold text-blue-600">{formatCurrency(orderData.totalPaid || 0)}</p>
                <p className="text-xs text-muted-foreground">{t("totalValuePaid")}</p>
              </div>
              <div className="rounded-full bg-blue-100 p-3">
                <div className="h-5 w-5 text-blue-600">✓</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">
                  {orderData.remainingAmount < 0 ? t("totalCredit") : t("totalDebt")}
                </p>
                <p className={`text-2xl font-bold ${
                  orderData.remainingAmount < 0 
                    ? "text-green-600" 
                    : orderData.remainingAmount > 0 
                      ? "text-red-600" 
                      : "text-gray-600"
                }`}>{formatCurrency(orderData.remainingAmount)}</p>
                <p className="text-xs text-muted-foreground">
                  {orderData.remainingAmount < 0 
                    ? t("creditAvailableForClient") 
                    : orderData.remainingAmount > 0 
                      ? t("debtPendingToReceive") 
                      : t("orderPaid")
                  }
                </p>
              </div>
              <div className="rounded-full bg-red-100 p-3">
                <div className="h-5 w-5 text-red-600">!</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Order Details */}
      <Card>
        <CardHeader>
          <CardTitle>{t("orderInformation")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-500">{t("orderNumber")}</p>
              <p className="text-lg font-semibold">{orderData.numero}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">{t("orderDate")}</p>
              <p className="text-lg">{new Date(orderData.data_pedido).toLocaleDateString('pt-BR')}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">{t("totalValue")}</p>
              <p className="text-lg font-semibold text-green-600">{formatCurrency(orderData.valor_total)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">{t("paidValue")}</p>
              <p className="text-lg font-semibold text-blue-600">{formatCurrency(orderData.totalPaid || 0)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">{t("remainingValue")}</p>
              <p className={`text-lg font-semibold ${
                orderData.remainingAmount < 0 
                  ? "text-green-600" 
                  : orderData.remainingAmount > 0 
                    ? "text-red-600" 
                    : "text-gray-600"
              }`}>{formatCurrency(orderData.remainingAmount)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">{t("status")}</p>
              <div className="flex items-center">
                {orderData.status_pedido && <PedidoStatusBadge status={orderData.status_pedido} statusFinalizado={orderData.status_finalizado} />}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Proforma Information */}
      {orderData.proforma && (
        <Card>
          <CardHeader>
            <CardTitle>{t("proformaInformation")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-500">{t("proformaNumber")}</p>
                <p className="text-lg font-semibold">{orderData.proforma.numero}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">{t("emissionDate")}</p>
                <p className="text-lg">
                  {orderData.proforma.data_emissao && orderData.proforma.data_emissao !== '0000-00-00' && orderData.proforma.data_emissao !== '0000-00-00 00:00:00'
                    ? new Date(orderData.proforma.data_emissao).toLocaleDateString('pt-BR')
                    : t("dateNotInformed")
                  }
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">{t("proformaValue")}</p>
                <p className="text-lg font-semibold text-blue-600">
                  {orderData.proforma && orderData.proforma.subtotal 
                    ? formatCurrency(orderData.proforma.subtotal)
                    : 'R$ 0,00'
                  }
                </p>
                {orderData.proforma && (
                  <p className="text-xs text-gray-500 mt-1">
                    {t("calculatedValue")}: {orderData.proforma.subtotal || 0}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment History */}
      <Card>
        <CardHeader>
          <CardTitle>{t("paymentHistory")}</CardTitle>
        </CardHeader>
        <CardContent>
          {orderData.payments && orderData.payments.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("date")}</TableHead>
                  <TableHead>{t("value")}</TableHead>
                  <TableHead>{t("method")}</TableHead>
                  <TableHead>{t("observation")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orderData.payments.map((payment: any) => (
                  <TableRow key={payment.id}>
                    <TableCell>{new Date(payment.data_pagamento).toLocaleDateString('pt-BR')}</TableCell>
                    <TableCell>{formatCurrency(payment.valor_pago)}</TableCell>
                    <TableCell>{payment.origem}</TableCell>
                    <TableCell>{payment.observacao}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">{t("noPaymentsRegistered")}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Informações do Cliente e Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card do Cliente */}
        <Card>
          <CardHeader>
            <CardTitle>{t("clientInformation")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-500">{t("name")}</p>
                <p className="text-lg font-semibold">{clientName}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">{t("phone")}</p>
                <p className="text-lg">{orderData.cliente_telefone || t("notInformed")}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">{t("email")}</p>
                <p className="text-lg">{orderData.cliente_email || t("notInformed")}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card do Chat */}
        <Card>
          <CardHeader>
            <CardTitle>{t("paymentChat")}</CardTitle>
          </CardHeader>
          <CardContent>
            {orderData.payments && orderData.payments.length > 0 ? (
              <div className="space-y-4">
                {orderData.payments.map((payment: any) => (
                  <div key={payment.id}>
                    <PaymentChat 
                      paymentId={payment.id} 
                      userType="admin" 
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500">{t("noPaymentsRegistered")}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 