"use server";

import { messageStatusInput } from "@/lib/schemas/work";
import { ownerAction } from "@/server/auth/action";
import * as contact from "@/server/services/contact";

export const setMessageStatus = ownerAction(
  {
    action: "message.status",
    schema: messageStatusInput,
    entity: "ContactMessage",
  },
  (input, owner) => contact.setMessageStatus(owner, input),
);
