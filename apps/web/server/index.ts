import { authenticateRequest } from "./auth";
import { createApi } from "./app";

export default createApi({
  authenticate: authenticateRequest,
  createId: () => crypto.randomUUID(),
  now: () => new Date().toISOString(),
});
