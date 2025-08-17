// Cliente TypeScript para comunicação com a API Bridge
const API_BRIDGE_URL = process.env.NEXT_PUBLIC_API_BRIDGE_URL || "https://seudominio.braslink.com/api-bridge"
const API_KEY = process.env.NEXT_PUBLIC_API_KEY || "inova_log_2024_secure_key"

interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  timestamp: string
}

class ApiBridge {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BRIDGE_URL}/${endpoint}`

    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": API_KEY,
        ...options.headers,
      },
    })

    const result: ApiResponse<T> = await response.json()

    if (!result.success) {
      throw new Error(result.error || "API request failed")
    }

    return result.data as T
  }

  // Teste de conexão
  async testConnection() {
    return this.request("test")
  }

  // Tabelas
  async getTables() {
    return this.request<{ tables: string[]; count: number }>("tables")
  }

  // Produtos
  async getProducts(limit = 50, offset = 0) {
    return this.request<{ data: any[]; count: number }>(`products?limit=${limit}&offset=${offset}`)
  }

  async getProduct(id: number) {
    return this.request(`products/${id}`)
  }

  async createProduct(product: any) {
    return this.request("products", {
      method: "POST",
      body: JSON.stringify(product),
    })
  }

  async updateProduct(id: number, product: any) {
    return this.request(`products/${id}`, {
      method: "PUT",
      body: JSON.stringify(product),
    })
  }

  async deleteProduct(id: number) {
    return this.request(`products/${id}`, {
      method: "DELETE",
    })
  }

  // Clientes
  async getCustomers() {
    return this.request<{ data: any[] }>("customers")
  }

  async createCustomer(customer: any) {
    return this.request("customers", {
      method: "POST",
      body: JSON.stringify(customer),
    })
  }

  // Proformas
  async getProformas() {
    return this.request<{ data: any[] }>("proformas")
  }

  async getProforma(id: number) {
    return this.request(`proformas/${id}`)
  }

  async createProforma(proforma: any) {
    return this.request("proformas", {
      method: "POST",
      body: JSON.stringify(proforma),
    })
  }

  // Dados auxiliares
  async getCurrencies() {
    return this.request<{ data: any[] }>("currencies")
  }

  async getIncoterms() {
    return this.request<{ data: any[] }>("incoterms")
  }

  async getPorts() {
    return this.request<{ data: any[] }>("ports")
  }
}

export const apiBridge = new ApiBridge()
export default apiBridge
