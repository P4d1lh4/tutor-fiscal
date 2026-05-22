import { useEffect, useState } from "react";

/**
 * Retorna uma versão "atrasada" do valor, atualizada somente após `delay` ms
 * sem mudanças. Usado na busca por título para evitar requisições repetidas.
 */
export function useDebounce<T>(valor: T, delay = 400): T {
  const [debounced, setDebounced] = useState(valor);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(valor), delay);
    return () => clearTimeout(timer);
  }, [valor, delay]);

  return debounced;
}
