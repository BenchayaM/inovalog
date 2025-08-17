import { NextResponse } from "next/server";
import { executeQuery, transaction } from "@/lib/database";
import bcrypt from "bcryptjs";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    console.log(`🔍 Buscando cliente ID: ${id}...`);

    if (!id) {
      return NextResponse.json({ success: false, message: "ID do cliente é obrigatório." }, { status: 400 });
    }

    const customerQuery = "SELECT * FROM customers WHERE id = ?";
    const rulesQuery = "SELECT * FROM customer_discount_rules WHERE customer_id = ? AND ativo = 1";

    const [customerResult, rulesResult] = await Promise.all([
      executeQuery(customerQuery, [id]),
      executeQuery(rulesQuery, [id])
    ]);

    const customer = (customerResult as any[])[0];

    if (!customer) {
        return NextResponse.json({ success: false, message: "Cliente não encontrado." }, { status: 404 });
    }

    customer.discountRules = rulesResult; // Anexa as regras ao objeto do cliente

    console.log(`✔️ Cliente ID: ${id} e suas regras encontrados.`);
    return NextResponse.json({ success: true, data: customer });

  } catch (error: any) {
    console.error("❌ Erro ao buscar cliente:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    console.log(`🗑️ Deletando permanentemente o cliente ID: ${id}...`);

    if (!id) {
      return NextResponse.json(
        { success: false, message: "ID do cliente é obrigatório." },
        { status: 400 }
      );
    }

    await transaction(async (connection) => {
      // Primeiro, deletar as regras de desconto associadas para evitar erro de chave estrangeira
      await connection.query(
        "DELETE FROM customer_discount_rules WHERE customer_id = ?",
        [id]
      );

      // Depois, deletar o cliente
      const [result] = await connection.query(
        "DELETE FROM customers WHERE id = ?",
        [id]
      );

      // 'as any' para acessar a propriedade 'affectedRows'
      if ((result as any).affectedRows === 0) {
        // Se o cliente não foi encontrado, lançar um erro para reverter a transação
        throw new Error("Cliente não encontrado.");
      }
    });

    console.log(`✔️ Cliente ID: ${id} deletado permanentemente.`);
    return NextResponse.json({
      success: true,
      message: "Cliente deletado com sucesso.",
    });
  } catch (error: any) {
    console.error("❌ Erro ao deletar cliente:", error);

    // Verifica erro de chave estrangeira (cliente possui pedidos ou cotações)
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.errno === 1451) {
      return NextResponse.json(
        { success: false, message: "Este cliente não pode ser excluído pois possui pedidos ou cotações em seu histórico." },
        { status: 409 } // 409 Conflict
      );
    }

    // Customizar a mensagem de erro se for o nosso erro customizado da transação
    if (error.message === "Cliente não encontrado.") {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 404 }
      );
    }

    // Erro genérico
    return NextResponse.json(
      { success: false, message: "Erro ao deletar cliente." },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { discountRules, selectedPorts, senha, ...customerData } = body;

    // Validação de duplicidade apenas do login (email de acesso) - ignorar o próprio cliente
    console.log('Validação de duplicidade do login:', { id, login: customerData.login });
    if (customerData.login) {
      const exists = await executeQuery(
        "SELECT id FROM customers WHERE login = ? AND id != ?",
        [customerData.login, id]
      );
      if ((exists as any[]).length > 0) {
        return NextResponse.json({ success: false, message: "Login já cadastrado." }, { status: 400 });
      }
    }

    await transaction(async (connection) => {
      console.log(`🔄 Iniciando atualização para o cliente ID: ${id}`);
      console.log('📦 Dados recebidos:', customerData);
      
      const allowedFields = [
        'nome', 'tipo', 'documento', 'email', 'telefone', 'endereco', 'cidade', 'estado', 
        'pais', 'nome_contato', 'cargo_contato', 'status', 'limite_credito', 'moeda_preferida',
        'login', 'website', 'cep', 'observacoes', 'telefone_contato', 'email_contato', 'ativo'
      ];
      const fieldsToUpdate = Object.keys(customerData).filter(key => allowedFields.includes(key));
      
      console.log('✅ Campos que serão atualizados:', fieldsToUpdate);

      if (fieldsToUpdate.length > 0) {
        const setClause = fieldsToUpdate.map(key => `${key} = ?`).join(', ');
        const values = fieldsToUpdate.map(key => customerData[key]);
        values.push(id);
        const query = `UPDATE customers SET ${setClause} WHERE id = ?`;
        console.log('🔍 Query de atualização:', query);
        console.log('📊 Valores:', values);
        await connection.query(query, values);
      }

      // Atualizar senha se fornecida
      if (senha && senha.length > 0) {
        console.log('🔐 Atualizando senha para cliente ID:', id);
        const senha_hash = await bcrypt.hash(senha, 10);
        console.log('🔐 Hash da nova senha gerado');
        await connection.query("UPDATE customers SET senha_hash = ? WHERE id = ?", [senha_hash, id]);
        console.log('✅ Senha atualizada com sucesso');
      } else {
        console.log('ℹ️ Nenhuma senha fornecida para atualização');
      }

      await connection.query("DELETE FROM customer_discount_rules WHERE customer_id = ?", [id]);

      if (discountRules && discountRules.length > 0) {
        for (const rule of discountRules) {
          await connection.query(
            `INSERT INTO customer_discount_rules (customer_id, categoria, tipo, percentual, observacao, ativo) VALUES (?, ?, ?, ?, ?, ?)`,
            [id, rule.categoria || null, rule.tipo || null, rule.percentual || 0, rule.observacao || null, 1]
          );
        }
      }

      // Atualizar portos de destino do cliente
      await connection.query("DELETE FROM customer_ports WHERE customer_id = ?", [id]);
      
      if (selectedPorts && selectedPorts.length > 0) {
        for (const portId of selectedPorts) {
          await connection.query(
            "INSERT INTO customer_ports (customer_id, port_id) VALUES (?, ?)",
            [id, portId]
          );
        }
      }
    });

    console.log(`✔️ Cliente ID: ${id} atualizado com sucesso.`);
    return NextResponse.json({ success: true, message: "Cliente atualizado com sucesso." });

  } catch (error: any) {
    console.error("❌ Erro ao atualizar cliente:", error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
} 