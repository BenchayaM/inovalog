const fs = require('fs');
const path = require('path');

// Configurações
const CACHE_DIRS = [
  '.next/cache',
  'public/uploads/temp',
  'api-bridge/uploads/temp'
];

const MAX_AGE_HOURS = 24; // Limpar arquivos mais antigos que 24 horas
const MAX_SIZE_MB = 100; // Limpar se cache passar de 100MB

function getDirectorySize(dirPath) {
  let size = 0;
  try {
    const files = fs.readdirSync(dirPath);
    for (const file of files) {
      const filePath = path.join(dirPath, file);
      const stat = fs.statSync(filePath);
      if (stat.isDirectory()) {
        size += getDirectorySize(filePath);
      } else {
        size += stat.size;
      }
    }
  } catch (error) {
    console.log(`Erro ao ler diretório ${dirPath}:`, error.message);
  }
  return size;
}

function cleanDirectory(dirPath, maxAgeHours = 24) {
  if (!fs.existsSync(dirPath)) {
    console.log(`Diretório ${dirPath} não existe, pulando...`);
    return;
  }

  const maxAge = maxAgeHours * 60 * 60 * 1000; // Converter para milissegundos
  const now = Date.now();
  let deletedCount = 0;
  let deletedSize = 0;

  function cleanRecursive(currentPath) {
    try {
      const items = fs.readdirSync(currentPath);
      
      for (const item of items) {
        const itemPath = path.join(currentPath, item);
        const stat = fs.statSync(itemPath);
        
        if (stat.isDirectory()) {
          cleanRecursive(itemPath);
          // Remover diretório vazio
          try {
            const remainingItems = fs.readdirSync(itemPath);
            if (remainingItems.length === 0) {
              fs.rmdirSync(itemPath);
              console.log(`Diretório vazio removido: ${itemPath}`);
            }
          } catch (error) {
            // Diretório já foi removido ou não está vazio
          }
        } else {
          const age = now - stat.mtime.getTime();
          if (age > maxAge) {
            try {
              fs.unlinkSync(itemPath);
              deletedCount++;
              deletedSize += stat.size;
              console.log(`Arquivo removido: ${itemPath}`);
            } catch (error) {
              console.log(`Erro ao remover ${itemPath}:`, error.message);
            }
          }
        }
      }
    } catch (error) {
      console.log(`Erro ao limpar ${currentPath}:`, error.message);
    }
  }

  cleanRecursive(dirPath);
  
  return { deletedCount, deletedSize };
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function main() {
  console.log('🧹 Iniciando limpeza do cache...\n');
  
  let totalDeletedSize = 0;
  let totalDeletedCount = 0;

  // Verificar tamanho total do cache
  let totalCacheSize = 0;
  for (const cacheDir of CACHE_DIRS) {
    if (fs.existsSync(cacheDir)) {
      totalCacheSize += getDirectorySize(cacheDir);
    }
  }

  console.log(`📊 Tamanho total do cache: ${formatBytes(totalCacheSize)}`);

  // Limpar cada diretório de cache
  for (const cacheDir of CACHE_DIRS) {
    console.log(`\n🔍 Limpando: ${cacheDir}`);
    const result = cleanDirectory(cacheDir, MAX_AGE_HOURS);
    
    if (result) {
      totalDeletedCount += result.deletedCount;
      totalDeletedSize += result.deletedSize;
      console.log(`✅ Removidos ${result.deletedCount} arquivos (${formatBytes(result.deletedSize)})`);
    }
  }

  // Limpeza adicional do .next/cache se muito grande
  if (totalCacheSize > MAX_SIZE_MB * 1024 * 1024) {
    console.log(`\n⚠️  Cache muito grande (${formatBytes(totalCacheSize)}), limpando mais agressivamente...`);
    const nextCacheDir = '.next/cache';
    if (fs.existsSync(nextCacheDir)) {
      const result = cleanDirectory(nextCacheDir, 1); // Limpar arquivos mais antigos que 1 hora
      if (result) {
        totalDeletedCount += result.deletedCount;
        totalDeletedSize += result.deletedSize;
        console.log(`✅ Limpeza agressiva: ${result.deletedCount} arquivos (${formatBytes(result.deletedSize)})`);
      }
    }
  }

  console.log(`\n🎉 Limpeza concluída!`);
  console.log(`📊 Total removido: ${totalDeletedCount} arquivos (${formatBytes(totalDeletedSize)})`);
  
  // Verificar tamanho final
  let finalCacheSize = 0;
  for (const cacheDir of CACHE_DIRS) {
    if (fs.existsSync(cacheDir)) {
      finalCacheSize += getDirectorySize(cacheDir);
    }
  }
  console.log(`📊 Tamanho final do cache: ${formatBytes(finalCacheSize)}`);
}

// Executar se chamado diretamente
if (require.main === module) {
  main();
}

module.exports = { cleanDirectory, getDirectorySize, formatBytes }; 