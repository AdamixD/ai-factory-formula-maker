import { catalogueHandlers } from "./handlers/catalogue";
import { formulaHandlers } from "./handlers/formulas";
import { sessionHandlers } from "./handlers/session";

export const handlers = [...sessionHandlers, ...formulaHandlers, ...catalogueHandlers];
