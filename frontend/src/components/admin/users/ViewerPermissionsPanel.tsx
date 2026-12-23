"use client";

import { useCallback, useEffect, useState } from "react";

import {
  AdminApiError,
  getViewerPermissions,
  saveViewerPermissions,
} from "../shared/admin-api";
import {
  hasAdminPerm,
  type AdminAuthUser,
  type TierPermissions,
  type ViewerPermissionsMatrix,
  type ViewerQualityCap,
} from "../shared/admin-types";

interface ViewerPermissionsPanelProps {
  user: AdminAuthUser;
  round: number;
  onNotify: (kind: "ok" | "err", text: string) => void;
  onRefresh: () => void;
}

type TierKey = "normal" | "vip" | "mod";

const DEFAULT_MATRIX: ViewerPermissionsMatrix = {
  normal: {
    hideAds: false,
    maxQuality: "1080p",
    watchRoomMaxMembers: 2,
    watchRoomMaxRooms: 1,
    watchRoomPublic: false,
    watchRoomVoice: false,
    watchRoomModeration: false,
    shortDramaUnlockAll: false,
    avatarGif: false,
    customProfileBg: false,
    profileBgGif: false,
    chatGif: false,
    stickers: false,
    chatCooldownMs: 1200,
    forumModeration: false,
    aiBotDailyQuota: 30,
    uploadMaxMb: 5,
  },
  vip: {
    hideAds: true,
    maxQuality: "4k",
    watchRoomMaxMembers: 5,
    watchRoomMaxRooms: 2,
    watchRoomPublic: true,
    watchRoomVoice: true,
    watchRoomModeration: false,
    shortDramaUnlockAll: true,
    avatarGif: false,
    customProfileBg: true,
    profileBgGif: false,
    chatGif: false,
    stickers: true,
    chatCooldownMs: 1200,
    forumModeration: false,
    aiBotDailyQuota: 80,
    uploadMaxMb: 5,
  },
  mod: {
    hideAds: false,
    maxQuality: "4k",
    watchRoomMaxMembers: 0,
    watchRoomMaxRooms: 0,
    watchRoomPublic: true,
    watchRoomVoice: true,
    watchRoomModeration: true,
    shortDramaUnlockAll: false,
    avatarGif: true,
    customProfileBg: true,
    profileBgGif: true,
    chatGif: true,
    stickers: true,
    chatCooldownMs: 0,
    forumModeration: true,
    aiBotDailyQuota: 30,
    uploadMaxMb: 5,
  },
};

const TIERS: ReadonlyArray<{ key: TierKey; label: string; tone: string }> = [
  { key: "normal", label: "Thường", tone: "text-fg" },
  { key: "vip", label: "VIP", tone: "text-brand" },
  { key: "mod", label: "MOD", tone: "text-purple-300" },
];

type PermRow =
  | {
      kind: "bool";
      group: string;
      key: keyof TierPermissions;
      label: string;
      hint: string;
    }
  | {
      kind: "number";
      group: string;
      key: keyof TierPermissions;
      label: string;
      hint: string;
      min: number;
      max: number;
      zeroUnlimited?: boolean;
      unit?: string;
    }
  | {
      kind: "quality";
      group: string;
      key: "maxQuality";
      label: string;
      hint: string;
    };

const ROWS: ReadonlyArray<PermRow> = [
  {
    kind: "bool",
    group: "Quảng cáo & Xem phim",
    key: "hideAds",
    label: "Ẩn toàn bộ quảng cáo",
    hint: "Tắt banner, pop-up và quảng cáo trước/giữa phim.",
  },
  {
    kind: "quality",
    group: "Quảng cáo & Xem phim",
    key: "maxQuality",
    label: "Chất lượng phát tối đa",
    hint: "Giới hạn mức phân giải HLS người xem chọn được.",
  },
  {
    kind: "bool",
    group: "Quảng cáo & Xem phim",
    key: "shortDramaUnlockAll",
    label: "Mở khoá toàn bộ Phim Ngắn",
    hint: "Bỏ giới hạn số tập miễn phí đầu tiên của Phim Ngắn.",
  },
  {
    kind: "number",
    group: "Phòng Xem Chung",
    key: "watchRoomMaxMembers",
    label: "Số thành viên tối đa / phòng",
    hint: "Nhập 0 = không giới hạn.",
    min: 0,
    max: 200,
    zeroUnlimited: true,
    unit: "người",
  },
  {
    kind: "number",
    group: "Phòng Xem Chung",
    key: "watchRoomMaxRooms",
    label: "Số phòng hoạt động tối đa",
    hint: "Nhập 0 = không giới hạn.",
    min: 0,
    max: 50,
    zeroUnlimited: true,
    unit: "phòng",
  },
  {
    kind: "bool",
    group: "Phòng Xem Chung",
    key: "watchRoomPublic",
    label: "Công khai phòng lên sảnh",
    hint: "Cho phép bật chế độ phòng công khai trên trang sảnh.",
  },
  {
    kind: "bool",
    group: "Phòng Xem Chung",
    key: "watchRoomVoice",
    label: "Phòng hỗ trợ Voice Chat",
    hint: "Cho phép bật đàm thoại giọng nói trong phòng tạo ra.",
  },
  {
    kind: "bool",
    group: "Phòng Xem Chung",
    key: "watchRoomModeration",
    label: "Quyền điều phối phòng",
    hint: "Đóng phòng, tắt tiếng, cấm mic, mời người xem khỏi mọi phòng.",
  },
  {
    kind: "bool",
    group: "Hồ sơ & Tải lên",
    key: "avatarGif",
    label: "Ảnh đại diện động (GIF/WebP)",
    hint: "Cho phép tải ảnh động làm avatar (vẫn hỗ trợ ghi đè GIF từng người).",
  },
  {
    kind: "bool",
    group: "Hồ sơ & Tải lên",
    key: "customProfileBg",
    label: "Hình nền hồ sơ tuỳ chỉnh",
    hint: "Cho phép tải ảnh nền tĩnh cho trang hồ sơ.",
  },
  {
    kind: "bool",
    group: "Hồ sơ & Tải lên",
    key: "profileBgGif",
    label: "Hình nền hồ sơ động (GIF/WebP)",
    hint: "Cho phép tải ảnh động làm hình nền hồ sơ.",
  },
  {
    kind: "number",
    group: "Hồ sơ & Tải lên",
    key: "uploadMaxMb",
    label: "Dung lượng ảnh tải lên tối đa",
    hint: "Áp dụng cho avatar và hình nền hồ sơ (1–50 MB).",
    min: 1,
    max: 50,
    unit: "MB",
  },
  {
    kind: "bool",
    group: "Chat & Cộng đồng",
    key: "chatGif",
    label: "Gửi ảnh GIF trong chat",
    hint: "Áp dụng cho phòng xem chung và chat cộng đồng.",
  },
  {
    kind: "bool",
    group: "Chat & Cộng đồng",
    key: "stickers",
    label: "Gửi nhãn dán (Sticker)",
    hint: "Áp dụng cho phòng xem chung và chat cộng đồng.",
  },
  {
    kind: "number",
    group: "Chat & Cộng đồng",
    key: "chatCooldownMs",
    label: "Giãn cách gửi tin nhắn",
    hint: "Nhập 0 = không giới hạn tốc độ chat (ms).",
    min: 0,
    max: 60000,
    zeroUnlimited: true,
    unit: "ms",
  },
  {
    kind: "bool",
    group: "Chat & Cộng đồng",
    key: "forumModeration",
    label: "Điều phối diễn đàn & chat",
    hint: "Ghim, khoá, sửa/xoá chủ đề, xoá tin chat, đăng thông báo & Danmaku.",
  },
  {
    kind: "number",
    group: "Trợ lý AI",
    key: "aiBotDailyQuota",
    label: "Hạn mức @vuaphimbot / ngày",
    hint: "Nhập 0 = không giới hạn lượt hỏi mỗi ngày.",
    min: 0,
    max: 1000,
    zeroUnlimited: true,
    unit: "lượt",
  },
];

function cloneMatrix(src: ViewerPermissionsMatrix): ViewerPermissionsMatrix {
  return {
    normal: { ...src.normal },
    vip: { ...src.vip },
    mod: { ...src.mod },
  };
}

export function ViewerPermissionsPanel({
  user,
  round,
  onNotify,
  onRefresh,
}: ViewerPermissionsPanelProps) {
  const [matrix, setMatrix] = useState<ViewerPermissionsMatrix | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canEdit = hasAdminPerm(user, "users", "edit");

  useEffect(() => {
    let cancelled = false;
    getViewerPermissions()
      .then((data) => {
        if (cancelled) return;
        setMatrix(data ? cloneMatrix(data) : cloneMatrix(DEFAULT_MATRIX));
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Không tải được ma trận quyền người xem.");
      });
    return () => {
      cancelled = true;
    };
  }, [round]);

  const updateCell = useCallback(
    <K extends keyof TierPermissions>(tier: TierKey, key: K, value: TierPermissions[K]) => {
      setMatrix((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          [tier]: {
            ...prev[tier],
            [key]: value,
          },
        };
      });
    },
    [],
  );

  const handleReset = useCallback(() => {
    if (!canEdit || saving) return;
    setMatrix(cloneMatrix(DEFAULT_MATRIX));
    onNotify("ok", "Đã nạp lại giá trị mặc định. Bấm “Lưu ma trận quyền” để áp dụng.");
  }, [canEdit, onNotify, saving]);

  const handleSave = useCallback(async () => {
    if (!canEdit || !matrix || saving) return;
    setSaving(true);
    try {
      const saved = await saveViewerPermissions(matrix);
      setMatrix(cloneMatrix(saved));
      onNotify("ok", "Đã lưu ma trận quyền Thường / VIP / MOD.");
      onRefresh();
    } catch (err) {
      onNotify(
        "err",
        err instanceof AdminApiError ? err.message : "Không lưu được ma trận quyền người xem.",
      );
    } finally {
      setSaving(false);
    }
  }, [canEdit, matrix, onNotify, onRefresh, saving]);

  if (error) {
    return (
      <p className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-300">
        {error}
      </p>
    );
  }

  if (!matrix) {
    return <div className="skeleton h-80 rounded-2xl" />;
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface/80 p-4">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-fg">
            Ma trận quyền lợi độc lập: Thường | VIP | MOD
          </h2>
          <p className="text-xs text-muted">
            Mỗi cột được cấu hình hoàn toàn độc lập — <strong className="text-purple-300">MOD không tự động kế thừa quyền của VIP</strong>.
            Các ô số nhập <code className="rounded bg-canvas px-1 text-[11px] text-fg">0</code> nghĩa là không giới hạn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={handleReset}
                className="rounded-full border border-border bg-canvas px-4 py-2 text-xs font-semibold text-fg transition hover:border-brand/50 disabled:opacity-45"
              >
                Khôi phục mặc định
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="rounded-full bg-brand px-5 py-2 text-xs font-bold text-brand-fg shadow-sm transition hover:brightness-110 disabled:opacity-45"
              >
                {saving ? "Đang lưu…" : "Lưu ma trận quyền"}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface/80">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="border-b border-border bg-canvas/70 text-[11px] uppercase tracking-wider text-muted">
            <tr>
              <th className="w-[42%] px-4 py-3">Quyền / Giới hạn</th>
              {TIERS.map((tier) => (
                <th key={tier.key} className={`w-[19%] px-4 py-3 text-center font-bold ${tier.tone}`}>
                  {tier.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {ROWS.map((row, idx) => {
              const showGroupHeader = idx === 0 || ROWS[idx - 1].group !== row.group;
              return (
                <MatrixRowGroup
                  key={row.key}
                  row={row}
                  showGroupHeader={showGroupHeader}
                  matrix={matrix}
                  canEdit={canEdit && !saving}
                  onUpdate={updateCell}
                />
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function MatrixRowGroup({
  row,
  showGroupHeader,
  matrix,
  canEdit,
  onUpdate,
}: {
  row: PermRow;
  showGroupHeader: boolean;
  matrix: ViewerPermissionsMatrix;
  canEdit: boolean;
  onUpdate: <K extends keyof TierPermissions>(
    tier: TierKey,
    key: K,
    value: TierPermissions[K],
  ) => void;
}) {
  return (
    <>
      {showGroupHeader && (
        <tr className="bg-canvas/45">
          <td
            colSpan={4}
            className="px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-brand"
          >
            {row.group}
          </td>
        </tr>
      )}
      <tr className="transition hover:bg-surface-hover/50">
        <td className="px-4 py-3 align-middle">
          <div className="font-semibold text-fg">{row.label}</div>
          <p className="text-[11px] text-muted">{row.hint}</p>
        </td>
        {TIERS.map((tier) => {
          const val = matrix[tier.key][row.key];
          if (row.kind === "bool") {
            return (
              <td key={tier.key} className="px-4 py-3 text-center align-middle">
                <label className="inline-flex cursor-pointer items-center justify-center p-1">
                  <input
                    type="checkbox"
                    aria-label={`${row.label} — ${tier.label}`}
                    disabled={!canEdit}
                    checked={Boolean(val)}
                    onChange={(e) => onUpdate(tier.key, row.key, e.target.checked)}
                    className="size-4 cursor-pointer rounded border-border accent-brand disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </label>
              </td>
            );
          }

          if (row.kind === "quality") {
            return (
              <td key={tier.key} className="px-4 py-3 text-center align-middle">
                <select
                  aria-label={`${row.label} — ${tier.label}`}
                  disabled={!canEdit}
                  value={String(val)}
                  onChange={(e) =>
                    onUpdate(tier.key, "maxQuality", e.target.value as ViewerQualityCap)
                  }
                  className="rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs font-semibold text-fg outline-none focus:border-brand disabled:opacity-50"
                >
                  <option value="4k">4K (2160p)</option>
                  <option value="1080p">1080p</option>
                  <option value="720p">720p</option>
                </select>
              </td>
            );
          }

          const numVal = typeof val === "number" ? val : 0;
          return (
            <td key={tier.key} className="px-4 py-3 text-center align-middle">
              <div className="inline-flex flex-col items-center gap-0.5">
                <div className="inline-flex items-center gap-1">
                  <input
                    type="number"
                    aria-label={`${row.label} — ${tier.label}`}
                    disabled={!canEdit}
                    min={row.min}
                    max={row.max}
                    value={numVal}
                    onChange={(e) => {
                      const raw = Number.parseInt(e.target.value, 10);
                      const next = Number.isFinite(raw)
                        ? Math.max(row.min, Math.min(row.max, raw))
                        : row.min;
                      onUpdate(tier.key, row.key, next);
                    }}
                    className="w-20 rounded-lg border border-border bg-canvas px-2 py-1 text-center font-mono text-xs text-fg outline-none focus:border-brand disabled:opacity-50"
                  />
                  {row.unit && <span className="text-[10px] text-muted">{row.unit}</span>}
                </div>
                {row.zeroUnlimited && numVal === 0 && (
                  <span className="text-[10px] font-medium text-emerald-400">Không giới hạn</span>
                )}
              </div>
            </td>
          );
        })}
      </tr>
    </>
  );
}
