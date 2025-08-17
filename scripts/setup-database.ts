import mysql from "mysql2/promise"

// Configuração para conexão sem especificar database (para criar o banco)
const rootConfig = {
  host: process.env.DB_HOST || "localhost",
  port: Number.parseInt(process.env.DB_PORT || "3306"),
  user: process.env.DB_USER || "inovalog_gb",
  password: process.env.DB_PASSWORD,
  timezone: "+00:00",
  charset: "utf8mb4",
}

// Configuração completa com database
const dbConfig = {
  ...rootConfig,
  database: process.env.DB_NAME || "inovalog_db",
}

async function setupDatabase() {
  console.log("🏗️  Iniciando setup completo do banco de dados...")
  console.log(`📍 Host: ${rootConfig.host}:${rootConfig.port}`)
  console.log(`👤 Usuário: ${rootConfig.user}`)
  console.log(`🗄️  Database: ${process.env.DB_NAME || "inovalog_db"}`)

  let connection

  try {
    // 1. Conectar sem especificar database
    console.log("\n🔌 Conectando ao MySQL...")
    connection = await mysql.createConnection(rootConfig)
    console.log("✅ Conexão estabelecida!")

    // 2. Criar database se não existir
    const dbName = process.env.DB_NAME || "inovalog_db"
    console.log(`\n🗄️  Criando database '${dbName}'...`)

    await connection.execute(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` 
      CHARACTER SET utf8mb4 
      COLLATE utf8mb4_unicode_ci`)

    console.log("✅ Database criada/verificada!")

    // 3. Usar a database
    await connection.execute(`USE \`${dbName}\``)
    console.log("✅ Database selecionada!")

    // 4. Verificar permissões
    console.log("\n🔐 Verificando permissões do usuário...")
    const [grants] = await connection.execute(`SHOW GRANTS FOR CURRENT_USER()`)
    console.log("✅ Permissões verificadas!")

    await connection.end()

    // 5. Executar migração completa
    console.log("\n📦 Iniciando migração das tabelas...")
    await runFullMigration()

    console.log("\n🎉 Setup do banco de dados concluído com sucesso!")
    console.log("📊 Sistema Inova-Log pronto para uso!")
  } catch (error) {
    console.error("\n❌ Erro durante o setup:", error)
    if (connection) {
      await connection.end()
    }
    throw error
  }
}

async function runFullMigration() {
  const connection = await mysql.createConnection(dbConfig)

  try {
    // Scripts em ordem de execução
    const migrationScripts = [
      {
        name: "Tabelas Principais",
        script: `
-- =====================================================
-- TABELAS PRINCIPAIS DO SISTEMA INOVA-LOG - MYSQL
-- =====================================================

-- 1. USUÁRIOS DO SISTEMA (Administradores)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    tipo ENUM('admin', 'super_admin') DEFAULT 'admin',
    ativo TINYINT(1) DEFAULT 1,
    ultimo_acesso TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. CLIENTES
CREATE TABLE IF NOT EXISTS customers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    tipo ENUM('empresa', 'pessoa_fisica') DEFAULT 'empresa',
    documento VARCHAR(50),
    pais VARCHAR(100) NOT NULL,
    estado VARCHAR(100),
    cidade VARCHAR(100),
    endereco TEXT,
    cep VARCHAR(20),
    telefone VARCHAR(30),
    email VARCHAR(255),
    website VARCHAR(255),
    nome_contato VARCHAR(255),
    cargo_contato VARCHAR(100),
    telefone_contato VARCHAR(30),
    email_contato VARCHAR(255),
    limite_credito DECIMAL(15,2) DEFAULT 0.00,
    moeda_preferida VARCHAR(10) DEFAULT 'USD',
    observacoes TEXT,
    login VARCHAR(50) UNIQUE,
    senha_hash VARCHAR(255),
    ultimo_acesso TIMESTAMP NULL,
    ativo_sistema TINYINT(1) DEFAULT 1,
    primeiro_acesso TINYINT(1) DEFAULT 1,
    status ENUM('ativo', 'pendente', 'inativo', 'bloqueado') DEFAULT 'ativo',
    ativo TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_by INT,
    FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- 3. FORNECEDORES
CREATE TABLE IF NOT EXISTS suppliers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome_empresa VARCHAR(255) NOT NULL,
    cnpj VARCHAR(20),
    endereco TEXT NOT NULL,
    cidade VARCHAR(100),
    estado VARCHAR(100),
    cep VARCHAR(20),
    pais VARCHAR(100) NOT NULL,
    telefone VARCHAR(30),
    email VARCHAR(100),
    website VARCHAR(100),
    nome_contato VARCHAR(100),
    cargo_contato VARCHAR(100),
    telefone_contato VARCHAR(30),
    email_contato VARCHAR(100),
    observacoes TEXT,
    ativo TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 4. CATEGORIAS DE PRODUTOS
CREATE TABLE IF NOT EXISTS product_categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    descricao TEXT,
    codigo VARCHAR(20) UNIQUE,
    categoria_pai_id INT,
    ativo TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (categoria_pai_id) REFERENCES product_categories(id)
) ENGINE=InnoDB;

-- 5. PRODUTOS
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    codigo VARCHAR(100) UNIQUE,
    categoria_id INT,
    supplier_id INT,
    descricao TEXT,
    especificacoes TEXT,
    unidade VARCHAR(20) NOT NULL,
    preco_base DECIMAL(15,2) NOT NULL,
    moeda VARCHAR(10) DEFAULT 'USD',
    peso_unitario DECIMAL(10,3),
    dimensoes VARCHAR(100),
    cbm_unitario DECIMAL(10,6),
    estoque_minimo INT DEFAULT 0,
    estoque_atual INT DEFAULT 0,
    imagem_url TEXT,
    ncm VARCHAR(8),
    ativo TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (categoria_id) REFERENCES product_categories(id),
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
) ENGINE=InnoDB;
        `,
      },
      {
        name: "Tabelas Comerciais",
        script: `
-- =====================================================
-- TABELAS COMERCIAIS - COTAÇÕES E PEDIDOS - MYSQL
-- =====================================================

-- 1. COTAÇÕES
CREATE TABLE IF NOT EXISTS quotes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    numero VARCHAR(50) UNIQUE NOT NULL,
    customer_id INT NOT NULL,
    data_solicitacao DATE NOT NULL,
    data_validade DATE,
    status ENUM('pendente', 'em_analise', 'respondida', 'aprovada', 'rejeitada', 'expirada') DEFAULT 'pendente',
    observacoes TEXT,
    resposta_admin TEXT,
    valor_total DECIMAL(15,2) DEFAULT 0.00,
    moeda VARCHAR(10) DEFAULT 'USD',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    respondida_em TIMESTAMP NULL,
    respondida_por INT,
    FOREIGN KEY (customer_id) REFERENCES customers(id),
    FOREIGN KEY (respondida_por) REFERENCES users(id)
) ENGINE=InnoDB;

-- 2. ITENS DAS COTAÇÕES
CREATE TABLE IF NOT EXISTS quote_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    quote_id INT NOT NULL,
    product_id INT,
    descricao TEXT NOT NULL,
    quantidade INT NOT NULL,
    unidade VARCHAR(20) NOT NULL,
    preco_unitario DECIMAL(15,2),
    valor_total DECIMAL(15,2),
    observacoes TEXT,
    ordem INT DEFAULT 0,
    FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB;

-- 3. PEDIDOS
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    numero VARCHAR(50) UNIQUE NOT NULL,
    customer_id INT NOT NULL,
    quote_id INT,
    data_pedido DATE NOT NULL,
    data_entrega_prevista DATE,
    status ENUM('pendente', 'confirmado', 'producao', 'pronto', 'enviado', 'entregue', 'cancelado') DEFAULT 'pendente',
    valor_total DECIMAL(15,2) NOT NULL,
    moeda VARCHAR(10) DEFAULT 'USD',
    observacoes TEXT,
    status_proforma ENUM('pendente', 'gerada', 'enviada', 'aprovada') DEFAULT 'pendente',
    proforma_gerada_em TIMESTAMP NULL,
    proforma_gerada_por INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_by INT,
    FOREIGN KEY (customer_id) REFERENCES customers(id),
    FOREIGN KEY (quote_id) REFERENCES quotes(id),
    FOREIGN KEY (proforma_gerada_por) REFERENCES users(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- 4. ITENS DOS PEDIDOS
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT,
    quote_item_id INT,
    descricao TEXT NOT NULL,
    quantidade INT NOT NULL,
    unidade VARCHAR(20) NOT NULL,
    preco_unitario DECIMAL(15,2) NOT NULL,
    valor_total DECIMAL(15,2) NOT NULL,
    peso_unitario DECIMAL(10,3),
    cbm_unitario DECIMAL(10,6),
    observacoes TEXT,
    ordem INT DEFAULT 0,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id),
    FOREIGN KEY (quote_item_id) REFERENCES quote_items(id)
) ENGINE=InnoDB;

-- 5. HISTÓRICO DE STATUS
CREATE TABLE IF NOT EXISTS status_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tabela VARCHAR(50) NOT NULL,
    registro_id INT NOT NULL,
    status_anterior VARCHAR(50),
    status_novo VARCHAR(50) NOT NULL,
    observacoes TEXT,
    usuario_id INT,
    data_alteracao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES users(id)
) ENGINE=InnoDB;
        `,
      },
      {
        name: "Sistema de Proforma",
        script: `
-- =====================================================
-- SISTEMA DE PROFORMA INVOICES - MYSQL
-- =====================================================

-- 1. EXPORTADORES
CREATE TABLE IF NOT EXISTS exporters (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome_empresa VARCHAR(255) NOT NULL,
    cnpj VARCHAR(20),
    registration_number VARCHAR(50),
    endereco TEXT NOT NULL,
    cidade VARCHAR(100),
    estado VARCHAR(100),
    cep VARCHAR(20),
    pais VARCHAR(100) NOT NULL,
    telefone VARCHAR(30),
    email VARCHAR(100),
    website VARCHAR(100),
    logo_url TEXT,
    nome_contato VARCHAR(100),
    cargo_contato VARCHAR(100),
    telefone_contato VARCHAR(30),
    email_contato VARCHAR(100),
    ativo TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. DADOS BANCÁRIOS DOS EXPORTADORES
CREATE TABLE IF NOT EXISTS exporter_bank_details (
    id INT AUTO_INCREMENT PRIMARY KEY,
    exporter_id INT,
    nome_banco VARCHAR(255) NOT NULL,
    endereco_banco TEXT,
    pais_banco VARCHAR(100),
    swift_code VARCHAR(20) NOT NULL,
    iban VARCHAR(50),
    routing_number VARCHAR(20),
    sort_code VARCHAR(10),
    numero_conta VARCHAR(50) NOT NULL,
    nome_beneficiario VARCHAR(255) NOT NULL,
    tipo_conta VARCHAR(50) DEFAULT 'Business',
    banco_correspondente VARCHAR(255),
    swift_correspondente VARCHAR(20),
    observacoes TEXT,
    ativo TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (exporter_id) REFERENCES exporters(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. TIPOS DE PAGAMENTO
CREATE TABLE IF NOT EXISTS payment_types (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nome VARCHAR(100) NOT NULL,
    descricao TEXT,
    termos_padrao TEXT,
    percentual_antecipado DECIMAL(5,2) DEFAULT 0.00,
    percentual_embarque DECIMAL(5,2) DEFAULT 0.00,
    dias_prazo INT DEFAULT 0,
    ativo TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 4. INCOTERMS
CREATE TABLE IF NOT EXISTS incoterms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(10) UNIQUE NOT NULL,
    nome VARCHAR(50) NOT NULL,
    descricao TEXT,
    responsabilidades TEXT,
    ativo TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 5. PORTOS DE EMBARQUE
CREATE TABLE IF NOT EXISTS shipping_ports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(10) UNIQUE NOT NULL,
    nome VARCHAR(100) NOT NULL,
    cidade VARCHAR(100),
    pais VARCHAR(100) NOT NULL,
    tipo VARCHAR(20) DEFAULT 'Marítimo',
    ativo TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 6. CONDIÇÕES DE ENTREGA
CREATE TABLE IF NOT EXISTS delivery_conditions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    dias_minimo INT NOT NULL,
    dias_maximo INT NOT NULL,
    descricao TEXT,
    observacoes TEXT,
    ativo TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 7. TIPOS DE EMBALAGEM
CREATE TABLE IF NOT EXISTS packaging_types (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nome VARCHAR(100) NOT NULL,
    descricao TEXT,
    ativo TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 8. TEMPLATES DE PROFORMA
CREATE TABLE IF NOT EXISTS proforma_templates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    tipo_produto VARCHAR(50) NOT NULL,
    campos_obrigatorios JSON,
    unidades_padrao JSON,
    layout_especifico TEXT,
    ativo TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 9. PROFORMA INVOICES
CREATE TABLE IF NOT EXISTS proforma_invoices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    numero VARCHAR(50) UNIQUE NOT NULL,
    order_id INT NOT NULL,
    exporter_id INT,
    template_id INT,
    cliente_nome VARCHAR(255) NOT NULL,
    cliente_endereco TEXT NOT NULL,
    cliente_telefone VARCHAR(30),
    cliente_email VARCHAR(100),
    data_emissao DATE NOT NULL,
    data_validade DATE,
    moeda VARCHAR(10) NOT NULL,
    taxa_cambio DECIMAL(10,4) DEFAULT 1.0000,
    incoterm_id INT,
    shipping_port_id INT,
    payment_type_id INT,
    delivery_condition_id INT,
    packaging_type_id INT,
    subtotal DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    peso_total DECIMAL(10,3) DEFAULT 0.000,
    cbm_total DECIMAL(10,6) DEFAULT 0.000000,
    quantidade_total INT DEFAULT 0,
    observacoes TEXT,
    termos_especiais TEXT,
    status VARCHAR(20) DEFAULT 'draft',
    visivel_cliente TINYINT(1) DEFAULT 0,
    visivel_admin TINYINT(1) DEFAULT 1,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (exporter_id) REFERENCES exporters(id),
    FOREIGN KEY (template_id) REFERENCES proforma_templates(id),
    FOREIGN KEY (incoterm_id) REFERENCES incoterms(id),
    FOREIGN KEY (shipping_port_id) REFERENCES shipping_ports(id),
    FOREIGN KEY (payment_type_id) REFERENCES payment_types(id),
    FOREIGN KEY (delivery_condition_id) REFERENCES delivery_conditions(id),
    FOREIGN KEY (packaging_type_id) REFERENCES packaging_types(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- 10. ITENS DA PROFORMA
CREATE TABLE IF NOT EXISTS proforma_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    proforma_id INT,
    order_item_id INT,
    product_id INT,
    descricao TEXT NOT NULL,
    modelo VARCHAR(100),
    especificacoes TEXT,
    ncm VARCHAR(8),
    quantidade INT NOT NULL,
    unidade VARCHAR(20) NOT NULL,
    peso_unitario DECIMAL(10,3),
    cbm_unitario DECIMAL(10,6),
    dimensoes VARCHAR(100),
    altura_mm DECIMAL(10,2),
    largura_mm DECIMAL(10,2),
    espessura_mm DECIMAL(6,2),
    area_m2 DECIMAL(10,4),
    sheets_per_crate INT,
    crates_per_container INT,
    total_sheets INT,
    total_area_m2 DECIMAL(10,4),
    preco_unitario DECIMAL(15,2) NOT NULL,
    valor_total DECIMAL(15,2) NOT NULL,
    peso_total_item DECIMAL(10,3),
    cbm_total_item DECIMAL(10,6),
    peso_liquido DECIMAL(10,3),
    peso_bruto DECIMAL(10,3),
    observacoes TEXT,
    ordem INT DEFAULT 0,
    FOREIGN KEY (proforma_id) REFERENCES proforma_invoices(id) ON DELETE CASCADE,
    FOREIGN KEY (order_item_id) REFERENCES order_items(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB;
        `,
      },
      {
        name: "Índices e Otimizações",
        script: `
-- =====================================================
-- ÍNDICES E OTIMIZAÇÕES
-- =====================================================

-- Índices principais
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_customers_login ON customers(login);
CREATE INDEX IF NOT EXISTS idx_customers_documento ON customers(documento);
CREATE INDEX IF NOT EXISTS idx_customers_status ON customers(status);
CREATE INDEX IF NOT EXISTS idx_suppliers_cnpj ON suppliers(cnpj);
CREATE INDEX IF NOT EXISTS idx_products_codigo ON products(codigo);
CREATE INDEX IF NOT EXISTS idx_products_categoria ON products(categoria_id);
CREATE INDEX IF NOT EXISTS idx_products_ncm ON products(ncm);

-- Índices comerciais
CREATE INDEX IF NOT EXISTS idx_quotes_numero ON quotes(numero);
CREATE INDEX IF NOT EXISTS idx_quotes_customer ON quotes(customer_id);
CREATE INDEX IF NOT EXISTS idx_quotes_status ON quotes(status);
CREATE INDEX IF NOT EXISTS idx_orders_numero ON orders(numero);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_status_proforma ON orders(status_proforma);
CREATE INDEX IF NOT EXISTS idx_quote_items_quote ON quote_items(quote_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- Índices do sistema de proforma
CREATE INDEX IF NOT EXISTS idx_proforma_invoices_numero ON proforma_invoices(numero);
CREATE INDEX IF NOT EXISTS idx_proforma_invoices_order ON proforma_invoices(order_id);
CREATE INDEX IF NOT EXISTS idx_proforma_invoices_exporter ON proforma_invoices(exporter_id);
CREATE INDEX IF NOT EXISTS idx_proforma_invoices_status ON proforma_invoices(status);
CREATE INDEX IF NOT EXISTS idx_proforma_items_proforma ON proforma_items(proforma_id);
CREATE INDEX IF NOT EXISTS idx_proforma_items_ncm ON proforma_items(ncm);
CREATE INDEX IF NOT EXISTS idx_exporter_bank_details_exporter ON exporter_bank_details(exporter_id);
        `,
      },
      {
        name: "Dados Iniciais",
        script: `
-- =====================================================
-- DADOS INICIAIS
-- =====================================================

-- Usuário administrador padrão
INSERT IGNORE INTO users (nome, email, senha_hash, tipo) VALUES 
('Administrador', 'admin@inovalog.com', '$2b$10$rQZ9QmjytWIeVqNDdNgzJ.K7YvJ9X8qGqGqGqGqGqGqGqGqGqGqGq', 'super_admin');

-- Categorias de produtos
INSERT IGNORE INTO product_categories (nome, descricao, codigo) VALUES 
('Vidros Industriais', 'Vidros para uso industrial', 'VID_IND'),
('Vidros Temperados', 'Vidros temperados de segurança', 'VID_TEMP'),
('Vidros Laminados', 'Vidros laminados de segurança', 'VID_LAM');

-- Fornecedores exemplo
INSERT IGNORE INTO suppliers (nome_empresa, pais, telefone, email) VALUES 
('Glass Industries Ltd', 'China', '+86 21 1234-5678', 'contact@glassindustries.com'),
('Premium Glass Co', 'China', '+86 755 9876-5432', 'sales@premiumglass.com');

-- Incoterms padrão
INSERT IGNORE INTO incoterms (codigo, nome, descricao) VALUES 
('CFR', 'Cost and Freight', 'O vendedor paga custos e frete até o porto de destino'),
('FOB', 'Free on Board', 'O vendedor entrega a mercadoria no porto de embarque'),
('CIF', 'Cost, Insurance and Freight', 'O vendedor paga custos, seguro e frete');

-- Portos de embarque
INSERT IGNORE INTO shipping_ports (codigo, nome, cidade, pais) VALUES 
('SHA', 'Shanghai Port', 'Shanghai', 'China'),
('SHE', 'Shenzhen Port', 'Shenzhen', 'China'),
('QIN', 'Qingdao Port', 'Qingdao', 'China');

-- Tipos de pagamento
INSERT IGNORE INTO payment_types (codigo, nome, descricao, percentual_antecipado, percentual_embarque) VALUES 
('30_70_TT', '30% T/T in advance, 70% T/T before shipment', 'Transferência bancária 30% antecipado, 70% antes do embarque', 30.00, 70.00),
('50_50_TT', '50% T/T in advance, 50% T/T before shipment', 'Transferência bancária 50% antecipado, 50% antes do embarque', 50.00, 50.00);

-- Condições de entrega
INSERT IGNORE INTO delivery_conditions (nome, dias_minimo, dias_maximo, descricao) VALUES 
('Standard Delivery', 15, 25, 'Entrega padrão entre 15-25 dias'),
('Express Delivery', 7, 15, 'Entrega expressa entre 7-15 dias');

-- Tipos de embalagem
INSERT IGNORE INTO packaging_types (codigo, nome, descricao) VALUES 
('WOOD_CRATE', 'Wooden Crates', 'Caixas de madeira para proteção'),
('STEEL_FRAME', 'Steel Frame', 'Estrutura de aço para vidros grandes');

-- Exportadores
INSERT IGNORE INTO exporters (nome_empresa, pais, telefone, email) VALUES 
('Braslink Trading Co.', 'China', '+86 21 5555-0000', 'export@braslink.com');
        `,
      },
    ]

    for (const migration of migrationScripts) {
      console.log(`\n📄 Executando: ${migration.name}...`)

      // Dividir em statements individuais
      const statements = migration.script
        .split(";")
        .map((stmt) => stmt.trim())
        .filter((stmt) => stmt.length > 0 && !stmt.startsWith("--"))

      for (const statement of statements) {
        if (statement.trim()) {
          await connection.execute(statement)
        }
      }

      console.log(`✅ ${migration.name} - Concluído!`)
    }

    console.log("\n📊 Verificando tabelas criadas...")
    const [tables] = await connection.execute("SHOW TABLES")
    console.log(`✅ ${(tables as any[]).length} tabelas criadas com sucesso!`)
  } catch (error) {
    console.error("❌ Erro na migração:", error)
    throw error
  } finally {
    await connection.end()
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  setupDatabase().catch(console.error)
}

export default setupDatabase
