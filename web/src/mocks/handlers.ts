import { catalogueHandlers } from "./handlers/catalogue";
import { approvalHandlers } from "./handlers/approval";
import { formulaHandlers } from "./handlers/formulas";
import { sessionHandlers } from "./handlers/session";

export const handlers = [...sessionHandlers, ...formulaHandlers, ...approvalHandlers, ...catalogueHandlers];
