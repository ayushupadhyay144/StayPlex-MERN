// All persistent data goes through the Express API;
// cookies are HTTP-only.

export async function api(path, method = 'GET', body) {
    try {
        const isForm = body instanceof FormData;

        const r = await fetch('/api' + path, {
            method,
            credentials: 'same-origin',

            headers: body && !isForm
                ? { 'Content-Type': 'application/json' }
                : {},

            body: body
                ? (isForm ? body : JSON.stringify(body))
                : undefined
        });

        const data = await r.json();

        if (!r.ok) {
            return {
                data: null,
                error: {
                    message: data.message || 'Request failed'
                }
            };
        }

        return { data, error: null };

    } catch {
        return {
            data: null,
            error: {
                message: 'Cannot reach StayPlex server. Start the backend on port 5000.'
            }
        };
    }
}

export async function get(path) {
    const { data, error } = await api(path);

    if (error) {
        throw new Error(error.message);
    }

    return data;
}