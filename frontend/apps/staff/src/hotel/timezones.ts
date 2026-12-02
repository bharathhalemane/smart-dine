const COMMON = ["Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Europe/London", "America/New_York", "America/Los_Angeles", "Australia/Sydney"];

export const timezoneOptions = (current?: string) : string[] => {
    let all: string[] = [];
    try {
        all = (Intl as unknown as {
            supportedValuesOf: (k: string) => string[]
        }).supportedValuesOf("timezone");
    } catch {
        
    }

    const rest = all.filter((z) => !COMMON.includes(z));
    const list = [...COMMON, ...rest];
    return current && !list.includes(current) ? [current, ...list] : list;
}