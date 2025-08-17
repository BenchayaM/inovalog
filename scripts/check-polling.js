const fs = require('fs');
const path = require('path');

// Função para buscar por setInterval em arquivos
function findSetIntervalInFiles(dir) {
  const results = [];
  
  function searchInDirectory(currentDir) {
    const files = fs.readdirSync(currentDir);
    
    for (const file of files) {
      const filePath = path.join(currentDir, file);
      const stat = fs.statSync(filePath);
      
      if (stat.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
        searchInDirectory(filePath);
      } else if (file.endsWith('.tsx') || file.endsWith('.ts') || file.endsWith('.js')) {
        try {
          const content = fs.readFileSync(filePath, 'utf8');
          const lines = content.split('\n');
          
          lines.forEach((line, index) => {
            if (line.includes('setInterval') && !line.includes('//') && !line.includes('/*')) {
              results.push({
                file: filePath,
                line: index + 1,
                content: line.trim()
              });
            }
          });
        } catch (error) {
          console.error(`Erro ao ler arquivo ${filePath}:`, error.message);
        }
      }
    }
  }
  
  searchInDirectory(dir);
  return results;
}

// Buscar por setInterval ativo
console.log('🔍 Procurando por setInterval ativo...\n');
const results = findSetIntervalInFiles('.');

if (results.length === 0) {
  console.log('✅ Nenhum setInterval ativo encontrado!');
} else {
  console.log('⚠️  Encontrados setInterval ativos:');
  results.forEach(result => {
    console.log(`📁 ${result.file}:${result.line}`);
    console.log(`   ${result.content}`);
    console.log('');
  });
}

// Verificar se há useEffect que possam estar causando polling
console.log('🔍 Verificando useEffect que podem causar polling...\n');

function findUseEffectInFiles(dir) {
  const results = [];
  
  function searchInDirectory(currentDir) {
    const files = fs.readdirSync(currentDir);
    
    for (const file of files) {
      const filePath = path.join(currentDir, file);
      const stat = fs.statSync(filePath);
      
      if (stat.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
        searchInDirectory(filePath);
      } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
        try {
          const content = fs.readFileSync(filePath, 'utf8');
          const lines = content.split('\n');
          
          for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (line.includes('useEffect') && line.includes('fetch')) {
              // Pegar algumas linhas de contexto
              const context = lines.slice(Math.max(0, i-2), i+3);
              results.push({
                file: filePath,
                line: i + 1,
                context: context.map((l, idx) => `${i-2+idx+1}: ${l}`).join('\n')
              });
            }
          }
        } catch (error) {
          console.error(`Erro ao ler arquivo ${filePath}:`, error.message);
        }
      }
    }
  }
  
  searchInDirectory(dir);
  return results;
}

const useEffectResults = findUseEffectInFiles('.');

if (useEffectResults.length === 0) {
  console.log('✅ Nenhum useEffect com fetch encontrado!');
} else {
  console.log('⚠️  Encontrados useEffect com fetch:');
  useEffectResults.forEach(result => {
    console.log(`📁 ${result.file}:${result.line}`);
    console.log(result.context);
    console.log('');
  });
} 