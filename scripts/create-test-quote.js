// Script para criar uma cotação de teste
// Execute: node scripts/create-test-quote.js

const fetch = require('node-fetch');
const FormData = require('form-data');

async function createTestQuote() {
  try {
    console.log('Criando cotação de teste...');
    
    const formData = new FormData();
    formData.append('tipo', 'unified');
    formData.append('descricao', 'Preciso de peças para máquina industrial de corte');
    formData.append('observacoes', 'Máquina modelo XYZ-2020, preciso de peças de reposição urgentes');

    const response = await fetch('http://localhost:3000/api/quotes', {
      method: 'POST',
      body: formData,
      headers: {
        'session-token': 'test-session-token' // Você precisará de um token válido
      }
    });

    const result = await response.json();
    console.log('Resultado:', result);

    if (result.success) {
      console.log('✅ Cotação criada com sucesso!');
      console.log('Número da cotação:', result.quote.numero);
    } else {
      console.log('❌ Erro ao criar cotação:', result.error);
    }
  } catch (error) {
    console.error('Erro:', error);
  }
}

createTestQuote(); 