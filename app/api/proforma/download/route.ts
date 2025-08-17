import { NextRequest, NextResponse } from "next/server";
import { executeQuery } from "@/lib/database";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const number = searchParams.get('number');
    const orderId = searchParams.get('orderId');

    if (!number && !orderId) {
      return NextResponse.json({ 
        success: false, 
        error: "Número da proforma ou ID do pedido é obrigatório" 
      }, { status: 400 });
    }

    // Buscar proforma
    let query = "SELECT * FROM proforma_invoices WHERE ";
    let params: any[] = [];
    
    if (number) {
      query += "numero = ?";
      params.push(number);
    } else {
      query += "order_id = ?";
      params.push(orderId);
    }

    const proformaRows = await executeQuery(query, params) as any[];
    
    if (!proformaRows || proformaRows.length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: "Proforma não encontrada" 
      }, { status: 404 });
    }

    const proforma = proformaRows[0];
    const proformaData = proforma.snapshot_json ? JSON.parse(proforma.snapshot_json) : {};

    // Gerar HTML da proforma
    const htmlContent = generateProformaHTML(proformaData, proforma.numero);

    // Retornar HTML como download (pode ser impresso como PDF pelo navegador)
    return new NextResponse(htmlContent, {
      headers: {
        'Content-Type': 'text/html',
        'Content-Disposition': `attachment; filename="proforma-${proforma.numero}.html"`,
        'Content-Length': Buffer.byteLength(htmlContent, 'utf8').toString()
      }
    });

  } catch (error) {
    console.error("Erro ao gerar PDF da proforma:", error);
    return NextResponse.json({ 
      success: false, 
      error: "Erro ao gerar PDF da proforma", 
      details: error instanceof Error ? error.message : error 
    }, { status: 500 });
  }
}

function generateProformaHTML(proformaData: any, numero: string): string {
  const cliente = proformaData.cliente || {};
  const items = proformaData.items || [];
  const servicos = proformaData.servicos || [];
  const configuracao = proformaData.configuracao || {};

  // Calcular totais
  const subtotal = items.reduce((sum: number, item: any) => {
    const precoUnitario = Number(item.precoUnitario || item.preco_unitario || 0);
    const quantidade = Number(item.quantidade || 1);
    return sum + (precoUnitario * quantidade);
  }, 0);
  
  const totalServicos = servicos.reduce((sum: number, servico: any) => {
    const precoUnitario = Number(servico.precoUnitario || servico.preco_unitario || 0);
    const quantidade = Number(servico.quantidade || 1);
    return sum + (precoUnitario * quantidade);
  }, 0);
  
  const total = subtotal + totalServicos;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Proforma Invoice - ${numero}</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          margin: 0;
          padding: 20px;
          color: #333;
        }
        .header {
          text-align: center;
          margin-bottom: 30px;
          border-bottom: 2px solid #333;
          padding-bottom: 20px;
        }
        .company-info {
          text-align: center;
          margin-bottom: 20px;
        }
        .proforma-number {
          font-size: 24px;
          font-weight: bold;
          color: #2563eb;
          margin-bottom: 10px;
        }
        .date-info {
          display: flex;
          justify-content: space-between;
          margin-bottom: 30px;
        }
        .client-info {
          margin-bottom: 30px;
        }
        .client-info h3 {
          margin-bottom: 10px;
          color: #2563eb;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }
        th, td {
          border: 1px solid #ddd;
          padding: 8px;
          text-align: left;
        }
        th {
          background-color: #f8f9fa;
          font-weight: bold;
        }
        .total-row {
          font-weight: bold;
          background-color: #f8f9fa;
        }
                 .footer {
           margin-top: 40px;
           font-size: 12px;
           color: #666;
         }
         .terms {
           margin-top: 20px;
           padding: 15px;
           background-color: #f8f9fa;
           border-left: 4px solid #2563eb;
         }
         @media print {
           body {
             margin: 0;
             padding: 10px;
           }
           .print-instructions {
             display: none;
           }
         }
         .print-instructions {
           background-color: #fff3cd;
           border: 1px solid #ffeaa7;
           padding: 10px;
           margin-bottom: 20px;
           border-radius: 5px;
           text-align: center;
         }
      </style>
    </head>
    <body>
      <div class="print-instructions">
        <strong>📄 Instruções para PDF:</strong> Abra este arquivo no navegador e pressione Ctrl+P (ou Cmd+P no Mac) para salvar como PDF.
      </div>
      <div class="header">
        <div class="company-info">
          <h1>INOVA LOG</h1>
          <p>Proforma Invoice</p>
        </div>
        <div class="proforma-number">${numero}</div>
      </div>

      <div class="date-info">
        <div>
          <strong>Data de Emissão:</strong> ${new Date(proformaData.dataEmissao || Date.now()).toLocaleDateString('pt-BR')}
        </div>
        <div>
          <strong>Data de Validade:</strong> ${new Date(proformaData.dataValidade || Date.now()).toLocaleDateString('pt-BR')}
        </div>
      </div>

      <div class="client-info">
        <h3>Informações do Cliente</h3>
        <p><strong>Nome:</strong> ${cliente.nome || 'N/A'}</p>
        <p><strong>Endereço:</strong> ${cliente.endereco || 'N/A'}</p>
        <p><strong>Telefone:</strong> ${cliente.telefone || 'N/A'}</p>
        <p><strong>Email:</strong> ${cliente.email || 'N/A'}</p>
        <p><strong>Documento:</strong> ${cliente.documento || 'N/A'}</p>
      </div>

      <h3>Itens da Proforma</h3>
      <table>
        <thead>
          <tr>
            <th>Item</th>
            <th>Descrição</th>
            <th>Quantidade</th>
            <th>Preço Unitário</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((item: any, index: number) => {
            const precoUnitario = Number(item.precoUnitario || item.preco_unitario || 0);
            const quantidade = Number(item.quantidade || 1);
            return `
              <tr>
                <td>${index + 1}</td>
                <td>${item.descricao || item.name || 'N/A'}</td>
                <td>${quantidade}</td>
                <td>$${precoUnitario.toFixed(2)}</td>
                <td>$${(precoUnitario * quantidade).toFixed(2)}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>

             ${servicos.length > 0 ? `
         <h3>Serviços</h3>
         <table>
           <thead>
             <tr>
               <th>Serviço</th>
               <th>Quantidade</th>
               <th>Preço Unitário</th>
               <th>Total</th>
             </tr>
           </thead>
           <tbody>
             ${servicos.map((servico: any, index: number) => {
               const precoUnitario = Number(servico.precoUnitario || servico.preco_unitario || 0);
               const quantidade = Number(servico.quantidade || 1);
               return `
                 <tr>
                   <td>${servico.nome || servico.name || 'N/A'}</td>
                   <td>${quantidade}</td>
                   <td>$${precoUnitario.toFixed(2)}</td>
                   <td>$${(precoUnitario * quantidade).toFixed(2)}</td>
                 </tr>
               `;
             }).join('')}
           </tbody>
         </table>
       ` : ''}

      <table>
        <tbody>
          <tr>
            <td colspan="4" style="text-align: right;"><strong>Subtotal:</strong></td>
            <td>$${subtotal.toFixed(2)}</td>
          </tr>
          ${totalServicos > 0 ? `
            <tr>
              <td colspan="4" style="text-align: right;"><strong>Total Serviços:</strong></td>
              <td>$${totalServicos.toFixed(2)}</td>
            </tr>
          ` : ''}
          <tr class="total-row">
            <td colspan="4" style="text-align: right;"><strong>Total:</strong></td>
            <td>$${total.toFixed(2)}</td>
          </tr>
        </tbody>
      </table>

      ${configuracao.observacoes ? `
        <div class="terms">
          <h4>Observações:</h4>
          <p>${configuracao.observacoes}</p>
        </div>
      ` : ''}

      ${configuracao.termosEspeciais ? `
        <div class="terms">
          <h4>Termos Especiais:</h4>
          <p>${configuracao.termosEspeciais}</p>
        </div>
      ` : ''}

      <div class="footer">
        <p>Este documento é uma proforma invoice e não representa uma fatura final.</p>
        <p>Gerado em: ${new Date().toLocaleString('pt-BR')}</p>
      </div>
    </body>
    </html>
  `;
} 