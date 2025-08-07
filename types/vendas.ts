// Tipos para o sistema de vendas

export interface Cliente {
  id: number;
  nome: string;
  telefone?: string;
  doc?: string;
  tipo?: string;
  fotourl?: string;
  updatedat?: string;
}

export interface Produto {
  id: number;
  descricao: string;
  modelo?: string;
  marca?: string;
  preco_venda: number;
  quantidade: number;
  preco_compra?: number;
  compativel?: string;
  fotourl?: string[];
}

export interface ItemVenda {
  produto: Produto;
  quantidade: number;
  preco_unitario: number;
  preco_original: number;
  subtotal: number;
  desconto_aplicado: number;
}

export interface ItemVendaHistorico {
  id: number;
  estoque_id: number;
  descricao: string;
  quantidade: number;
  preco_unitario: number;
  subtotal: number;
}

export interface Usuario {
  uuid: string; // UUID no banco
  nome: string;
}

export interface VendaHistorico {
  id: string; // UUID
  cliente: Cliente;
  usuario: Usuario;
  itens: any[]; // JSONB array
  valor_total: number;
  fiado: boolean;
  valor_pago?: number;
  valor_restante?: number;
  observacoes?: string;
  fotourl?: string;
  data_venda: string; // timestamp
}

export interface Pagamento {
  id: string;
  venda_id: string;
  valor_pago: number;
  data_pagamento: string;
  metodo_pagamento: string;
  observacoes?: string;
  usuario_id: string;
  usuario?: Usuario;
}

export interface VendaData {
  cliente_id: number;
  usuario_id: string;
  itens: {
    estoque_id: number;
    descricao: string;
    quantidade: number;
    preco_unitario: number;
    subtotal: number;
  }[];
  valor_total: number;
  fiado: boolean;
  observacoes?: string;
  fotourl?: string;
}
