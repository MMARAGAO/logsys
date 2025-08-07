export const formatCurrency = (value: number | string): string => {
  // Converte para número se for string
  const numValue = typeof value === "string" ? parseFloat(value) || 0 : value;

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numValue);
};

export const parseCurrency = (value: string): number => {
  // Remove tudo exceto números
  const numbers = value.replace(/\D/g, "");

  if (!numbers) return 0;

  // Converte centavos para reais (divide por 100)
  return parseInt(numbers) / 100;
};

export const maskCurrencyInput = (value: string): string => {
  // Remove caracteres não numéricos
  const numbers = value.replace(/\D/g, "");

  if (!numbers) return "";

  // Converte para centavos
  const cents = parseInt(numbers);
  const reais = cents / 100;

  return formatCurrency(reais);
};
