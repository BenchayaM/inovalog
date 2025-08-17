import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/database';

export async function GET() {
  try {
    // Buscar configurações da empresa
    const settings = await executeQuery(
      `SELECT * FROM system_settings WHERE chave LIKE 'company_%' OR chave LIKE 'system_%' ORDER BY chave`
    ) as any[];

    console.log('🔍 Configurações encontradas no banco:', settings);

    // Converter para objeto
    const companySettings: any = {};
    settings.forEach(setting => {
      companySettings[setting.chave] = setting.valor;
    });

    console.log('📋 Configurações processadas:', companySettings);

    // Verificar especificamente o CNPJ
    const cnpjSetting = settings.find(s => s.chave === 'company_cnpj');
    console.log('🏢 CNPJ encontrado:', cnpjSetting);

    return NextResponse.json({
      success: true,
      data: companySettings,
      debug: {
        totalSettings: settings.length,
        cnpjFound: !!cnpjSetting,
        cnpjValue: cnpjSetting?.valor || null
      }
    });

  } catch (error) {
    console.error('Erro ao buscar configurações da empresa:', error);
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor'
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { companyName, cnpj, phone, email, website, address, city, state, country, systemName, systemDescription } = body;

    // Validar dados obrigatórios
    if (!companyName || !systemName) {
      return NextResponse.json({
        success: false,
        error: 'Nome da empresa e nome do sistema são obrigatórios'
      }, { status: 400 });
    }

    // Atualizar ou inserir configurações
    const settings = [
      { key: 'company_name', value: companyName },
      { key: 'company_cnpj', value: cnpj || '' },
      { key: 'company_phone', value: phone || '' },
      { key: 'company_email', value: email || '' },
      { key: 'company_website', value: website || '' },
      { key: 'company_address', value: address || '' },
      { key: 'company_city', value: city || '' },
      { key: 'company_state', value: state || '' },
      { key: 'company_country', value: country || 'Brasil' },
      { key: 'system_name', value: systemName },
      { key: 'system_description', value: systemDescription || '' }
    ];

    for (const setting of settings) {
      await executeQuery(
        `INSERT INTO system_settings (chave, valor, tipo, categoria, descricao, updated_at) 
         VALUES (?, ?, 'string', 'company', ?, NOW()) 
         ON DUPLICATE KEY UPDATE 
         valor = VALUES(valor), 
         updated_at = NOW()`,
        [setting.key, setting.value, `Configuração ${setting.key.replace('company_', '')}`]
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Configurações da empresa salvas com sucesso'
    });

  } catch (error) {
    console.error('Erro ao salvar configurações da empresa:', error);
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor'
    }, { status: 500 });
  }
} 