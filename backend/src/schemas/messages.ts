import { z } from "zod";
import { BOOKING_KINDS } from "../domain/messages.ts";

export const messageSchema = z.object({
  id: z.uuid(),
  kind: z.enum(BOOKING_KINDS),
  status: z
    .enum(["pending", "sent", "simulated", "failed"])
    .describe("Esperando, enviada, só mostrada aqui, ou não foi possível enviar"),
  date: z.iso.datetime().describe("Quando saiu. Se ainda não saiu, quando foi escrita"),
  subject: z.string(),
  text: z.string(),
});
export type Message = z.infer<typeof messageSchema>;

export const messageList = z.object({ data: z.array(messageSchema) });
