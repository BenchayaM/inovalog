import { Badge } from "@/components/ui/badge";
import { Clock, HelpCircle, CheckCircle, FileText, Truck, ArrowLeft, AlertCircle, Lock } from "lucide-react";
import React from "react";
import { useTranslation } from "@/lib/TranslationProvider";

export type PedidoStatus =
  | "aguardando_analise"
  | "aguardando_proforma"
  | "confirmado"
  | "proforma_disponivel"
  | "producao"
  | "Producao"
  | "carregamento"
  | "Carregamento"
  | "transporte"
  | "Transporte"
  | "entregue"
  | "cancelado"
  | "pendente"
  | "em_analise"
  | "aprovado"
  | "rejeitado"
  | "finalizado"
  | "congelado";

interface PedidoStatusBadgeProps {
  status: PedidoStatus;
}

export const PedidoStatusBadge: React.FC<PedidoStatusBadgeProps & { statusFinalizado?: string }> = ({ status, statusFinalizado }) => {
  const { t } = useTranslation();
  
  // Badge cinza se finalizado
  if (statusFinalizado && statusFinalizado.toString().toLowerCase() === 'finalizado') {
    return (
      <span className="bg-gray-400 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("orderFinished")}>
        <Clock className="h-4 w-4" /> {t("orderFinished")}
      </span>
    );
  }
  // Normalizar o status para facilitar o switch
  const normalizedStatus = (status || "").toLowerCase().replace(/[-_ ]/g, "_");
  
  switch (normalizedStatus) {
    case "aguardando_analise":
      return (
        <span className="bg-blue-500 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("aguardando_analise") + " do administrador"}>
          <Clock className="h-4 w-4" /> {t("aguardando_analise")}
        </span>
      );
    case "aguardando_proforma":
      return (
        <span className="bg-orange-500 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("generate_proforma") + "..."}>
          <FileText className="h-4 w-4" /> {t("generate_proforma")}
        </span>
      );
    case "confirmado":
      return (
        <span className="bg-green-500 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("confirmado") + "!"}>
          <CheckCircle className="h-4 w-4" /> {t("confirmado")}
        </span>
      );
    case "proforma_disponivel":
      return (
        <span className="flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" style={{ background: '#A259FF', color: 'white' }} title={t("proforma_disponivel") + "..."}>
          <FileText className="h-4 w-4" style={{ color: '#A259FF', background: 'white', borderRadius: '3px', padding: '2px' }} /> {t("proforma_disponivel")}
        </span>
      );
    case "em_producao":
      return (
        <span className="bg-blue-700 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("inProduction")}>
          <CheckCircle className="h-4 w-4" /> {t("inProduction")}
        </span>
      );
    case "em_carregamento":
      return (
        <span className="bg-cyan-600 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("loadingStatus")}>
          <Truck className="h-4 w-4" /> {t("loadingStatus")}
        </span>
      );
    case "viajando":
      return (
        <span className="bg-pink-500 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("transport")}>
          <ArrowLeft className="h-4 w-4" /> {t("transport")}
        </span>
      );
    case "producao":
      return (
        <span className="bg-blue-700 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("production")}>
          <CheckCircle className="h-4 w-4" /> {t("production")}
        </span>
      );
    case "carregamento":
      return (
        <span className="bg-cyan-600 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("loadingStatus")}>
          <Truck className="h-4 w-4" /> {t("loadingStatus")}
        </span>
      );
    case "transporte":
      return (
        <span className="bg-pink-500 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("transport")}>
          <ArrowLeft className="h-4 w-4" /> {t("transport")}
        </span>
      );
    case "entregue":
      return (
        <span className="bg-green-600 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("delivered")}>
          <CheckCircle className="h-4 w-4" /> {t("delivered")}
        </span>
      );
    case "cancelado":
      return (
        <span className="bg-red-600 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("canceled")}>
          <AlertCircle className="h-4 w-4" /> {t("canceled")}
        </span>
      );
    case "pendente":
      return (
        <span className="bg-gray-500 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("pending")}>
          <Clock className="h-4 w-4" /> {t("pending")}
        </span>
      );
    case "em_analise":
      return (
        <span className="bg-yellow-500 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("inAnalysis")}>
          <HelpCircle className="h-4 w-4" /> {t("inAnalysis")}
        </span>
      );
    case "aprovado":
      return (
        <span className="bg-green-500 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("approved")}>
          <CheckCircle className="h-4 w-4" /> {t("approved")}
        </span>
      );
    case "rejeitado":
      return (
        <span className="bg-red-500 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("rejected")}>
          <AlertCircle className="h-4 w-4" /> {t("rejected")}
        </span>
      );
    case "finalizado":
      return (
        <span className="bg-gray-400 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("orderFinished")}>
          <Clock className="h-4 w-4" /> {t("orderFinished")}
        </span>
      );
    case "congelado":
      return (
        <span className="bg-gray-600 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("frozen")}>
          <Lock className="h-4 w-4" /> {t("frozen")}
        </span>
      );
    default:
      // Verificar se é "Producao" com P maiúsculo
      if (status === "Producao") {
        return (
          <span className="bg-blue-700 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("production")}>
            <CheckCircle className="h-4 w-4" /> {t("production")}
          </span>
        );
      }
      // Verificar se é "Carregamento" com C maiúsculo
      if (status === "Carregamento") {
        return (
          <span className="bg-cyan-600 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("loadingStatus")}>
            <Truck className="h-4 w-4" /> {t("loadingStatus")}
          </span>
        );
      }
      // Verificar se é "Transporte" com T maiúsculo
      if (status === "Transporte") {
        return (
          <span className="bg-pink-500 text-white flex items-center justify-center gap-1 rounded px-2 py-1 text-sm" title={t("transport")}>
            <ArrowLeft className="h-4 w-4" /> {t("transport")}
          </span>
        );
      }
      return null;
  }
}; 