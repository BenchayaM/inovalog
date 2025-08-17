export interface Category {
  id: number
  nome: string
  codigo: string
  descricao: string
}

export interface Group {
  id: number
  nome: string
  codigo: string
  descricao: string
  categoria_id: number
  categoria_nome: string
}

export interface Subgroup {
  id: number
  nome: string
  codigo: string
  descricao: string
  grupo_id: number
  grupo_nome: string
  categoria_nome: string
}

export interface Product {
  id: number
  nome: string
  codigo: string
  categoria_id?: number
  grupo_id?: number
  subgrupo_id?: number
  preco: number
  ativo: boolean
}
