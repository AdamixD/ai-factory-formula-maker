import { formulaHandlers } from "./handlers/formulas";
import { sessionHandlers } from "./handlers/session";

export const handlers = [...sessionHandlers, ...formulaHandlers];
