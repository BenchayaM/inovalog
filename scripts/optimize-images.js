const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

// Configurações de otimização
const OPTIMIZATION_CONFIG = {
  quality: 85, // Qualidade JPEG (0-100)
  maxWidth: 1920, // Largura máxima
  maxHeight: 1080, // Altura máxima
  format: 'jpeg', // Formato de saída
  progressive: true // JPEG progressivo para carregamento mais rápido
};

// Formatos suportados
const SUPPORTED_FORMATS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'];

function isImageFile(filename) {
  const ext = path.extname(filename).toLowerCase();
  return SUPPORTED_FORMATS.includes(ext);
}

function getOptimizedFilename(originalPath, suffix = 'optimized') {
  const dir = path.dirname(originalPath);
  const ext = path.extname(originalPath);
  const name = path.basename(originalPath, ext);
  return path.join(dir, `${name}_${suffix}${ext}`);
}

async function optimizeImage(inputPath, outputPath, options = {}) {
  try {
    const config = { ...OPTIMIZATION_CONFIG, ...options };
    
    let pipeline = sharp(inputPath);
    
    // Redimensionar se necessário
    const metadata = await pipeline.metadata();
    const { width, height } = metadata;
    
    if (width > config.maxWidth || height > config.maxHeight) {
      pipeline = pipeline.resize(config.maxWidth, config.maxHeight, {
        fit: 'inside',
        withoutEnlargement: true
      });
    }
    
    // Aplicar otimizações baseadas no formato
    if (config.format === 'jpeg') {
      pipeline = pipeline.jpeg({
        quality: config.quality,
        progressive: config.progressive,
        mozjpeg: true // Melhor compressão
      });
    } else if (config.format === 'webp') {
      pipeline = pipeline.webp({
        quality: config.quality,
        effort: 6 // Máximo esforço de compressão
      });
    } else if (config.format === 'png') {
      pipeline = pipeline.png({
        compressionLevel: 9,
        progressive: true
      });
    }
    
    // Salvar arquivo otimizado
    await pipeline.toFile(outputPath);
    
    // Comparar tamanhos
    const originalSize = fs.statSync(inputPath).size;
    const optimizedSize = fs.statSync(outputPath).size;
    const reduction = ((originalSize - optimizedSize) / originalSize * 100).toFixed(2);
    
    return {
      success: true,
      originalSize,
      optimizedSize,
      reduction: `${reduction}%`,
      outputPath
    };
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

async function optimizeDirectory(inputDir, outputDir, options = {}) {
  if (!fs.existsSync(inputDir)) {
    console.log(`Diretório ${inputDir} não existe`);
    return { processed: 0, totalSize: 0, savedSize: 0 };
  }
  
  // Criar diretório de saída se não existir
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  const files = fs.readdirSync(inputDir);
  const imageFiles = files.filter(file => isImageFile(file));
  
  console.log(`📸 Encontradas ${imageFiles.length} imagens para otimizar`);
  
  let processed = 0;
  let totalOriginalSize = 0;
  let totalOptimizedSize = 0;
  
  for (const file of imageFiles) {
    const inputPath = path.join(inputDir, file);
    const outputPath = path.join(outputDir, file);
    
    console.log(`🔄 Processando: ${file}`);
    
    const result = await optimizeImage(inputPath, outputPath, options);
    
    if (result.success) {
      processed++;
      totalOriginalSize += result.originalSize;
      totalOptimizedSize += result.optimizedSize;
      
      console.log(`✅ ${file}: ${result.reduction} menor`);
    } else {
      console.log(`❌ Erro ao processar ${file}: ${result.error}`);
    }
  }
  
  const totalSaved = totalOriginalSize - totalOptimizedSize;
  const totalReduction = ((totalSaved / totalOriginalSize) * 100).toFixed(2);
  
  return {
    processed,
    totalOriginalSize,
    totalOptimizedSize,
    totalSaved,
    totalReduction: `${totalReduction}%`
  };
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function main() {
  console.log('🖼️  Iniciando otimização de imagens...\n');
  
  // Diretórios para otimizar
  const directories = [
    'public/uploads/products',
    'api-bridge/uploads/products',
    'public/exporters-logos',
    'public/exporters-stamps'
  ];
  
  let totalProcessed = 0;
  let totalOriginalSize = 0;
  let totalOptimizedSize = 0;
  
  for (const dir of directories) {
    if (fs.existsSync(dir)) {
      console.log(`\n📁 Processando diretório: ${dir}`);
      
      const result = await optimizeDirectory(
        dir, 
        `${dir}_optimized`,
        { quality: 85, format: 'jpeg' }
      );
      
      totalProcessed += result.processed;
      totalOriginalSize += result.totalOriginalSize;
      totalOptimizedSize += result.totalOptimizedSize;
      
      console.log(`📊 ${result.processed} imagens processadas`);
      console.log(`💾 Economia: ${formatBytes(result.totalSaved)} (${result.totalReduction})`);
    }
  }
  
  const totalSaved = totalOriginalSize - totalOptimizedSize;
  const totalReduction = ((totalSaved / totalOriginalSize) * 100).toFixed(2);
  
  console.log(`\n🎉 Otimização concluída!`);
  console.log(`📊 Total processado: ${totalProcessed} imagens`);
  console.log(`💾 Economia total: ${formatBytes(totalSaved)} (${totalReduction}%)`);
  console.log(`📁 Arquivos otimizados salvos em: *_optimized/`);
}

// Executar se chamado diretamente
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { optimizeImage, optimizeDirectory, isImageFile }; 