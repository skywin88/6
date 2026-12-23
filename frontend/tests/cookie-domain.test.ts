import assert from "node:assert/strict";
import * as nodeModule from "node:module";
import test from "node:test";

type ResolveContext = { parentURL?: string };
type ResolveResult = { url: string; shortCircuit?: boolean };
type NextResolve = (specifier: string, context: ResolveContext) => ResolveResult;
type RegisterHooksFn = (hooks: {
  resolve: (specifier: string, context: ResolveContext, nextResolve: NextResolve) => ResolveResult;
}) => void;

const srcRootUrl = new URL("../src/", import.meta.url).href;
const registerHooks = (nodeModule as unknown as { registerHooks?: RegisterHooksFn }).registerHooks;
if (registerHooks) {
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier.startsWith("@/")) {
        const sub = specifier.slice(2);
        const target = /\.[a-z0-9]+$/i.test(sub) ? `${srcRootUrl}${sub}` : `${srcRootUrl}${sub}.ts`;
        return nextResolve(target, context);
      }
      if (
        (specifier.startsWith("./") || specifier.startsWith("../")) &&
        !/\.[a-z0-9]+$/i.test(specifier)
      ) {
        return nextResolve(`${specifier}.ts`, context);
      }
      return nextResolve(specifier, context);
    },
  });
}

const { resolveCookieDomain } = await import("../src/lib/proxy-headers");

function makeReq(headers: Record<string, string>, url = "https://placeholder.local/api/auth/session") {
  return new Request(url, { headers });
}

test("resolveCookieDomain extracts shared root domain for custom hosts", () => {
  assert.equal(resolveCookieDomain(makeReq({ host: "www.meophim.net" })), ".meophim.net");
  assert.equal(resolveCookieDomain(makeReq({ host: "trumphim.xyz" })), ".trumphim.xyz");
  assert.equal(resolveCookieDomain(makeReq({ host: "sub.example.com.vn" })), ".example.com.vn");
  assert.equal(resolveCookieDomain(makeReq({ host: "app.mysite.com:443" })), ".mysite.com");
  assert.equal(
    resolveCookieDomain(
      makeReq({ "x-forwarded-host": "www.meophim.net., proxy.internal", host: "localhost:3000" }),
    ),
    ".meophim.net",
  );
});

test("resolveCookieDomain returns undefined for localhost, IPs, and shared public suffixes", () => {
  assert.equal(resolveCookieDomain(makeReq({ host: "localhost:3000" })), undefined);
  assert.equal(resolveCookieDomain(makeReq({ host: "dev.localhost" })), undefined);
  assert.equal(resolveCookieDomain(makeReq({ host: "app.local" })), undefined);
  assert.equal(resolveCookieDomain(makeReq({ host: "backend.internal" })), undefined);
  assert.equal(resolveCookieDomain(makeReq({ host: "127.0.0.1" })), undefined);
  assert.equal(resolveCookieDomain(makeReq({ host: "127.0.0.1:3000" })), undefined);
  assert.equal(resolveCookieDomain(makeReq({ host: "[::1]:3000" })), undefined);
  assert.equal(resolveCookieDomain(makeReq({ host: "::1" })), undefined);
  assert.equal(resolveCookieDomain(makeReq({ host: "demo.trycloudflare.com" })), undefined);
  assert.equal(resolveCookieDomain(makeReq({ host: "foo.pages.dev" })), undefined);
  assert.equal(resolveCookieDomain(makeReq({ host: "bar.workers.dev" })), undefined);
  assert.equal(resolveCookieDomain(makeReq({ host: "baz.vercel.app" })), undefined);
  assert.equal(resolveCookieDomain(makeReq({ host: "com.vn" })), undefined);
});
