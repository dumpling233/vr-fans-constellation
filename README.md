# VirtuaReal B站粉丝团关联星图与勋章重合看板（VR Fans Constellation）

基于 B 站直播全员 **108 位 VirtuaReal 主播**每日亮牌粉丝团公开快照构建的零依赖纯静态交互看板，涵盖 **2D 全景关系星图**、**5×5 分等级勋章重合矩阵**、**粉丝团活跃榜与多日趋势** 以及 **纯前端 2× Retina PNG 一键导出**，支持每日全自动滚动更新。

- **在线看板**：https://dumpling233.github.io/vr-fans-constellation/
- **姊妹看板**：[vr信吧热度看板（VR-DHI / VR-UAI）](https://dumpling233.github.io/vr-tieba-dashboard/)

## 核心模块与算法

- **全景关系星图（`#graph`）**：2D 力导向拓扑星图，支持 `7d / 30d / 90d / all` 滚动窗口与 `全量 / 1–10级 / 11–20级 / 21+核心 / 大航海` 5 档独立子图切换，含主播头像节点、密度滑杆、搜索定位与右侧锚点深度解析面板。
- **5×5 分等级勋章重合矩阵（`#matrix`）**：按主播双方粉丝牌等级划分为 `1–10 / 11–20 / 21–30 / 31–40 / 41+` 共 25 格，支持按 **贝叶斯平滑倍率（Lift）**、**超额占比（Δpp）**、**绝对重合人数** 切换对比，点击任意单元格查看 Top 5 关联主播明细与 2× 高清 PNG 战报导出。
- **活跃榜与多日趋势（`#trends`）**：展示各主播亮牌数、大航海、核心粉与跨房率排行，以及最长 90 天滚动趋势曲线。
- **去噪统计引擎（`#method`）**：采用 **自适应 k-分箱（Adaptive k-binning）** + **Leave-one-out 去污染基线** 消除“多推大箱推”带来的虚假相关性，并结合 **贝叶斯平滑倍率（m=5）**、**Gamma-Poisson 95% 置信下界（m₀=2）** 与 **有符号 Dunning G 检验** 过滤小样本噪音。

## 静态数据产物与隐私保护

- `fans_data/manifest.json`：主播元信息、分组配色、窗口与最新采集时间索引。
- `fans_data/graphs/{window}_{tier}.json`：4 窗口 × 5 分层共 20 份独立子图拓扑 JSON。
- `fans_data/matrices/{window}/{ruid}.json`：每位主播在各滚动窗口下的 5×5 勋章重合矩阵 JSON。
- `fans_data/trends.json`：最长 90 天每日亮牌、大航海、核心粉与等级分布趋势。
- `streamer_avatars.json`：每日增量同步打包的 108 位 VR 主播 96×96 JPEG Base64 头像缓存（零外链跨域，支持 Canvas 直接导出 PNG）。
- **隐私硬约束**：原始观众 B 站 UID 在内存中即刻经 `HMAC-SHA256` 不可逆脱敏为 64 位整数，观众用户名永不落盘；原始快照 SQLite 仅保存在私有 GitHub Actions Cache（`cache/fans_raw.sqlite.gz`）中，公开仓库仅提交主播级宏观统计 JSON。

## 自动滚动更新与本地运行

- **GitHub Actions**（`.github/workflows/update_fans.yml`）：每日北京时间 `04:05`（`20:05 UTC`）自动采集当日亮牌快照、重算滚动窗口关联数据并增量同步主播头像，仅提交推送 `fans_data/` 与 `streamer_avatars.json`；亦可在 **Actions → Update VR Fans Constellation Data → Run workflow** 手动触发。
- **本地备用更新**：

```powershell
# 使用虚拟环境执行采集、重算、同步头像并推送
.\scripts\local_update_fans.ps1

# 仅本地重算并跳过推送
.\scripts\local_update_fans.ps1 -RecomputeOnly -NoPush
```
