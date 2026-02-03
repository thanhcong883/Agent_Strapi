import { Core } from "@strapi/strapi";
import middlewareLogic from "./middleware-logic";

export default ({ strapi }: { strapi: Core.Strapi }) => {
    strapi.log.info("Docs Portal: Registering middleware");
    strapi.server.use(middlewareLogic);
};
