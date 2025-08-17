import mysql from "mysql2/promise"

// Pool de conexão com o banco de dados
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number.parseInt(process.env.DB_PORT || "3306"),
  user: process.env.DB_USER || "inovalog_gb",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "inovalog_db",
  waitForConnections: true,
  connectionLimit: Number.parseInt(process.env.DB_POOL_LIMIT || "10"),
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
})

// Função para executar queries
export async function query(sql: string, params?: any[]) {
  try {
    const [results] = await pool.execute(sql, params)
    return results
  } catch (error) {
    console.error("Database query error:", error)
    throw error
  }
}

// Adicionar função específica para executar queries com melhor tratamento de erros
export async function executeQuery(sql: string, params?: any[]) {
  try {
    const [results] = await pool.execute(sql, params)
    return results
  } catch (error) {
    console.error("Database query error:", error)
    throw error
  }
}

// Função para executar transações
export async function transaction<T>(callback: (connection: mysql.PoolConnection) => Promise<T>): Promise<T> {
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const result = await callback(connection)
    await connection.commit()
    return result
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

// Função para testar a conexão
export async function testConnection() {
  try {
    const connection = await pool.getConnection()
    connection.release()
    return { success: true, message: "Conexão com o banco de dados estabelecida com sucesso!" }
  } catch (error) {
    return {
      success: false,
      message: "Falha ao conectar com o banco de dados",
      error: error instanceof Error ? error.message : "Erro desconhecido",
    }
  }
}

// Função para listar todas as tabelas
export async function listTables() {
  try {
    const tables = await query("SHOW TABLES")
    if (Array.isArray(tables)) {
      return tables.map((row: any) => Object.values(row)[0])
    }
    return []
  } catch (error) {
    console.error("Error listing tables:", error)
    throw error
  }
}

// Função para verificar se uma tabela existe
export async function tableExists(tableName: string) {
  try {
    const result = await query(
      "SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema = ? AND table_name = ?",
      [process.env.DB_NAME || "inovalog_db", tableName],
    )
    return (result as any)[0].count > 0
  } catch (error) {
    console.error(`Error checking if table ${tableName} exists:`, error)
    return false
  }
}

export async function seedInitialData() {
  // Verificar se já existem dados
  const userCount = await query("SELECT COUNT(*) as count FROM users")
  if ((userCount as any)[0].count === 0) {
    // Popular dados iniciais se necessário
    console.log("Populando dados iniciais...")
  }
}

export default { query, transaction, testConnection, listTables, tableExists, executeQuery, seedInitialData }
