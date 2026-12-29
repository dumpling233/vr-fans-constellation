"""Daily orchestrator for VR Fans Constellation: crawl snapshots, compute static JSONs, and sync avatars.

Usage:
  python -u scripts/update_fans.py [--db cache/fans_raw.sqlite] [--proxy]
                                   [--concurrency 3] [--max-streamers 0]
                                   [--recompute-only] [--skip-avatars]
                                   [--sync-avatars] [--date YYYY-MM-DD]
                                   [--min-success-rate 0.85]
"""

from __future__ import annotations

import argparse
import asyncio
import base64
import datetime
import io
import json
import os
import sys
import time
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_DIR = SCRIPT_DIR.parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import fans_analytics
from vr_roster import VR_BILIBILI_MIDS, VR_ROSTER, map_group_id

TZ_CN = datetime.timezone(datetime.timedelta(hours=8))
DEFAULT_AVATARS_PATH = REPO_DIR / "streamer_avatars.json"


def _resolve_proxy(use_proxy: bool) -> str | None:
    if not use_proxy:
        return None
    for env_key in ("HTTPS_PROXY", "HTTP_PROXY", "https_proxy", "http_proxy"):
        val = os.environ.get(env_key, "").strip()
        if val:
            return val
    return None


async def sync_streamer_avatars(
    out_path: str | os.PathLike[str] = DEFAULT_AVATARS_PATH,
    use_proxy: bool = False,
    concurrency: int = 6,
) -> dict[str, Any]:
    """Real-time daily Bilibili avatar sync for all VirtuaReal streamers (96x96 JPEG Base64).

    Queries live face URLs via `Master/info` (primary) and `web-interface/card` (fallback) for
    every streamer in `VR_BILIBILI_MIDS`, compares against cached `u[sid]`, and downloads/re-encodes
    only missing or changed avatars as 96x96 RGB JPEG (quality=80) Base64 strings.
    """
    import aiohttp
    from PIL import Image

    out_file = Path(out_path)
    existing_u: dict[str, str] = {}
    existing_b: dict[str, str] = {}
    if out_file.exists():
        try:
            old_obj = json.loads(out_file.read_text(encoding="utf-8"))
            existing_u = dict(old_obj.get("u", {}))
            existing_b = dict(old_obj.get("b", {}))
        except Exception:
            existing_u = {}
            existing_b = {}

    t0 = time.time()
    eff_conc = min(6, max(2, int(concurrency or 6)))
    sem = asyncio.Semaphore(eff_conc)
    proxy_url = _resolve_proxy(use_proxy)
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        ),
        "Referer": "https://www.bilibili.com/",
        "Origin": "https://www.bilibili.com",
    }
    cookie = os.environ.get("BILI_COOKIE", "").strip()
    if cookie:
        headers["Cookie"] = cookie

    lanczos = getattr(Image, "Resampling", Image).LANCZOS

    def encode_face_jpeg(raw_bytes: bytes) -> str:
        im = Image.open(io.BytesIO(raw_bytes))
        if im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info):
            rgba = im.convert("RGBA")
            bg = Image.new("RGB", rgba.size, (255, 255, 255))
            bg.paste(rgba, mask=rgba.split()[3])
            im = bg
        else:
            im = im.convert("RGB")
        w, h = im.size
        side = min(w, h)
        left = (w - side) // 2
        top = (h - side) // 2
        im = im.crop((left, top, left + side, top + side)).resize((96, 96), lanczos)
        buf = io.BytesIO()
        im.save(buf, format="JPEG", quality=80, optimize=True)
        return base64.b64encode(buf.getvalue()).decode("ascii")

    timeout = aiohttp.ClientTimeout(total=15)
    async with aiohttp.ClientSession(timeout=timeout, headers=headers, trust_env=False) as sess:

        async def resolve_and_sync_one(sid: str, mid: int) -> tuple[str, str, str, str]:
            live_face = ""
            # Step 1: check live Bilibili avatar URL (Master/info primary, card fallback)
            endpoints = (
                (f"https://api.live.bilibili.com/live_user/v1/Master/info?uid={mid}", "live"),
                (f"https://api.bilibili.com/x/web-interface/card?mid={mid}", "card"),
            )
            for url, kind in endpoints:
                if live_face:
                    break
                for attempt in range(2):
                    try:
                        async with sem:
                            async with sess.get(url, proxy=proxy_url) as resp:
                                if resp.status != 200:
                                    await asyncio.sleep(0.35 * (attempt + 1))
                                    continue
                                data = await resp.json(content_type=None)
                            await asyncio.sleep(0.06)
                        if isinstance(data, dict) and data.get("code") == 0:
                            if kind == "live":
                                face = ((data.get("data") or {}).get("info") or {}).get("face") or ""
                            else:
                                face = ((data.get("data") or {}).get("card") or {}).get("face") or ""
                            face = str(face).strip()
                            if face:
                                if face.startswith("http://"):
                                    face = "https://" + face[7:]
                                live_face = face
                                break
                    except Exception:
                        await asyncio.sleep(0.35 * (attempt + 1))

            if not live_face:
                # Transient failure: preserve previously cached avatar if present
                if sid in existing_b:
                    return sid, "kept_err", existing_u.get(sid, ""), existing_b[sid]
                return sid, "err_missing", "", ""

            if "noface" in live_face.lower():
                return sid, "noface", "", ""

            # Step 2: if unchanged and already cached, skip image download
            if existing_u.get(sid) == live_face and sid in existing_b and existing_b[sid]:
                return sid, "unchanged", live_face, existing_b[sid]

            # Step 3: new or changed avatar -> download & pack 96x96 RGB JPEG Base64
            for attempt in range(2):
                try:
                    async with sem:
                        async with sess.get(live_face, proxy=proxy_url) as resp:
                            if resp.status != 200:
                                await asyncio.sleep(0.3 * (attempt + 1))
                                continue
                            raw = await resp.read()
                    if len(raw) < 120:
                        continue
                    b64 = encode_face_jpeg(raw)
                    return sid, "updated", live_face, b64
                except Exception:
                    await asyncio.sleep(0.3 * (attempt + 1))

            # Download failed -> fallback to cached if available
            if sid in existing_b:
                return sid, "kept_err", existing_u.get(sid, ""), existing_b[sid]
            return sid, "err_dl", "", ""

        results = await asyncio.gather(
            *(resolve_and_sync_one(sid, mid) for sid, mid in VR_BILIBILI_MIDS.items())
        )

    new_u: dict[str, str] = {}
    new_b: dict[str, str] = {}
    cnt_updated = 0
    cnt_unchanged = 0
    cnt_noface = 0
    cnt_kept_err = 0
    cnt_failed = 0

    for sid, status, url, b64 in results:
        if status == "updated":
            cnt_updated += 1
            new_u[sid] = url
            new_b[sid] = b64
        elif status == "unchanged":
            cnt_unchanged += 1
            new_u[sid] = url
            new_b[sid] = b64
        elif status == "noface":
            cnt_noface += 1
        elif status == "kept_err":
            cnt_kept_err += 1
            if url:
                new_u[sid] = url
            new_b[sid] = b64
        else:
            cnt_failed += 1

    dt = round(time.time() - t0, 2)
    print(
        f"[BILI_AVATAR] Checked={len(VR_BILIBILI_MIDS)} | updated={cnt_updated} | "
        f"unchanged={cnt_unchanged} | noface={cnt_noface} | kept_cached_err={cnt_kept_err} | "
        f"failed={cnt_failed} | total={len(new_b)} ({dt:.1f}s)",
        flush=True,
    )

    written = False
    if out_file.exists() and not new_b and existing_b:
        print(
            f"[BILI_AVATAR] Preserving existing {out_file.name} ({len(existing_b)} streamers) due to empty live sync.",
            flush=True,
        )
    elif out_file.exists() and new_b == existing_b and new_u == existing_u:
        print(
            f"[BILI_AVATAR] No avatar changes detected; kept existing {out_file.name} ({len(new_b)} streamers).",
            flush=True,
        )
    else:
        # Write 1 entry per line in sorted order so daily git diffs remain minimal
        out_file.parent.mkdir(parents=True, exist_ok=True)
        ts = datetime.datetime.now(TZ_CN).strftime("%Y-%m-%d %H:%M UTC+8")
        sorted_keys = sorted(new_b.keys())
        tmp_file = out_file.with_suffix(out_file.suffix + ".tmp")
        with open(tmp_file, "w", encoding="utf-8", newline="\n") as f:
            f.write(
                f'{{"v":1,"updated_at":{json.dumps(ts, ensure_ascii=False)},"count":{len(sorted_keys)},"u":{{\n'
            )
            u_keys = [k for k in sorted_keys if k in new_u]
            for idx, k in enumerate(u_keys):
                comma = "," if idx + 1 < len(u_keys) else ""
                f.write(f"{json.dumps(k, ensure_ascii=False)}:{json.dumps(new_u[k], ensure_ascii=False)}{comma}\n")
            f.write('},"b":{\n')
            for idx, k in enumerate(sorted_keys):
                comma = "," if idx + 1 < len(sorted_keys) else ""
                f.write(f"{json.dumps(k, ensure_ascii=False)}:{json.dumps(new_b[k], ensure_ascii=False)}{comma}\n")
            f.write("}}\n")
        os.replace(tmp_file, out_file)
        written = True
        print(
            f"[OUT] Wrote {out_file.name} ({out_file.stat().st_size:,} B, {len(sorted_keys)} streamers)",
            flush=True,
        )

    return {
        "checked": len(VR_BILIBILI_MIDS),
        "updated": cnt_updated,
        "unchanged": cnt_unchanged,
        "noface": cnt_noface,
        "kept_cached_err": cnt_kept_err,
        "failed": cnt_failed,
        "total": len(new_b) if (new_b or not existing_b) else len(existing_b),
        "written": written,
        "elapsed_s": dt,
    }


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Daily VR Fans Constellation collector, analytics, and Bilibili avatar sync pipeline."
    )
    parser.add_argument(
        "--db",
        default=str(REPO_DIR / "cache" / "fans_raw.sqlite"),
        help="Path to raw SQLite snapshot database (default: cache/fans_raw.sqlite)",
    )
    parser.add_argument(
        "--out-dir",
        default=str(REPO_DIR / "fans_data"),
        help="Output directory for static JSON files (default: fans_data)",
    )
    parser.add_argument(
        "--avatars-out",
        default=str(DEFAULT_AVATARS_PATH),
        help="Output path for Bilibili streamer avatars JSON (default: streamer_avatars.json)",
    )
    parser.add_argument(
        "--proxy",
        action="store_true",
        help="Enable HTTP/HTTPS proxy from environment variables when querying Bilibili API",
    )
    parser.add_argument(
        "--concurrency",
        type=int,
        default=3,
        help="Async concurrency for Bilibili fans-medal requests (default: 3)",
    )
    parser.add_argument(
        "--avatar-concurrency",
        type=int,
        default=6,
        help="Async concurrency for Bilibili avatar sync requests (default: 6)",
    )
    parser.add_argument(
        "--max-streamers",
        type=int,
        default=0,
        help="Limit number of streamers to crawl (0 = all VR streamers)",
    )
    parser.add_argument(
        "--recompute-only",
        action="store_true",
        help="Skip live crawl and only recompute fans_data/ from existing SQLite database",
    )
    parser.add_argument(
        "--skip-avatars",
        action="store_true",
        help="Skip daily Bilibili streamer avatar sync",
    )
    parser.add_argument(
        "--sync-avatars",
        action="store_true",
        help="Force Bilibili streamer avatar sync even when --recompute-only is set",
    )
    parser.add_argument(
        "--date",
        default=None,
        help="Snapshot date YYYY-MM-DD (default: today in UTC+8 Beijing time)",
    )
    parser.add_argument(
        "--refresh-target",
        default="",
        help=(
            "Force re-crawl today for specific generation/group/name/ruid tokens "
            "(comma-separated, e.g. '29期' or '2060951902,2104338047'), leaving other "
            "streamers' snapshots intact in SQLite"
        ),
    )
    parser.add_argument(
        "--force-refresh",
        action="store_true",
        help="Re-crawl targets even if already marked success for --date",
    )
    parser.add_argument(
        "--min-success-rate",
        type=float,
        default=0.85,
        help="Quality gate threshold for live collection (default: 0.85); refuses to overwrite fans_data/ if below",
    )
    return parser.parse_args(argv)


def _resolve_path(raw: str) -> Path:
    p = Path(raw)
    if p.is_absolute():
        return p
    return (REPO_DIR / p).resolve()


def resolve_refresh_targets(raw_spec: str) -> list[int]:
    """Resolve comma-separated gen/group/name/ruid tokens into deduplicated Bilibili ruids."""
    cleaned = (raw_spec or "").replace("，", ",").replace(";", ",").strip()
    if not cleaned:
        return []

    tokens = [t.strip() for t in cleaned.split(",") if t.strip()]
    resolved: list[int] = []
    seen: set[int] = set()

    def _add(ruid_val: int) -> None:
        if ruid_val not in seen:
            seen.add(ruid_val)
            resolved.append(ruid_val)

    for tok in tokens:
        tok_low = tok.lower()
        matched_any = False

        # 1. Exact numeric Bilibili UID (if >= 5 digits so '29' stays a group id, not UID 29)
        if tok.isdigit() and len(tok) >= 5:
            _add(int(tok))
            matched_any = True
            continue

        # 2. Match against VR_ROSTER by gen, group_id, short id, or en name
        for entry in VR_ROSTER:
            sid = entry["id"]
            ruid = VR_BILIBILI_MIDS.get(sid)
            if not ruid:
                continue
            gen = str(entry.get("gen", "")).strip()
            branch = str(entry.get("branch", "VRP")).strip()
            gid = map_group_id(gen, branch)
            en = str(entry.get("en", "")).strip()
            if (
                tok == sid
                or tok_low == sid.lower()
                or (en and tok_low == en.lower())
                or tok == gen
                or tok_low == gen.lower()
                or tok_low == gid.lower()
            ):
                _add(int(ruid))
                matched_any = True

        if not matched_any:
            raise ValueError(f"Unrecognized --refresh-target token: '{tok}'")

    return resolved


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    db_path = _resolve_path(args.db)
    out_dir = _resolve_path(args.out_dir)
    avatars_out = _resolve_path(args.avatars_out)

    snapshot_date = args.date or datetime.datetime.now(TZ_CN).strftime("%Y-%m-%d")
    try:
        datetime.date.fromisoformat(snapshot_date)
    except ValueError as exc:
        print(f"[ERROR] Invalid --date '{snapshot_date}' (expected YYYY-MM-DD): {exc}", file=sys.stderr)
        return 1

    t0 = time.perf_counter()

    if not args.recompute_only:
        import fans_collector

        ruids_filter: list[int] | None = None
        force_refresh = bool(args.force_refresh)
        if args.refresh_target.strip():
            try:
                ruids_filter = resolve_refresh_targets(args.refresh_target)
            except ValueError as exc:
                print(f"[ERROR] {exc}", file=sys.stderr)
                return 1
            force_refresh = True
            print(
                f"[1/3] Targeted force-refresh for '{args.refresh_target}' -> "
                f"{len(ruids_filter)} streamer(s): {ruids_filter}"
            )

        print(
            f"[1/3] Collecting daily Bilibili fans snapshot for {snapshot_date} "
            f"(db={db_path}, concurrency={args.concurrency}, proxy={args.proxy}, "
            f"max_streamers={args.max_streamers}, force_refresh={force_refresh})..."
        )
        summary = asyncio.run(
            fans_collector.collect_daily_snapshot(
                db_path=str(db_path),
                snapshot_date=snapshot_date,
                use_proxy=args.proxy,
                concurrency=max(1, int(args.concurrency)),
                max_streamers=max(0, int(args.max_streamers)),
                ruids_filter=ruids_filter,
                force_refresh=force_refresh,
            )
        )
        print(f"[1/3] Collection summary: {json.dumps(summary, ensure_ascii=False)}")

        total = int(summary.get("total", 0))
        success = int(summary.get("success", 0))
        skipped = int(summary.get("skipped", 0))
        failed = int(summary.get("failed", 0))
        if "completed" in summary:
            effective_ok = int(summary["completed"])
        else:
            effective_ok = min(total, success + skipped) if total > 0 else 0
            if total > 0 and failed >= 0 and (total - failed) < effective_ok:
                effective_ok = total - failed
        success_rate = (effective_ok / total) if total > 0 else 0.0

        print(
            f"[Gate] Effective success rate: {effective_ok}/{total} = {success_rate:.2%} "
            f"(threshold: {args.min_success_rate:.2%})"
        )
        if total == 0 or success_rate < args.min_success_rate:
            print(
                f"[ABORT] Quality gate FAILED ({success_rate:.2%} < {args.min_success_rate:.2%}). "
                f"Refusing to overwrite {out_dir}. Existing static data preserved.",
                file=sys.stderr,
            )
            return 2
    else:
        print(f"[1/3] --recompute-only set; skipping live collection (db={db_path}).")
        if not db_path.exists():
            print(f"[ERROR] SQLite database not found for recompute: {db_path}", file=sys.stderr)
            return 1

    print(f"[2/3] Computing constellation graphs, 5x5 medal matrices, and trends -> {out_dir} ...")
    export_summary = fans_analytics.export_all_fans_data(db_path, out_dir=out_dir)

    all_g = export_summary["graphs"].get("all_all", {})
    core_g = export_summary["graphs"].get("all_core", {})
    guard_g = export_summary["graphs"].get("all_guard", {})
    print(
        f"[2/3] Export complete in {export_summary['elapsed_s']}s: "
        f"latest={export_summary['latest_date']}, days={export_summary['actual_days']}, "
        f"streamers={export_summary['streamers']}, unique_window_computes={export_summary['unique_window_computes']} | "
        f"all_all={all_g} | all_core={core_g} | all_guard={guard_g}"
    )

    run_avatars = (not args.skip_avatars) and (not args.recompute_only or args.sync_avatars)
    if run_avatars:
        print(
            f"[3/3] Syncing Bilibili streamer avatars -> {avatars_out} "
            f"(concurrency={args.avatar_concurrency}, proxy={args.proxy})..."
        )
        try:
            avatar_summary = asyncio.run(
                sync_streamer_avatars(
                    out_path=avatars_out,
                    use_proxy=args.proxy,
                    concurrency=max(2, int(args.avatar_concurrency)),
                )
            )
            print(f"[3/3] Avatar sync summary: {json.dumps(avatar_summary, ensure_ascii=False)}")
        except Exception as exc:
            print(
                f"[WARN] Avatar sync failed ({exc}); preserving existing {avatars_out.name}.",
                file=sys.stderr,
            )
    elif args.skip_avatars:
        print("[3/3] --skip-avatars set; skipping Bilibili streamer avatar sync.")
    else:
        print("[3/3] --recompute-only set; skipping avatar sync (pass --sync-avatars to force).")

    total_elapsed = round(time.perf_counter() - t0, 2)
    print(f"[DONE] Pipeline finished in {total_elapsed}s.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
