// MENSAGENS: os e-mails da agência para quem entrou
import { getOwn } from "./account";
import type { Message } from "./types";

export const getMessages = async () => (await getOwn<{ data: Message[] }>("/v1/messages")).data;
