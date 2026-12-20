// deno-lint-ignore-file no-import-prefix -- npm no Deno
import { AwsClient } from "npm:aws4fetch@1.0.20";
import { createClient } from "npm:@supabase/supabase-js@2.89.0";

import en from "../../../src/i18n/store/en.json" with { type: "json" };
import pt from "../../../src/i18n/store/pt.json" with { type: "json" };
import es from "../../../src/i18n/store/es.json" with { type: "json" };
import fr from "../../../src/i18n/store/fr.json" with { type: "json" };
import ja from "../../../src/i18n/store/ja.json" with { type: "json" };
import ko from "../../../src/i18n/store/ko.json" with { type: "json" };
import zhHans from "../../../src/i18n/store/zh-Hans.json" with { type: "json" };
import zhHant from "../../../src/i18n/store/zh-Hant.json" with { type: "json" };

const mensagens = {
  "en": en.store.email,
  "pt": pt.store.email,
  "es": es.store.email,
  "fr": fr.store.email,
  "ja": ja.store.email,
  "ko": ko.store.email,
  "zh-Hans": zhHans.store.email,
  "zh-Hant": zhHant.store.email
};
function idioma(valor: unknown): keyof typeof mensagens {
  return typeof valor === "string" && Object.hasOwn(mensagens, valor)
    ? valor as keyof typeof mensagens : "en";
}
const conta = (id: string) =>
  "https://store.illusionfight.com" + (id === "en" ? "" : "/" + id.toLowerCase()) + "/conta";

const env = (name: string) => Deno.env.get(name) || "";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Cache-Control": "no-store",
};
const reply = (body: unknown, status = 200) =>
  Response.json(body, { headers: cors, status });
const timeout = () => AbortSignal.timeout(8000);
const required = (name: string) => {
  const v = env(name);
  if (!v) throw Error(name);
  return v;
};

export async function signed(raw: string, signature: string, secret: string) {
  if (!secret || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  return crypto.subtle.verify(
    "HMAC",
    key,
    Uint8Array.from(signature.match(/../g)!, (v) => parseInt(v, 16)),
    encoder.encode(raw),
  );
}
async function creem(path: string, body?: unknown) {
  const r = await fetch("https://test-api.creem.io/v1/" + path, {
    headers: {
      "x-api-key": required("CREEM_TEST_API_KEY"),
      "Content-Type": "application/json",
    },
    method: body ? "POST" : "GET",
    body: JSON.stringify(body),
    signal: timeout(),
  });
  if (!r.ok) throw Error("creem_" + r.status);
  return r.json();
}
async function mail(to: string, subject: string, text: string, id: string) {
  if (!env("RESEND_API_KEY")) return;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: timeout(),
    headers: {
      Authorization: "Bearer " + env("RESEND_API_KEY"),
      "Content-Type": "application/json",
      "Idempotency-Key": id,
    },
    body: JSON.stringify({
      from: required("STORE_MAIL_FROM"),
      to,
      subject,
      text,
    }),
  });
  if (!r.ok) throw Error("mail_" + r.status);
}
export async function handle(req: Request) {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return reply({}, 405);
  let action = "invalid";
  const trace = crypto.randomUUID();
  try {
    const raw = await req.text();
    if (raw.length > 65536) return reply({}, 413);
    const db = createClient(
      required("SUPABASE_URL"),
      required("SUPABASE_SERVICE_ROLE_KEY"),
      { auth: { persistSession: false } },
    );
    if (
      req.headers.has("creem-signature") ||
      new URL(req.url).pathname.endsWith("/webhook")
    ) {
      action = "webhook";
      if (
        !await signed(
          raw,
          req.headers.get("creem-signature") || "",
          required("CREEM_TEST_WEBHOOK_SECRET"),
        )
      ) return reply({}, 401);
      const ev = JSON.parse(raw);
      const time = Number(ev.created_at);
      if (
        !Number.isFinite(time) || time > Date.now() + 300000 ||
        time < Date.now() - 7 * 86400000
      ) return reply({}, 400);
      const { data, error } = await db.rpc("store_processar", { ev });
      if (error) throw Error("payment_" + error.code);
      if (
        ev.eventType === "checkout.completed" &&
        ["ok", "duplicado"].includes(data) && env("RESEND_API_KEY")
      ) {
        const { data: order, error } = await db.from("store_pedidos").select(
          "user_id,jogo_slug",
        ).eq("creem_order_id", ev.object.order.id).eq("modo", "teste").eq(
          "status",
          "pago",
        ).maybeSingle();
        if (error) throw Error("order");
        if (order) {
          const { data: { user } } = await db.auth.admin.getUserById(
            order.user_id,
          );
          if (!user?.email) throw Error("email");
          const id = idioma(ev.object.metadata?.locale ?? user.user_metadata?.store_locale);
          await mail(
            user.email,
            "LDI Store · " + mensagens[id].teste,
            order.jogo_slug + "\n" + conta(id),
            "order-" + ev.object.order.id,
          );
        }
      }
      return reply({ result: data });
    }
    const b = JSON.parse(raw);
    if (b.action === "availability") {
      return reply({
        ready: Boolean(
          env("STORE_R2_ACCESS_KEY_ID") && env("STORE_R2_ACCOUNT_ID") &&
            env("STORE_R2_SECRET_ACCESS_KEY"),
        ),
      });
    }
    if (!["checkout", "download", "submit", "review"].includes(b.action)) {
      return reply({}, 400);
    }
    action = b.action;
    const limit = async (k: string, maximo: number, segundos: number) => {
      const { data, error } = await db.rpc("store_limitar", {
        k,
        maximo,
        segundos,
      });
      if (error) throw Error("limit");
      return data === true;
    };
    if (action === "submit") {
      const ip =
        req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
        "unknown";
      const hash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(ip + required("TURNSTILE_SECRET_KEY")),
      );
      if (
        !await limit(
          "submit:" + Array.from(new Uint8Array(hash)).join("."),
          5,
          3600,
        )
      ) return reply({}, 429);
      const result = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          signal: timeout(),
          body: new URLSearchParams({
            secret: env("TURNSTILE_SECRET_KEY"),
            response: b.token,
          }),
        },
      ).then((r) => r.json());
      if (
        !result.success ||
        !["illusionfight.com", "www.illusionfight.com", "store.illusionfight.com"].includes(
          result.hostname,
        )
      ) return reply({}, 403);
      const fields =
        "estudio contato_nome email jogo video clipe build site generos plataformas estagio mensagem quer_porte porte_plataformas aceite_termos_versao"
          .split(" ");
      const row = Object.fromEntries(fields.map((k) => [k, b.row[k]]));
      if (
        !["clipe", "build"].every((k) => /^https:\/\/\S+$/.test(row[k])) ||
        !/^\S+@\S+\.\S+$/.test(row.email)
      ) return reply({}, 400);
      const { error } = await db.from("store_submissoes").insert({ ...row, idioma: idioma(b.locale) });
      if (error) return reply({}, 422);
      return reply({ ok: true });
    }
    const jwt = req.headers.get("authorization")?.replace(/^Bearer /i, "");
    if (!jwt) return reply({}, 401);
    const { data: { user } } = await db.auth.getUser(jwt);
    if (!user) return reply({}, 401);
    if (
      !await limit(action + ":" + user.id, action === "checkout" ? 3 : 10, 60)
    ) return reply({}, 429);
    if (action === "review") {
      const client = createClient(
        env("SUPABASE_URL"),
        required("SUPABASE_ANON_KEY"),
        { global: { headers: { Authorization: "Bearer " + jwt } } },
      );
      const { data: admin } = await client.rpc("eh_admin");
      if (admin !== true) return reply({}, 403);
      const { data: s } = await db.from("store_submissoes").select(
        "email,retorno,status,idioma",
      ).eq("id", b.id).maybeSingle();
      if (
        !s || !["aceita", "recusada"].includes(s.status) ||
        !env("RESEND_API_KEY")
      ) return reply({}, 409);
      const textos = mensagens[idioma(s.idioma)];
      const assunto = s.status === "aceita" ? textos.aceita : textos.recusada;
      await mail(
        s.email,
        "LDI Store · " + assunto,
        s.retorno || assunto,
        "review-" + b.id + "-" + s.status,
      );
      return reply({ ok: true });
    }
    if (!/^[a-z0-9][a-z0-9-]{1,60}$/.test(b.slug)) return reply({}, 400);
    const { data: owned, error } = await db.from("store_posse").select(
      "pedido_id,store_pedidos!inner(modo,status,user_id,jogo_slug)",
    ).eq("user_id", user.id).eq("jogo_slug", b.slug).eq("status", "ativa").eq(
      "store_pedidos.user_id",
      user.id,
    ).eq("store_pedidos.jogo_slug", b.slug).eq("store_pedidos.modo", "teste")
      .eq("store_pedidos.status", "pago").maybeSingle();
    if (error) throw Error("ownership");
    if (action === "download" && !owned) return reply({}, 403);
    if (action === "checkout" && owned) return reply({}, 409);
    const r2 = new AwsClient({
      service: "s3",
      region: "auto",
      retries: 1,
      accessKeyId: required("STORE_R2_ACCESS_KEY_ID"),
      secretAccessKey: required("STORE_R2_SECRET_ACCESS_KEY"),
    });
    const build = new URL(
      "https://" + required("STORE_R2_ACCOUNT_ID") +
        ".r2.cloudflarestorage.com/ldi-store-builds/teste/" + b.slug + ".zip",
    );
    const head = await r2.fetch(build.href, {
      method: "HEAD",
      signal: timeout(),
    });
    if (head.status === 404) return reply({}, 404);
    if (!head.ok) throw Error("storage_" + head.status);
    if (action === "download") {
      build.searchParams.set("X-Amz-Expires", "120");
      const signed = await r2.sign(build.href, { aws: { signQuery: true } });
      return reply({ url: signed.url });
    }
    const { data: j } = await db.from("store_jogos").select(
      "creem_product_id,moeda,preco_centavos",
    ).eq("slug", b.slug).eq("status", "publicado").maybeSingle();
    if (
      !j?.creem_product_id || b.price !== j.preco_centavos ||
      b.currency !== j.moeda || j.moeda !== "USD"
    ) return reply({}, 409);
    const product = await creem(
      "products?product_id=" + encodeURIComponent(j.creem_product_id),
    );
    if (
      product.status !== "active" || product.price !== b.price ||
      product.currency !== b.currency || product.tax_mode !== "exclusive"
    ) return reply({}, 409);
    const session = await creem("checkouts", {
      product_id: j.creem_product_id,
      request_id: trace,
      customer: { email: user.email },
      success_url: (req.headers.get("origin") === "https://illusionfight.com"
        ? "https://illusionfight.com/ldi-store/conta"
        : req.headers.get("origin") === "https://www.illusionfight.com"
        ? "https://www.illusionfight.com/ldi-store/conta"
        : conta(idioma(b.locale))) + "?compra=" + b.slug,
      metadata: {
        user_id: user.id,
        slug: b.slug,
        locale: idioma(b.locale),
        // Link de creator (migration 077): o banco confere se é do mesmo jogo e está ativo.
        ...(typeof b.ref === "string" && /^[a-f0-9]{10}$/.test(b.ref)
          ? { ref: b.ref }
          : {}),
      },
    });
    const url = new URL(session.checkout_url);
    if (url.protocol !== "https:" || !/(^|\.)creem\.io$/.test(url.hostname)) {
      throw Error("url");
    }
    return reply({ url: url.href });
  } catch (error) {
    const code = error instanceof Error && /^[A-Za-z0-9_]+$/.test(error.message)
      ? error.message
      : "failed";
    console.error(JSON.stringify({ action, trace, code }));
    if (env("STORE_ALERT_URL")) {
      await fetch(env("STORE_ALERT_URL"), {
        method: "POST",
        body: JSON.stringify({ action, trace, code }),
        headers: { "Content-Type": "application/json" },
        signal: timeout(),
      }).catch(() => {});
    }
    return reply({ trace }, 503);
  }
}
if (import.meta.main) Deno.serve(handle);
