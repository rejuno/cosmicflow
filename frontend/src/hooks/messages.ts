import { useQuery } from "@tanstack/react-query";
import { getMessages } from "../services/messages";
import type { Person } from "../services/types";

export const messagesKey = (me?: Person | null) => ["messages", me?.id];

// Só clientes recebem mensagens: para a equipe, o servidor responderia 403
export function useMessagesQuery(me: Person) {
  return useQuery({
    queryKey: messagesKey(me),
    queryFn: getMessages,
    enabled: me.role === "customer",
    // Ao abrir a tela, pergunta de novo: a mensagem sai instantes depois da reserva
    staleTime: 0,
  });
}
