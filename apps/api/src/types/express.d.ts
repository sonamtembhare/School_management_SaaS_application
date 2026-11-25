declare global {
    namespace Express {
        interface Request {
            user?: {
                userId: string;
                tenantId: string | null;
                roles?: string[];
            };
        }
    }
}

export { };