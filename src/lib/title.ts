/** The tab title of a page, for a route's `head`. */
export const titled = (...parts: string[]) => ({ meta: [{ title: [...parts, 'Suomi arjessa'].join(' · ') }] })
