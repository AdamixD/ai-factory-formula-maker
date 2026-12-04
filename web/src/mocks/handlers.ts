import { catalogueHandlers } from "./handlers/catalogue";
import { approvalHandlers } from "./handlers/approval";
import { draftHandlers } from "./handlers/drafts";
import { formulaHandlers } from "./handlers/formulas";
import { sessionHandlers } from "./handlers/session";

export const handlers = [...sessionHandlers, ...formulaHandlers, ...approvalHandlers, ...draftHandlers, ...catalogueHandlers];
