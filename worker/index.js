
import { Container, getContainer } from "@cloudflare/containers";

export class PortfolioContainer extends Container {
    defaultPort = 3000;
    sleepAfter = "15m";

    constructor(ctx, env) {
        super(ctx, env);

        this.envVars = {
            NODE_ENV: "production",
            PORT: "3000",
            TRUST_PROXY: "1",
            SUPABASE_URL: env.SUPABASE_URL,
            SUPABASE_SERVICE_ROLE_KEY: env.SUPABASE_SERVICE_ROLE_KEY,
            RESUME_BUCKET: env.RESUME_BUCKET,
            CORS_ORIGIN: env.SITE_ORIGIN,
            ADMIN_ORIGINS: env.SITE_ORIGIN,
        };
    }
}

export default {
    async fetch(request, env) {
        const headers = new Headers(request.headers);

        const clientIP = request.headers.get("cf-connecting-ip");
        if (clientIP) {
            headers.set("x-forwarded-for", clientIP);
        }

        const container = getContainer(env.PORTFOLIO);
        return container.fetch(new Request(request, { headers }));
    },
};
