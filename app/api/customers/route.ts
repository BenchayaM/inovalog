import { NextResponse } from "next/server"
import { executeQuery, transaction } from "@/lib/database"
import bcrypt from "bcryptjs"
import { sendEmail, createNewAccountEmail } from "@/lib/email-notifications"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = (page - 1) * limit;

    // Buscar total de clientes
    const totalResult = await executeQuery("SELECT COUNT(*) as total FROM customers") as any[];
    const total = totalResult[0]?.total || 0;

    // Buscar clientes com paginação
    const customers = await executeQuery(
      `SELECT id, nome, tipo, documento, email, telefone, endereco, cidade, estado, 
       pais, nome_contato, cargo_contato, status, limite_credito, moeda_preferida, 
       login, created_at, ativo, ativo_sistema, website, cep, observacoes, 
       telefone_contato, email_contato
       FROM customers 
       ORDER BY nome 
       LIMIT ? OFFSET ?`,
      [limit, offset]
    ) as any[]

    const totalPages = Math.ceil(total / limit);

    return NextResponse.json({
      success: true,
      data: customers,
      total,
      totalPages,
      page,
      limit
    })
  } catch (error) {
    return NextResponse.json({ 
      success: false, 
      error: "Erro ao buscar clientes",
      details: error instanceof Error ? error.message : error 
    }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { discountRules = [], selectedPorts = [], senha, ...customerData } = body;
    
    // Extrai os dados necessários para lógica posterior (email)
    const { nome, email, login } = customerData;

    // Validações básicas
    if (!customerData.nome || !customerData.pais) {
      return NextResponse.json({ error: "Nome e país são obrigatórios" }, { status: 400 });
    }

    // Validação de duplicidade apenas do login (email de acesso)
    if (login) {
      const exists = await executeQuery(
        "SELECT id FROM customers WHERE login = ?",
        [login]
      );
      if ((exists as any[]).length > 0) {
        return NextResponse.json({ error: "Login já cadastrado." }, { status: 400 });
      }
    }

    const customerId = await transaction(async (connection) => {
      // 1. Inserir o cliente
      const allowedFields = [
        'nome', 'tipo', 'documento', 'email', 'telefone', 'endereco', 'cidade', 'estado', 
        'pais', 'nome_contato', 'cargo_contato', 'status', 'limite_credito', 'moeda_preferida',
        'login', 'website', 'cep', 'observacoes', 'telefone_contato', 'email_contato', 'ativo',
        'ativo_sistema', 'primeiro_acesso'
      ];
      
      const dataToInsert: { [key: string]: any } = {
        tipo: 'empresa',
        status: 'ativo',
        ativo: 1,
        ativo_sistema: 0,
        primeiro_acesso: 1,
        moeda_preferida: 'USD',
        ...customerData
      };

      if (login && senha) {
        dataToInsert.senha_hash = await bcrypt.hash(senha, 10);
        dataToInsert.ativo_sistema = 1; // Ativa o acesso ao sistema se tiver login/senha
      }
      
      const fieldsToInsert = Object.keys(dataToInsert).filter(key => allowedFields.includes(key) || key === 'senha_hash');

      const columns = fieldsToInsert.join(', ');
      const placeholders = fieldsToInsert.map(() => '?').join(', ');
      const values = fieldsToInsert.map(field => dataToInsert[field]);
      
      const insertQuery = `INSERT INTO customers (${columns}, created_at) VALUES (${placeholders}, NOW())`;
      
      const [result] = await connection.query(insertQuery, values);
      const newCustomerId = (result as any).insertId;

      // 2. Inserir as regras de desconto
      if (discountRules.length > 0) {
        for (const rule of discountRules) {
          await connection.query(`INSERT INTO customer_discount_rules (customer_id, categoria, tipo, percentual, observacao, ativo)
             VALUES (?, ?, ?, ?, ?, ?)`, [newCustomerId, rule.categoria || null, rule.tipo || null, rule.percentual || 0, rule.observacao || null, 1]);
        }
      }

      // 3. Inserir os portos de destino
      if (selectedPorts.length > 0) {
        for (const portId of selectedPorts) {
          await connection.query(
            "INSERT INTO customer_ports (customer_id, port_id) VALUES (?, ?)",
            [newCustomerId, portId]
          );
        }
      }
      return newCustomerId;
    });

    // 3. Enviar email de boas-vindas (fora da transação)
    if (login && senha) {
      try {
        await sendEmail(createNewAccountEmail({ nome, email: email || login, login }));
      } catch (emailError) {
        console.error("Erro ao enviar email de boas-vindas:", emailError);
        // Não re-lançar o erro, pois o cliente já foi criado. Apenas logar.
      }
    }

    return NextResponse.json({ success: true, message: "Cliente criado com sucesso!", id: customerId });

  } catch (error: any) {
    console.error("❌ Erro ao criar cliente:", error);
    if (error.code === 'ER_DUP_ENTRY') {
        return NextResponse.json({ error: "Erro: Login ou Email já cadastrado." }, { status: 409 });
    }
    return NextResponse.json({ error: "Erro ao criar cliente: " + error.message }, { status: 500 });
  }
}
