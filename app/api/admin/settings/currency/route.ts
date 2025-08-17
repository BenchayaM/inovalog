import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/database';

export async function GET() {
  try {
    // Buscar todas as moedas
    const currencies = await executeQuery(
      `SELECT id, codigo, nome, simbolo, taxa_cambio_usd, pais_origem, ativo, created_at, updated_at 
       FROM currencies 
       ORDER BY codigo`
    ) as any[];

    // Buscar configuração da moeda padrão do sistema
    const defaultCurrency = await executeQuery(
      `SELECT valor FROM system_settings WHERE chave = 'default_currency'`
    ) as any[];

    const systemDefaultCurrency = defaultCurrency.length > 0 ? defaultCurrency[0].valor : 'USD';

    // Mapear moedas para o frontend
    const mappedCurrencies = currencies.map(currency => ({
      id: currency.id,
      code: currency.codigo,
      name: currency.nome,
      symbol: currency.simbolo,
      rate: parseFloat(currency.taxa_cambio_usd),
      country: currency.pais_origem,
      isBase: currency.codigo === systemDefaultCurrency,
      isActive: currency.ativo === 1,
      lastUpdate: new Date(currency.updated_at).toLocaleString('pt-BR'),
      createdAt: new Date(currency.created_at).toLocaleDateString('pt-BR'),
      updatedAt: new Date(currency.updated_at).toLocaleDateString('pt-BR')
    }));

    return NextResponse.json({
      success: true,
      data: mappedCurrencies,
      systemDefaultCurrency
    });

  } catch (error) {
    console.error('Erro ao buscar moedas:', error);
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor'
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, name, symbol, rate, country, isActive } = body;

    // Validar dados obrigatórios
    if (!code || !name || !symbol || !rate || !country) {
      return NextResponse.json({
        success: false,
        error: 'Código, nome, símbolo, taxa e país são obrigatórios'
      }, { status: 400 });
    }

    // Verificar se código já existe
    const existingCurrency = await executeQuery(
      `SELECT id FROM currencies WHERE codigo = ?`,
      [code]
    ) as any[];

    if (existingCurrency.length > 0) {
      return NextResponse.json({
        success: false,
        error: 'Código de moeda já existe'
      }, { status: 400 });
    }

    // Inserir nova moeda
    const result = await executeQuery(
      `INSERT INTO currencies (codigo, nome, simbolo, taxa_cambio_usd, pais_origem, ativo, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [code, name, symbol, rate, country, isActive ? 1 : 0]
    );

    return NextResponse.json({
      success: true,
      message: 'Moeda criada com sucesso',
      data: { id: (result as any).insertId }
    });

  } catch (error) {
    console.error('Erro ao criar moeda:', error);
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor'
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, code, name, symbol, rate, country, isActive, setAsDefault } = body;

    // Validar dados obrigatórios
    if (!id || !code || !name || !symbol || !rate || !country) {
      return NextResponse.json({
        success: false,
        error: 'ID, código, nome, símbolo, taxa e país são obrigatórios'
      }, { status: 400 });
    }

    // Verificar se código já existe (exceto para a própria moeda)
    const existingCurrency = await executeQuery(
      `SELECT id FROM currencies WHERE codigo = ? AND id != ?`,
      [code, id]
    ) as any[];

    if (existingCurrency.length > 0) {
      return NextResponse.json({
        success: false,
        error: 'Código de moeda já existe'
      }, { status: 400 });
    }

    // Atualizar moeda
    await executeQuery(
      `UPDATE currencies SET 
       codigo = ?, 
       nome = ?, 
       simbolo = ?, 
       taxa_cambio_usd = ?, 
       pais_origem = ?, 
       ativo = ?, 
       updated_at = NOW() 
       WHERE id = ?`,
      [code, name, symbol, rate, country, isActive ? 1 : 0, id]
    );

    // Se deve ser definida como padrão, atualizar configuração do sistema
    if (setAsDefault) {
      await executeQuery(
        `INSERT INTO system_settings (chave, valor, tipo, categoria, descricao, created_at, updated_at) 
         VALUES ('default_currency', ?, 'string', 'financial', 'Moeda padrão do sistema', NOW(), NOW()) 
         ON DUPLICATE KEY UPDATE 
         valor = VALUES(valor), 
         updated_at = NOW()`,
        [code]
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Moeda atualizada com sucesso'
    });

  } catch (error) {
    console.error('Erro ao atualizar moeda:', error);
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor'
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({
        success: false,
        error: 'ID da moeda é obrigatório'
      }, { status: 400 });
    }

    // Verificar se é a moeda padrão
    const currency = await executeQuery(
      `SELECT codigo FROM currencies WHERE id = ?`,
      [id]
    ) as any[];

    if (currency.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'Moeda não encontrada'
      }, { status: 404 });
    }

    const defaultCurrency = await executeQuery(
      `SELECT valor FROM system_settings WHERE chave = 'default_currency'`
    ) as any[];

    if (defaultCurrency.length > 0 && defaultCurrency[0].valor === currency[0].codigo) {
      return NextResponse.json({
        success: false,
        error: 'Não é possível excluir a moeda padrão do sistema'
      }, { status: 400 });
    }

    // Excluir moeda
    await executeQuery(
      `DELETE FROM currencies WHERE id = ?`,
      [id]
    );

    return NextResponse.json({
      success: true,
      message: 'Moeda excluída com sucesso'
    });

  } catch (error) {
    console.error('Erro ao excluir moeda:', error);
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor'
    }, { status: 500 });
  }
} 