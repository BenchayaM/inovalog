# Sistema de Cache e Manutenção - Inovalog

## 📋 Visão Geral

Este sistema implementa limpeza automática de cache e otimização de imagens para manter o desempenho do aplicativo e reduzir o uso de espaço em disco.

## 🧹 Limpeza de Cache

### Comandos Disponíveis

```bash
# Limpar cache manualmente
npm run clean-cache

# Otimizar imagens
npm run optimize-images

# Executar manutenção completa (cache + imagens)
npm run maintenance

# Limpar cache via arquivo batch (Windows)
clean-cache.bat
```

### O que é Limpo

- **`.next/cache`**: Cache do Next.js (webpack, swc)
- **`public/uploads/temp`**: Arquivos temporários de upload
- **`api-bridge/uploads/temp`**: Arquivos temporários da API

### Configurações

- **Idade máxima**: 24 horas (arquivos mais antigos são removidos)
- **Tamanho máximo**: 100MB (limpeza agressiva se exceder)
- **Limpeza automática**: Arquivos mais antigos que 1 hora se cache > 100MB

## 🖼️ Otimização de Imagens

### Formatos Suportados
- JPEG, PNG, WebP, GIF, BMP

### Configurações de Otimização
- **Qualidade**: 85% (JPEG)
- **Dimensões máximas**: 1920x1080px
- **Formato de saída**: JPEG progressivo
- **Compressão**: MozJPEG para melhor qualidade

### Diretórios Otimizados
- `public/uploads/products`
- `api-bridge/uploads/products`
- `public/exporters-logos`
- `public/exporters-stamps`

## ⚙️ Configuração Automática

### Windows
1. Execute `scripts/setup-maintenance.bat`
2. Adicione `clean-cache.bat` ao Agendador de Tarefas
3. Configure para executar diariamente às 2:00 AM

### Linux/Mac
```bash
# Adicionar ao crontab para execução diária
0 2 * * * cd /path/to/inovalog && npm run clean-cache
```

## 📊 Monitoramento

### Verificar Tamanho do Cache
```bash
# Verificar tamanho do diretório .next
du -sh .next/cache

# Verificar tamanho total de uploads
du -sh public/uploads api-bridge/uploads
```

### Logs de Limpeza
Os scripts geram logs detalhados mostrando:
- Arquivos removidos
- Espaço economizado
- Erros encontrados
- Tempo de execução

## 🔧 Configurações Avançadas

### Ajustar Configurações de Cache
Edite `scripts/clean-cache.js`:
```javascript
const MAX_AGE_HOURS = 24; // Idade máxima dos arquivos
const MAX_SIZE_MB = 100;  // Tamanho máximo do cache
```

### Ajustar Otimização de Imagens
Edite `scripts/optimize-images.js`:
```javascript
const OPTIMIZATION_CONFIG = {
  quality: 85,        // Qualidade JPEG
  maxWidth: 1920,     // Largura máxima
  maxHeight: 1080,    // Altura máxima
  format: 'jpeg'      // Formato de saída
};
```

## 🚨 Solução de Problemas

### Cache Não Diminui
1. Verifique permissões de escrita
2. Execute como administrador
3. Reinicie o servidor Next.js

### Imagens Não Otimizam
1. Instale Sharp: `npm install sharp`
2. Verifique formato das imagens
3. Verifique permissões de leitura/escrita

### Erro de Memória
1. Reduza `MAX_SIZE_MB` no script
2. Execute limpeza mais frequente
3. Aumente memória disponível

## 📈 Benefícios

- **Performance**: Carregamento mais rápido
- **Espaço**: Economia de até 80% em imagens
- **Estabilidade**: Menos erros de memória
- **Manutenção**: Limpeza automática

## 🔄 Atualizações

Para atualizar o sistema de cache:
1. Execute `npm run maintenance`
2. Reinicie o servidor
3. Verifique logs de execução

---

**Desenvolvido para Inovalog**  
*Sistema de gerenciamento de pedidos e documentos* 