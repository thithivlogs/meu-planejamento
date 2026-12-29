/** Nome e textos do site. Para trocar o nome, mude só aqui. */
export const SITE = {
  nome: 'Estoque Trade',
  descricao: 'Catálogo e pedidos de materiais de trade marketing.',
  /** Texto do local de retirada mostrado depois do pedido. */
  retirada: 'CDA Benevides',
  /** Endereço do servidor no Google (termina em /exec). Para abrir a demonstração com dados fictícios, use VITE_SERVIDOR vazio. */
  servidor: (import.meta.env?.VITE_SERVIDOR as string | undefined) ?? 'https://script.google.com/macros/s/AKfycbxsh2YCiP093RdKyhFB904MxjbdqcEaPTYxq7xftuD5so0TkkDoXXxCS27iLbbAgK2VGw/exec',
}
