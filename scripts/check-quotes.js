// Script para verificar cotações no banco de dados
// Execute: node scripts/check-quotes.js

const mysql = require('mysql2/promise');

async function checkQuotes() {
  try {
    console.log('🔍 Verificando cotações no banco de dados...');
    
    // Configuração do banco (ajuste conforme necessário)
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'inovalog'
    });

    // Verificar se a tabela quotes existe
    const [tables] = await connection.execute(`
      SELECT COUNT(*) as count 
      FROM information_schema.tables 
      WHERE table_schema = 'inovalog' AND table_name = 'quotes'
    `);
    
    console.log('📋 Tabela quotes existe:', tables[0].count > 0);

    if (tables[0].count > 0) {
      // Verificar estrutura da tabela
      const [columns] = await connection.execute('DESCRIBE quotes');
      console.log('🏗️ Estrutura da tabela quotes:');
      columns.forEach(col => {
        console.log(`  - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : 'NULL'}`);
      });

      // Buscar todas as cotações
      const [quotes] = await connection.execute(`
        SELECT 
          q.*,
          c.nome as cliente_nome
        FROM quotes q
        LEFT JOIN customers c ON q.customer_id = c.id
        ORDER BY q.created_at DESC
      `);

      console.log(`📊 Total de cotações encontradas: ${quotes.length}`);
      
      if (quotes.length > 0) {
        console.log('📋 Cotações:');
        quotes.forEach((quote, index) => {
          console.log(`  ${index + 1}. ${quote.numero} - ${quote.cliente_nome || 'Cliente'} - ${quote.status}`);
        });
      } else {
        console.log('❌ Nenhuma cotação encontrada');
      }

      // Verificar itens das cotações
      const [items] = await connection.execute('SELECT * FROM quote_items');
      console.log(`📦 Total de itens encontrados: ${items.length}`);
    }

    await connection.end();
  } catch (error) {
    console.error('💥 Erro:', error);
  }
}

checkQuotes(); 