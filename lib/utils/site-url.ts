/**
 * The public address without a trailing slash. Vercel sets the variable, and
 * changes it by itself once a custom domain is added to the project.
 */
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const siteUrl = host ? `https://${host}` : "http://localhost:3000";
