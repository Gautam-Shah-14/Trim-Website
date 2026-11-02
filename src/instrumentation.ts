// Fail fast at server start-up if configuration is invalid.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getPublicEnv, getServerEnv } = await import("./lib/env");
    getPublicEnv();
    getServerEnv();
  }
}
