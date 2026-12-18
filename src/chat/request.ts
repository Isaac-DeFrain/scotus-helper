import { selectorRequestSchema } from "../api/selector";

/** Chat request body — user identity comes from the Auth.js session. */
export const chatRequestSchema = selectorRequestSchema;
