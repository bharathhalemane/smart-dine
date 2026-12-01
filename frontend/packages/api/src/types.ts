export interface User{
    id: string;
    email: string;
    name: string;
    emailVerified: boolean;
}

export interface Session{
    accessToken: string;
    tokenType: string;
    expiresInSeconds: number;
    user: User;
}