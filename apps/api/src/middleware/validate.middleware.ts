import type { Request, Response, NextFunction } from "express";
import type { ZodType } from "zod";

function validationErrorResponse(
    res: Response,
    issues: Array<{ path: PropertyKey[]; message: string }>
) {
    return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
        })),
    });
}

export function validate(schema: ZodType) {
    return (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req.body);

        if (!result.success) {
            return validationErrorResponse(res, result.error.issues);
        }

        req.body = result.data;
        next();
    };
}

export function validateQuery(schema: ZodType) {
    return (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req.query);

        if (!result.success) {
            return validationErrorResponse(res, result.error.issues);
        }

        res.locals.validatedQuery = result.data;
        next();
    };
}

export function validateParams(schema: ZodType) {
    return (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req.params);

        if (!result.success) {
            return validationErrorResponse(res, result.error.issues);
        }

        res.locals.validatedParams = result.data;
        next();
    };
}