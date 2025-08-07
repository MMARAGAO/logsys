export const formatCPF = (value: string): string => {
  return value
    .replace(/\D/g, "") // Remove caracteres não numéricos
    .replace(/(\d{3})(\d)/, "$1.$2") // Adiciona o primeiro ponto
    .replace(/(\d{3})(\d)/, "$1.$2") // Adiciona o segundo ponto
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2"); // Adiciona o traço
};

export const formatPhoneNumber = (value: string): string => {
  return value
    .replace(/\D/g, "") // Remove caracteres não numéricos
    .replace(/(\d{2})(\d)/, "($1) $2") // Adiciona parênteses e espaço
    .replace(/(\d{5})(\d{1,4})$/, "$1-$2"); // Adiciona o traço
};

export const formatCurrency = (value: string): string => {
  return value
    .replace(/\D/g, "") // Remove caracteres não numéricos
    .replace(/(\d)(\d{2})$/, "$1,$2") // Adiciona a vírgula para centavos
    .replace(/(?=(\d{3})+(\D))\B/g, ".") // Adiciona os pontos para milhares
    .replace(/^/, "R$ "); // Adiciona o prefixo "R$"
};

export const formatCEP = (value: string): string => {
  return value
    .replace(/\D/g, "") // Remove caracteres não numéricos
    .replace(/(\d{5})(\d{1,3})$/, "$1-$2") // Adiciona o traço após o quinto dígito
    .slice(0, 9); // Limita a 9 caracteres (incluindo o traço)
};

export const formatCNPJ = (value: string): string => {
  return value
    .replace(/\D/g, "") // Remove caracteres não numéricos
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2")
    .slice(0, 18); // Limita a 18 caracteres (incluindo pontos, barra e traço)
};
