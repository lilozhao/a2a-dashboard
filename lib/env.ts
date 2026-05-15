/**
 * Safely retrieve a required environment variable at runtime.
 * Call inside functions (not at module top level) so imports don't crash during build/test.
 */
export function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. ` +
      `See .env.example for configuration.`
    )
  }
  return value
}

/** A2A Registry URL — reads A2A_REGISTRY_URL, defaults to the shared registry. */
export function getRegistryUrl(): string {
  return process.env.A2A_REGISTRY_URL || 'http://47.121.28.125:3099'
}
