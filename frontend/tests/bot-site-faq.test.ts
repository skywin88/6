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

const { buildFaqSummaryForPrompt, matchSiteFaq } = await import("../src/lib/bot-site-faq");

test("matchSiteFaq handles core site-help intents accurately", () => {
  const avatar = matchSiteFaq("Cách đổi ảnh đại diện ở đâu vậy?");
  assert.ok(avatar);
  assert.equal(avatar.id, "avatar");
  assert.ok(avatar.reply.includes("/ho-so"));

  const theme = matchSiteFaq("cho mình hỏi cách đổi giao diện sáng tối");
  assert.ok(theme);
  assert.equal(theme.id, "theme");

  const upload = matchSiteFaq("làm sao để tải video lên web?");
  assert.ok(upload);
  assert.equal(upload.id, "upload-video");
  assert.ok(upload.reply.includes("/phim18/dang-video"));

  const contact = matchSiteFaq("liên hệ hỗ trợ hoặc báo vi phạm ở đâu");
  assert.ok(contact);
  assert.equal(contact.id, "contact-support");
  assert.ok(contact.reply.includes("/phim18/lien-he"));

  const watchRoom = matchSiteFaq("cách tạo phòng xem chung");
  assert.ok(watchRoom);
  assert.equal(watchRoom.id, "watch-room");
  assert.ok(watchRoom.reply.includes("/xem-chung"));

  const tv = matchSiteFaq("đăng nhập smart tv bằng mã qr");
  assert.ok(tv);
  assert.equal(tv.id, "login-tv");
  assert.ok(tv.reply.includes("/tv"));

  const quickExit = matchSiteFaq("phím thoát nhanh khu 18+ là gì");
  assert.ok(quickExit);
  assert.equal(quickExit.id, "quick-exit");
  assert.ok(quickExit.reply.includes("Esc"));
});

test("matchSiteFaq does not falsely trigger on movie theme or title queries", () => {
  assert.equal(matchSiteFaq("tìm phim khủng long"), null);
  assert.equal(matchSiteFaq("tìm phim khoa học"), null);
  assert.equal(matchSiteFaq("phim về pharaoh"), null);
  assert.equal(matchSiteFaq("chủ đề Ai Cập cổ đại"), null);
  assert.equal(matchSiteFaq("phim lịch sử Trung Quốc"), null);
  assert.equal(matchSiteFaq("gợi ý phim hành động"), null);
  assert.equal(matchSiteFaq("phim giống Mai"), null);
  assert.equal(matchSiteFaq("Chủ đề Ai Cập / Pharaoh"), null);
  assert.equal(matchSiteFaq("Phim ngắn hot"), null);
  assert.equal(matchSiteFaq("Anime mới"), null);
  assert.equal(matchSiteFaq("Top 10 hôm nay"), null);
  assert.equal(matchSiteFaq("Chọn ngẫu nhiên"), null);
});

test("buildFaqSummaryForPrompt includes real VuaPhim routes", () => {
  const summary = buildFaqSummaryForPrompt();
  assert.ok(summary.includes("/ho-so"));
  assert.ok(summary.includes("/duyet"));
  assert.ok(summary.includes("/xem-chung"));
  assert.ok(summary.includes("/login"));
  assert.ok(summary.includes("/tv"));
});
