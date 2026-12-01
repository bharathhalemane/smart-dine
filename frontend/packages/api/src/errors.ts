export interface FieldIssue { 
    field: string;
    message: string;
}

export interface ProblemDetails {
    status?: number;
    title?: string;
    detail?: string;
    code?: string;
    traceId?: string;
    errors?: FieldIssue[];
}

export class ApiError extends Error{
    readonly status: number;
    readonly code: string;
    readonly traceId: string | undefined;
    readonly fieldErrors: FieldIssue[];

    constructor(status: number, problem: ProblemDetails = {}) {
        super(problem.detail || problem.title || `Request failed (${status})`);
        this.name = "ApiError";
        this.status = status;
        this.code = problem.code ?? "UNKNOWN";
        this.traceId = problem.traceId;
        this.fieldErrors = problem.errors ?? [];
    }

    fieldMessage(field: string): string | undefined {
        return this.fieldErrors.find((e) => e.field === field)?.message;
    }
}

export class NetworkError extends Error {
    constructor(cause?: unknown) {
        super("Could not reach the server. Check your connection and try again.");
        this.name = "NetworkError";
        this.cause = cause;
    }
}