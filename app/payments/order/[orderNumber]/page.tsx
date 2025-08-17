"use client"

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { CheckCircle } from 'lucide-react';
import { useTranslation } from '@/lib/TranslationProvider';
import { useParams } from 'next/navigation';
import { PedidoStatusBadge } from '@/components/PedidoStatusBadge';
import PaymentChat from '@/components/PaymentChat';

export default function ClientOrderSummaryPage() {
  const { t } = useTranslation();
  const params = useParams();
  const orderNumber = params.orderNumber;

  const [orderData, setOrderData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        setError(orderResult.error || t('errorFetchingOrder'));
        return;
      }

      const order = orderResult.data;
      
      // Debug: Log da estrutura dos dados
      console.log("Order Data Structure:", {
        orderNumber: order.numero,
        status: order.status_pedido,
        history: order.history,
        proforma: order.proforma,
        allKeys: Object.keys(order)
      });

      setOrderData(order);
    } catch (err: any) {
      console.error("Erro ao buscar dados:", err);
      setError(err.message || t('errorLoadingData'));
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



  // Função para mapear tipos de origem para nomes amigáveis
  const getPaymentMethodLabel = (origem: string) => {
    if (!origem) return t('notInformed');
    
    const methodMap: { [key: string]: string } = {
      'PI': t('proformaInvoice'),
      'transferencia': t('bankTransfer'),
      'repasse': t('transfer'),
      'servico': t('service'),
      'usar_credito': t('customerCredit'),
      'credito_cliente': t('creditAddition'),
      'dinheiro': t('cash'),
      'bank_transfer': t('bankTransfer'),
      'credit_card': t('creditCard'),
      'bank_slip': t('bankSlip'),
      'cash': t('cash'),
      'outro': t('other')
    };
    
    return methodMap[origem] || t('methodNotInformed');
  };

  if (loading) {
    return (
      <div className="container mx-auto p-4 md:p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <p>{t('loadingOrderData')}</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-4 md:p-6">
        <div className="text-center">
          <h2 className="text-xl font-bold text-red-600 mb-2">{t('error')}</h2>
          <p className="text-gray-600">{error}</p>
          <Button 
            onClick={() => window.location.reload()} 
            className="mt-4"
          >
            {t('tryAgain')}
          </Button>
        </div>
      </div>
    );
  }

  if (!orderData) {
    return (
      <div className="container mx-auto p-4 md:p-6">
        <div className="text-center">
          <h2 className="text-xl font-bold text-gray-600 mb-2">{t('orderNotFound')}</h2>
          <p className="text-gray-500">{t('orderNotFoundDescription')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('orderDetails')}</h1>
          <p className="text-gray-600">{t('order')}: {orderData.numero}</p>
        </div>
        <Button 
          onClick={fetchOrderData}
          variant="outline"
          size="sm"
          className="flex items-center gap-2"
        >
          ↻ Atualizar
        </Button>
      </div>

      {/* Etapas do Pedido com Badges */}
      <Card>
        <CardHeader>
          <CardTitle>{t('orderEvolution')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-8 gap-2">
              {/* Pedido */}
              <div className="flex flex-col items-center text-center">
                <Badge variant="default" className={`mb-2 ${orderData.status_pedido ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300'}`}>
                  <CheckCircle className="h-3 w-3 mr-1" />
                </Badge>
                <span className="text-xs font-medium">{t('order')}</span>
                <span className="text-xs text-muted-foreground">
                  {orderData.data_pedido ? new Date(orderData.data_pedido).toLocaleDateString('pt-BR') : '-'}
                </span>
              </div>
              
                             {/* Aguardando Análise */}
               <div className="flex flex-col items-center text-center">
                 <Badge variant="default" className={`mb-2 ${['aguardando_analise', 'aguardando_proforma', 'proforma_disponivel', 'producao', 'carregamento', 'transporte', 'finalizado'].includes(orderData.status_pedido) ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300'}`}>
                   <CheckCircle className="h-3 w-3 mr-1" />
                 </Badge>
                 <span className="text-xs font-medium">{t('awaitingAnalysis')}</span>
                                   <span className="text-xs text-muted-foreground">
                    {(() => {
                      // Só mostrar data se a etapa foi realmente ativada
                      const isStepActive = ['aguardando_analise', 'aguardando_proforma', 'proforma_disponivel', 'producao', 'carregamento', 'transporte', 'finalizado'].includes(orderData.status_pedido);
                      
                      if (!isStepActive) return "-";
                      
                      // Tentar diferentes fontes de data
                      const historyDate = (orderData.history || []).find((h) => h.status === "aguardando_analise")?.date;
                      const statusDate = orderData.status_analise_date;
                      const proformaDate = orderData.proforma?.data_emissao;
                      const createdDate = orderData.created_at;
                      const dataPedido = orderData.data_pedido;
                      
                      if (historyDate) return new Date(historyDate).toLocaleDateString('pt-BR');
                      if (statusDate) return new Date(statusDate).toLocaleDateString('pt-BR');
                      if (proformaDate && proformaDate !== '0000-00-00') return new Date(proformaDate).toLocaleDateString('pt-BR');
                      if (createdDate) return new Date(createdDate).toLocaleDateString('pt-BR');
                      if (dataPedido) return new Date(dataPedido).toLocaleDateString('pt-BR');
                      return "-";
                    })()}
                  </span>
               </div>
               
               {/* Aguardando Proforma */}
               <div className="flex flex-col items-center text-center">
                 <Badge variant="default" className={`mb-2 ${['aguardando_proforma', 'proforma_disponivel', 'producao', 'carregamento', 'transporte', 'finalizado'].includes(orderData.status_pedido) ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300'}`}>
                   <CheckCircle className="h-3 w-3 mr-1" />
                 </Badge>
                 <span className="text-xs font-medium">{t('awaitingProforma')}</span>
                                   <span className="text-xs text-muted-foreground">
                    {(() => {
                      // Só mostrar data se a etapa foi realmente ativada
                      const isStepActive = ['aguardando_proforma', 'proforma_disponivel', 'producao', 'carregamento', 'transporte', 'finalizado'].includes(orderData.status_pedido);
                      
                      if (!isStepActive) return "-";
                      
                      const historyDate = (orderData.history || []).find((h) => h.status === "aguardando_proforma")?.date;
                      const proformaDate = orderData.proforma?.data_emissao;
                      const createdDate = orderData.created_at;
                      const dataPedido = orderData.data_pedido;
                      
                      if (historyDate) return new Date(historyDate).toLocaleDateString('pt-BR');
                      if (proformaDate && proformaDate !== '0000-00-00') return new Date(proformaDate).toLocaleDateString('pt-BR');
                      if (createdDate) return new Date(createdDate).toLocaleDateString('pt-BR');
                      if (dataPedido) return new Date(dataPedido).toLocaleDateString('pt-BR');
                      return "-";
                    })()}
                  </span>
               </div>
               
               {/* Proforma Disponível */}
               <div className="flex flex-col items-center text-center">
                 <Badge variant="default" className={`mb-2 ${['proforma_disponivel', 'producao', 'carregamento', 'transporte', 'finalizado'].includes(orderData.status_pedido) ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300'}`}>
                   <CheckCircle className="h-3 w-3 mr-1" />
                 </Badge>
                 <span className="text-xs font-medium">{t('proformaGenerated')}</span>
                                   <span className="text-xs text-muted-foreground">
                    {(() => {
                      // Só mostrar data se a etapa foi realmente ativada
                      const isStepActive = ['proforma_disponivel', 'producao', 'carregamento', 'transporte', 'finalizado'].includes(orderData.status_pedido);
                      
                      if (!isStepActive) return "-";
                      
                      const historyDate = (orderData.history || []).find((h) => h.status === "proforma_disponivel")?.date;
                      const proformaDate = orderData.proforma?.data_emissao;
                      const createdDate = orderData.created_at;
                      const dataPedido = orderData.data_pedido;
                      
                      if (historyDate) return new Date(historyDate).toLocaleDateString('pt-BR');
                      if (proformaDate && proformaDate !== '0000-00-00') return new Date(proformaDate).toLocaleDateString('pt-BR');
                      if (createdDate) return new Date(createdDate).toLocaleDateString('pt-BR');
                      if (dataPedido) return new Date(dataPedido).toLocaleDateString('pt-BR');
                      return "-";
                    })()}
                  </span>
                </div>
                
                {/* Produção */}
                <div className="flex flex-col items-center text-center">
                  <Badge variant="default" className={`mb-2 ${['producao', 'carregamento', 'transporte', 'finalizado'].includes(orderData.status_pedido) ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300'}`}>
                    <CheckCircle className="h-3 w-3 mr-1" />
                  </Badge>
                  <span className="text-xs font-medium">{t('production')}</span>
                  <span className="text-xs text-muted-foreground">
                    {(() => {
                      // Só mostrar data se a etapa foi realmente ativada
                      const isStepActive = ['producao', 'carregamento', 'transporte', 'finalizado'].includes(orderData.status_pedido);
                      
                      if (!isStepActive) return "-";
                      
                      const historyDate = (orderData.history || []).find((h) => h.status === "producao")?.date;
                      const statusDate = orderData.status_producao_date;
                      const createdDate = orderData.created_at;
                      const dataPedido = orderData.data_pedido;
                      
                      if (historyDate) return new Date(historyDate).toLocaleDateString('pt-BR');
                      if (statusDate) return new Date(statusDate).toLocaleDateString('pt-BR');
                      if (createdDate) return new Date(createdDate).toLocaleDateString('pt-BR');
                      if (dataPedido) return new Date(dataPedido).toLocaleDateString('pt-BR');
                      return "-";
                    })()}
                  </span>
                </div>
                
                {/* Carregamento */}
                <div className="flex flex-col items-center text-center">
                  <Badge variant="default" className={`mb-2 ${['carregamento', 'transporte', 'finalizado'].includes(orderData.status_pedido) ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300'}`}>
                    <CheckCircle className="h-3 w-3 mr-1" />
                  </Badge>
                  <span className="text-xs font-medium">{t('loadingStatus')}</span>
                  <span className="text-xs text-muted-foreground">
                    {(() => {
                      // Só mostrar data se a etapa foi realmente ativada
                      const isStepActive = ['carregamento', 'transporte', 'finalizado'].includes(orderData.status_pedido);
                      
                      if (!isStepActive) return "-";
                      
                      const historyDate = (orderData.history || []).find((h) => h.status === "carregamento")?.date;
                      const statusDate = orderData.status_carregamento_date;
                      const createdDate = orderData.created_at;
                      const dataPedido = orderData.data_pedido;
                      
                      if (historyDate) return new Date(historyDate).toLocaleDateString('pt-BR');
                      if (statusDate) return new Date(statusDate).toLocaleDateString('pt-BR');
                      if (createdDate) return new Date(createdDate).toLocaleDateString('pt-BR');
                      if (dataPedido) return new Date(dataPedido).toLocaleDateString('pt-BR');
                      return "-";
                    })()}
                  </span>
                </div>
                
                {/* Transporte */}
                <div className="flex flex-col items-center text-center">
                  <Badge variant="default" className={`mb-2 ${['transporte', 'finalizado'].includes(orderData.status_pedido) ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300'}`}>
                    <CheckCircle className="h-3 w-3 mr-1" />
                  </Badge>
                  <span className="text-xs font-medium">{t('transport')}</span>
                  <span className="text-xs text-muted-foreground">
                    {(() => {
                      // Só mostrar data se a etapa foi realmente ativada
                      const isStepActive = ['transporte', 'finalizado'].includes(orderData.status_pedido);
                      
                      if (!isStepActive) return "-";
                      
                      const historyDate = (orderData.history || []).find((h) => h.status === "transporte")?.date;
                      const statusDate = orderData.status_transporte_date;
                      const createdDate = orderData.created_at;
                      const dataPedido = orderData.data_pedido;
                      
                      if (historyDate) return new Date(historyDate).toLocaleDateString('pt-BR');
                      if (statusDate) return new Date(statusDate).toLocaleDateString('pt-BR');
                      if (createdDate) return new Date(createdDate).toLocaleDateString('pt-BR');
                      if (dataPedido) return new Date(dataPedido).toLocaleDateString('pt-BR');
                      return "-";
                    })()}
                  </span>
                </div>
                
                {/* Finalizado */}
                <div className="flex flex-col items-center text-center">
                  <Badge variant="default" className={`mb-2 ${orderData.status_pedido === 'finalizado' ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300'}`}>
                    <CheckCircle className="h-3 w-3 mr-1" />
                  </Badge>
                  <span className="text-xs font-medium">{t('orderFinished')}</span>
                  <span className="text-xs text-muted-foreground">
                    {(() => {
                      // Só mostrar data se a etapa foi realmente ativada
                      const isStepActive = orderData.status_pedido === 'finalizado';
                      
                      if (!isStepActive) return "-";
                      
                      const historyDate = (orderData.history || []).find((h) => h.status === "finalizado")?.date;
                      const statusDate = orderData.status_finalizado_date;
                      const createdDate = orderData.created_at;
                      const dataPedido = orderData.data_pedido;
                      
                      if (historyDate) return new Date(historyDate).toLocaleDateString('pt-BR');
                      if (statusDate) return new Date(statusDate).toLocaleDateString('pt-BR');
                      if (createdDate) return new Date(createdDate).toLocaleDateString('pt-BR');
                      if (dataPedido) return new Date(dataPedido).toLocaleDateString('pt-BR');
                      return "-";
                    })()}
                  </span>
                </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Order Details */}
      <Card>
        <CardHeader>
          <CardTitle>{t('orderInformation')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-500">{t('orderNumber')}</p>
              <p className="text-lg font-semibold">{orderData.numero}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">{t('orderDate')}</p>
              <p className="text-lg">{new Date(orderData.data_pedido).toLocaleDateString('pt-BR')}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">{t('totalValue')}</p>
              <p className="text-lg font-semibold text-green-600">{formatCurrency(orderData.valor_total)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">{t('paidValue')}</p>
              <p className="text-lg font-semibold text-blue-600">{formatCurrency(orderData.totalPaid)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">{t('remainingValue')}</p>
              <p className={`text-lg font-semibold ${
                orderData.remainingAmount < 0 
                  ? "text-green-600" 
                  : orderData.remainingAmount > 0 
                    ? "text-red-600" 
                    : "text-gray-600"
              }`}>{formatCurrency(orderData.remainingAmount)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">{t('status')}</p>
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
            <CardTitle>{t('proformaInformation')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-500">{t('proformaNumber')}</p>
                <p className="text-lg font-semibold">{orderData.proforma.numero}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">{t('issueDate')}</p>
                <p className="text-lg">
                  {orderData.proforma.data_emissao && orderData.proforma.data_emissao !== '0000-00-00' && orderData.proforma.data_emissao !== '0000-00-00 00:00:00'
                    ? new Date(orderData.proforma.data_emissao).toLocaleDateString('pt-BR')
                    : t('dateNotInformed')
                  }
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">{t('proformaValue')}</p>
                <p className="text-lg font-semibold text-blue-600">{formatCurrency(orderData.proforma.subtotal)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment History */}
      <Card>
        <CardHeader>
          <CardTitle>{t('paymentHistory')}</CardTitle>
        </CardHeader>
        <CardContent>
          {orderData.payments && orderData.payments.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('date')}</TableHead>
                  <TableHead>{t('value')}</TableHead>
                  <TableHead>{t('method')}</TableHead>
                  <TableHead>{t('observation')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orderData.payments.map((payment: any) => (
                  <TableRow key={payment.id}>
                    <TableCell>{new Date(payment.data_pagamento).toLocaleDateString('pt-BR')}</TableCell>
                    <TableCell>{formatCurrency(payment.valor_pago)}</TableCell>
                    <TableCell>{getPaymentMethodLabel(payment.origem)}</TableCell>
                    <TableCell>{payment.observacao}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">{t('noPaymentsRegistered')}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Informações do Exportador e Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card do Exportador */}
        {orderData.proforma?.exporter && (
          <Card>
            <CardHeader>
              <CardTitle>{t('exporterInformation')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">{t('company')}</p>
                  <p className="text-lg font-semibold">{orderData.proforma.exporter.nome}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">{t('email')}</p>
                  <p className="text-lg">{orderData.proforma.exporter.email}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">{t('phone')}</p>
                  <p className="text-lg">{orderData.proforma.exporter.telefone}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

                 {/* Card do Chat */}
         <Card>
           <CardHeader>
             <CardTitle>{t('paymentChat')}</CardTitle>
           </CardHeader>
           <CardContent>
                           {orderData.payments && orderData.payments.length > 0 ? (
                <div className="space-y-4">
                  {orderData.payments.map((payment: any) => (
                    <div key={payment.id}>
                      <PaymentChat 
                        paymentId={payment.id} 
                        userType="cliente" 
                      />
                    </div>
                  ))}
                </div>
             ) : (
               <div className="text-center py-8">
                 <p className="text-gray-500">{t('noPaymentsForChat')}</p>
               </div>
             )}
           </CardContent>
         </Card>
      </div>
    </div>
  );
} 