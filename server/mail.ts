/** Sends a sign-in code. Throws when it can't. */
export type SendCode = (to: string, code: string) => Promise<void>

/** For your own computer, where no email service is needed. */
export const printCode: SendCode = async (to, code) => console.log(`Code for ${to}: ${code}`)
