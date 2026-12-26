// Pure Client-Side 2x Retina HTML5 Canvas PNG Exporter (zero CORS taint via Base64 avatars)
window.VRPng = (function () {
  const WATERMARK_URL = 'dumpling233.github.io/vr-fans-constellation';
  const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
  const MONO = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  const PAL_LIGHT = {
    bg: '#f6f7fb',
    card: '#ffffff',
    subtle: '#eef2f6',
    border: '#dbe3ee',
    fg: '#0f172a',
    muted: '#64748b',
    c1: '#2563eb',
    c2: '#0891b2',
    c3: '#7c3aed',
    c4: '#d97706',
    c5: '#059669',
    c6: '#e11d48',
    gold: '#d97706',
  };
  const PAL_DARK = {
    bg: '#0b1120',
    card: '#111827',
    subtle: '#1e293b',
    border: '#273449',
    fg: '#f1f5f9',
    muted: '#94a3b8',
    c1: '#60a5fa',
    c2: '#22d3ee',
    c3: '#a78bfa',
    c4: '#fbbf24',
    c5: '#34d399',
    c6: '#fb7185',
    gold: '#fbbf24',
  };

  function getPal() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? PAL_DARK : PAL_LIGHT;
  }

  function createCanvas(w, h) {
    const scale = 2;
    const c = document.createElement('canvas');
    c.width = Math.round(w * scale);
    c.height = Math.round(h * scale);
    const ctx = c.getContext('2d');
    ctx.scale(scale, scale);
    return { c, ctx };
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function fillRoundRect(ctx, x, y, w, h, r, fill, stroke, lw = 1) {
    roundRect(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }

  function truncText(ctx, text, maxW) {
    const s = String(text || '');
    if (ctx.measureText(s).width <= maxW) return s;
    let out = s;
    while (out.length > 1 && ctx.measureText(out + '…').width > maxW) {
      out = out.slice(0, -1);
    }
    return out + '…';
  }

  function loadImg(dataUrl) {
    return new Promise(resolve => {
      if (!dataUrl) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });
  }

  async function drawCircleAvatar(ctx, cx, cy, r, dataUrl, fallbackText, fallbackColor, ringColor) {
    const img = await loadImg(dataUrl);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    if (img) {
      ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
    } else {
      ctx.fillStyle = fallbackColor || '#0d9488';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${Math.max(10, Math.round(r * 0.9))}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((String(fallbackText || '?')[0] || '?').toUpperCase(), cx, cy + 1);
    }
    ctx.restore();
    if (ringColor) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  }

  function formatFooterDateSpan(meta) {
    const manifest = (window.VRApp && window.VRApp.state && window.VRApp.state.MANIFEST) || {};
    const m = meta || {};
    if (Array.isArray(m.date_range) && m.date_range.length === 2 && m.date_range[0]) {
      const d0 = m.date_range[0];
      const d1 = m.date_range[1] || d0;
      return d0 === d1 ? d0 : `${d0} ~ ${d1}`;
    }
    return m.latest_date || manifest.latest_date || m.win_label || '每日滚动更新';
  }

  function drawFooter(ctx, W, H, pal, meta) {
    const span = formatFooterDateSpan(meta);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `500 11px ${FONT}`;
    ctx.fillStyle = pal.muted;
    ctx.fillText(`VirtuaReal B站粉丝团关联星图 (${span})`, 24, H - 20);
    ctx.textAlign = 'right';
    ctx.font = `600 11px ${MONO}`;
    ctx.fillStyle = pal.c1;
    ctx.fillText(WATERMARK_URL, W - 24, H - 20);
  }

  function openModal(title, filename, canvas) {
    const url = canvas.toDataURL('image/png');
    document.getElementById('png-modal-title').textContent = title;
    document.getElementById('png-preview-img').src = url;
    const dl = document.getElementById('png-download-link');
    dl.href = url;
    dl.download = filename;
    document.getElementById('png-modal-backdrop').classList.remove('hidden');
  }

  // 1. 2x Retina Force-Directed Constellation Graph Snapshot PNG
  function exportRawCanvas(title, filename, srcCanvas, meta) {
    const pal = getPal();
    const W = 860, H = 600;
    const { c, ctx } = createCanvas(W, H);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `800 19px ${FONT}`;
    ctx.fillStyle = pal.fg;
    ctx.fillText(`✨ VirtuaReal · ${title}`, 24, 34);
    fillRoundRect(ctx, 20, 58, W - 40, H - 102, 12, pal.card, pal.border);
    if (srcCanvas && srcCanvas.width && srcCanvas.height) {
      const boxW = W - 52, boxH = H - 114;
      const ratio = Math.min(boxW / srcCanvas.width, boxH / srcCanvas.height);
      const dw = srcCanvas.width * ratio, dh = srcCanvas.height * ratio;
      ctx.drawImage(srcCanvas, 26 + (boxW - dw) / 2, 64 + (boxH - dh) / 2, dw, dh);
    }
    drawFooter(ctx, W, H, pal, meta);
    openModal(title, filename, c);
  }

  // 2. Editorial 5x5 Medal Level Overlap Matrix 2x Retina Poster PNG
  async function exportFansMatrix(streamerMeta, matrixData, sortMode, manifest, extraMeta) {
    const A = window.VRApp || {};
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const BIN_LABELS = ['1-10 级', '11-20 级', '21-30 级', '31-40 级', '41+ 级'];
    const BIN_DOTS = ['#7aa2c8', '#e56b82', '#38a3d1', '#4c6ef5', '#8b5cf6'];
    const WIN_LABELS = { '7d': '近7天', '30d': '近30天', '90d': '近90天', 'all': '全量累计' };
    const WIN_HERO_DESC = { '7d': '滚动7天观察', '30d': '滚动30天观察', '90d': '滚动90天观察', 'all': '全量累计观察' };
    const MODE_META = {
      lift: { key: 'top_by_lift', title: '贝叶斯平滑倍率（去偏置浓度）' },
      delta_pp: { key: 'top_by_delta_pp', title: '高出基准的百分点' },
      overlap: { key: 'top_by_overlap', title: '实际重合人数' },
    };
    const mm = MODE_META[sortMode] || MODE_META.lift;

    const streamersMap = new Map(((manifest && manifest.streamers) || []).map(s => [Number(s.ruid), s]));
    const name = (streamerMeta && streamerMeta.name) || (matrixData && matrixData.name) || String((matrixData && matrixData.ruid) || '');
    const gen = (streamerMeta && streamerMeta.gen) || '';
    const medalName = (streamerMeta && streamerMeta.medal_name) || '';
    const win = (matrixData && matrixData.window) || '30d';
    const winLbl = WIN_LABELS[win] || win;
    const winDesc = WIN_HERO_DESC[win] || winLbl;
    const actualDays = (matrixData && matrixData.actual_days) || (manifest && manifest.actual_days) || 1;
    const latestDate = (manifest && manifest.latest_date) || '';
    const rowTotals = (matrixData && matrixData.row_totals) || [0, 0, 0, 0, 0];
    const rowSum = rowTotals.reduce((acc, v) => acc + (Number(v) || 0), 0);
    const totalLit = (extraMeta && Number(extraMeta.lit_users)) || rowSum;
    const crossUsers = extraMeta && extraMeta.cross_users != null ? Number(extraMeta.cross_users)
      : (streamerMeta && streamerMeta.cross_users != null ? Number(streamerMeta.cross_users) : null);
    const crossRatio = extraMeta && extraMeta.cross_ratio != null ? Number(extraMeta.cross_ratio)
      : (streamerMeta && streamerMeta.cross_ratio != null ? Number(streamerMeta.cross_ratio) : null);
    const streamerCount = (extraMeta && Number(extraMeta.streamer_count))
      || (manifest && manifest.streamers && manifest.streamers.length)
      || 108;
    const rawRange = (extraMeta && Array.isArray(extraMeta.date_range) && extraMeta.date_range.length === 2)
      ? extraMeta.date_range
      : [latestDate, latestDate];
    const fmtDot = s => String(s || '').replace(/-/g, '.');
    const d0 = fmtDot(rawRange[0]);
    const d1 = fmtDot(rawRange[1] || rawRange[0]);
    const dateRangeTxt = d0 && d1 ? `${d0} — ${d1}` : (d0 || winLbl);
    const cells = (matrixData && matrixData.cells) || {};

    let maxOv = 1;
    for (let r = 0; r < 5; r++) {
      for (let col = 0; col < 5; col++) {
        const cell = cells[`${r}_${col}`];
        const arr = (cell && cell[mm.key]) || [];
        if (arr[0] && arr[0].overlap > maxOv) maxOv = arr[0].overlap;
      }
    }

    const theme = isDark ? {
      bg: '#0f172a',
      hdrTile: '#1e293b',
      emptyTile: '#162033',
      border: '#253349',
      fg: '#f1f5f9',
      muted: '#94a3b8',
      cellMuted: '#94a3b8',
      cellVal: '#5eead4',
      cellValSubtle: '#7dd3c8',
      accentBar: '#14b8a6',
      subEqBg: '#162033',
      noteFg: '#cbd5e1',
      linkFg: '#2dd4bf',
    } : {
      bg: '#ffffff',
      hdrTile: '#f1f5f9',
      emptyTile: '#f8fafc',
      border: '#e2e8f0',
      fg: '#0f172a',
      muted: '#64748b',
      cellMuted: '#4b646c',
      cellVal: '#0c5860',
      cellValSubtle: '#526b73',
      accentBar: '#0d9488',
      subEqBg: '#f8fafc',
      noteFg: '#334155',
      linkFg: '#0d9488',
    };

    const W = 1040, H = 884;
    const { c, ctx } = createCanvas(W, H);
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, W, H);

    // 1) Editorial Dark Slate-Teal Hero Banner (#102630 -> #193b47 -> #1e4854)
    const heroH = 118;
    const heroGrad = ctx.createLinearGradient(0, 0, W, heroH);
    heroGrad.addColorStop(0, '#102630');
    heroGrad.addColorStop(0.58, '#193b47');
    heroGrad.addColorStop(1, '#1e4854');
    ctx.fillStyle = heroGrad;
    ctx.fillRect(0, 0, W, heroH);

    // 68px circular Bilibili avatar with crisp white border
    const avDataUrl = A.getStreamerAvatarDataUrl ? A.getStreamerAvatarDataUrl(name) : '';
    const fallbackCol = A.hashColor ? A.hashColor(name) : '#0d9488';
    await drawCircleAvatar(ctx, 68, 59, 34, avDataUrl, name, fallbackCol, 'rgba(255, 255, 255, 0.88)');

    // Hero left text
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `500 12.5px ${FONT}`;
    ctx.fillStyle = '#84cdd2';
    const eyebrowExtras = [gen, medalName ? `牌子「${medalName}」` : ''].filter(Boolean).join(' · ');
    const eyebrowTxt = `VirtuaReal ${streamerCount} 位主播  /  ${winDesc} · 已累计 ${actualDays} 天` + (eyebrowExtras ? `  ·  ${eyebrowExtras}` : '');
    ctx.fillText(truncText(ctx, eyebrowTxt, 560), 118, 37);

    ctx.font = `800 24px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(truncText(ctx, `${name} · 勋章等级与粉丝重合`, 560), 118, 72);

    // Hero right date range & stats
    ctx.textAlign = 'right';
    ctx.font = `700 17.5px ${MONO}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(dateRangeTxt, W - 34, 42);

    ctx.font = `500 13.5px ${FONT}`;
    ctx.fillStyle = 'rgba(206, 233, 238, 0.92)';
    const statsTxt = (crossUsers != null && crossRatio != null)
      ? `本直播间 ${totalLit.toLocaleString()} 人   跨直播间 ${crossUsers.toLocaleString()} 人（${(crossRatio * 100).toFixed(1)}%）`
      : `本直播间 ${totalLit.toLocaleString()} 人   窗口 ${winLbl}`;
    ctx.fillText(statsTxt, W - 34, 74);

    // 2) Teal Accent Bar Section Header
    fillRoundRect(ctx, 30, 136, 4.5, 20, 2, theme.accentBar);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `800 17px ${FONT}`;
    ctx.fillStyle = theme.fg;
    ctx.fillText(mm.title, 44, 146.5);

    ctx.textAlign = 'right';
    ctx.font = `500 11.5px ${FONT}`;
    ctx.fillStyle = theme.muted;
    ctx.fillText('单元格展示 Top 1 关联主播 · 自适应 k 分箱 + Leave-one-out 去偏置', W - 30, 146.5);

    // 3) Spacious 5x5 Rounded-Tile Mint-Teal Heatmap Grid
    const gridX = 30, gridY = 172, gridW = W - 60;
    const gap = 9;
    const rowHdrW = 148;
    const colHdrH = 42;
    const cellW = (gridW - rowHdrW - gap * 5) / 5;
    const cellH = 86;

    // Corner axis header
    fillRoundRect(ctx, gridX, gridY, rowHdrW, colHdrH, 8, theme.hdrTile);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 12.5px ${FONT}`;
    ctx.fillStyle = theme.fg;
    ctx.fillText('本直播间 ↓  对方 →', gridX + rowHdrW / 2, gridY + colHdrH / 2 + 0.5);

    // Column headers with colored level dots
    for (let col = 0; col < 5; col++) {
      const cx = gridX + rowHdrW + gap + col * (cellW + gap);
      fillRoundRect(ctx, cx, gridY, cellW, colHdrH, 8, theme.hdrTile);
      ctx.font = `700 13px ${FONT}`;
      const lbl = BIN_LABELS[col];
      const tw = ctx.measureText(lbl).width;
      const dotR = 4.5;
      const totalW = dotR * 2 + 6 + tw;
      const sx = cx + (cellW - totalW) / 2;
      ctx.beginPath();
      ctx.arc(sx + dotR, gridY + colHdrH / 2, dotR, 0, Math.PI * 2);
      ctx.fillStyle = BIN_DOTS[col];
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = theme.fg;
      ctx.fillText(lbl, sx + dotR * 2 + 6, gridY + colHdrH / 2 + 0.5);
    }

    // 5 Rows x 5 Cols
    for (let r = 0; r < 5; r++) {
      const ry = gridY + colHdrH + gap + r * (cellH + gap);
      const rTot = Number(rowTotals[r]) || 0;

      // Row header tile
      fillRoundRect(ctx, gridX, ry, rowHdrW, cellH, 8, theme.hdrTile);
      ctx.font = `700 13.5px ${FONT}`;
      const rLbl = BIN_LABELS[r];
      const rTw = ctx.measureText(rLbl).width;
      const rDotR = 4.5;
      const rTotW = rDotR * 2 + 6 + rTw;
      const rSx = gridX + (rowHdrW - rTotW) / 2;
      ctx.beginPath();
      ctx.arc(rSx + rDotR, ry + 32, rDotR, 0, Math.PI * 2);
      ctx.fillStyle = BIN_DOTS[r];
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = theme.fg;
      ctx.fillText(rLbl, rSx + rDotR * 2 + 6, ry + 32.5);

      ctx.textAlign = 'center';
      ctx.font = `500 12px ${MONO}`;
      ctx.fillStyle = theme.muted;
      ctx.fillText(`${rTot.toLocaleString()} 人`, gridX + rowHdrW / 2, ry + 57);

      for (let col = 0; col < 5; col++) {
        const cx = gridX + rowHdrW + gap + col * (cellW + gap);
        const cell = cells[`${r}_${col}`];
        const list = (cell && cell[mm.key]) || [];
        const top = list[0];

        if (!top) {
          fillRoundRect(ctx, cx, ry, cellW, cellH, 10, theme.emptyTile, theme.border, 0.8);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `500 14px ${MONO}`;
          ctx.fillStyle = theme.muted;
          ctx.fillText('—', cx + cellW / 2, ry + cellH / 2);
          continue;
        }

        const tMeta = streamersMap.get(Number(top.ruid));
        const tName = top.name || (tMeta && tMeta.name) || String(top.ruid);
        const ovNum = Number(top.overlap) || 0;
        const lfNum = Number(top.lift_smooth) || 0;
        const dpNum = Number(top.delta_pp) || 0;

        let intensity = 0;
        let isSubtle = false;
        if (sortMode === 'delta_pp') {
          intensity = Math.min(1, Math.pow(Math.max(0, dpNum) / 18, 0.65));
          isSubtle = dpNum < 1.0;
        } else if (sortMode === 'overlap') {
          intensity = Math.min(1, Math.sqrt(Math.max(0, ovNum) / Math.max(maxOv, 1)));
          isSubtle = ovNum < 10;
        } else {
          intensity = Math.min(1, Math.max(0, Math.log(Math.max(1, lfNum)) / Math.log(5.5)));
          isSubtle = lfNum < 1.35;
        }

        const tileFill = isDark
          ? `rgba(20, 184, 166, ${(0.06 + 0.34 * intensity).toFixed(2)})`
          : `rgba(13, 148, 136, ${(0.04 + 0.36 * intensity).toFixed(2)})`;
        const tileStroke = isDark
          ? `rgba(45, 212, 191, ${(0.12 + 0.28 * intensity).toFixed(2)})`
          : `rgba(13, 148, 136, ${(0.08 + 0.22 * intensity).toFixed(2)})`;
        fillRoundRect(ctx, cx, ry, cellW, cellH, 10, tileFill, tileStroke, 1);

        // Line 1: Centered 28px Bilibili avatar + bold short name
        ctx.font = `700 13.5px ${FONT}`;
        const dispName = truncText(ctx, tName, cellW - 46);
        const nameW = ctx.measureText(dispName).width;
        const avR = 14;
        const line1W = avR * 2 + 7 + nameW;
        const l1X = cx + (cellW - line1W) / 2;
        const tAvUrl = A.getStreamerAvatarDataUrl ? A.getStreamerAvatarDataUrl(tName) : '';
        const tFbCol = A.hashColor ? A.hashColor(tName) : '#0d9488';
        await drawCircleAvatar(ctx, l1X + avR, ry + 30, avR, tAvUrl, tName, tFbCol, null);

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `700 13.5px ${FONT}`;
        ctx.fillStyle = theme.fg;
        ctx.fillText(dispName, l1X + avR * 2 + 7, ry + 30.5);

        // Line 2: Centered muted count + bold primary value
        let leftTxt = '', rightTxt = '', leftBold = false;
        const dpFmt = `${dpNum >= 0 ? '+' : ''}${dpNum.toFixed(2)}`;
        if (sortMode === 'delta_pp') {
          leftTxt = `${ovNum.toLocaleString()} 人`;
          rightTxt = dpFmt;
        } else if (sortMode === 'overlap') {
          leftTxt = `${ovNum.toLocaleString()} 人`;
          rightTxt = `(${lfNum.toFixed(2)}×)`;
          leftBold = true;
        } else {
          leftTxt = `${ovNum.toLocaleString()} 人`;
          rightTxt = `${lfNum.toFixed(2)}×`;
        }

        const valCol = isSubtle ? theme.cellValSubtle : theme.cellVal;
        const leftFont = leftBold ? `800 12.5px ${MONO}` : `500 12px ${MONO}`;
        const rightFont = leftBold ? `500 11.5px ${MONO}` : `800 13px ${MONO}`;
        ctx.font = leftFont;
        const lw = ctx.measureText(leftTxt).width;
        ctx.font = rightFont;
        const rw = ctx.measureText(rightTxt).width;
        const l2X = cx + (cellW - (lw + 6 + rw)) / 2;

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = leftFont;
        ctx.fillStyle = leftBold ? valCol : theme.cellMuted;
        ctx.fillText(leftTxt, l2X, ry + 61);

        ctx.font = rightFont;
        ctx.fillStyle = leftBold ? theme.cellMuted : valCol;
        ctx.fillText(rightTxt, l2X + lw + 6, ry + 61);
      }
    }

    // 4) Editorial Visual Fraction Formula Footer
    ctx.beginPath();
    ctx.moveTo(30, 706);
    ctx.lineTo(W - 30, 706);
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `500 10.5px ${FONT}`;
    ctx.fillStyle = theme.muted;
    ctx.fillText(
      `将 ${streamerCount} 个直播间亮牌账号去重，按账号在本直播间外出现的房间数 k 自适应分箱（0, 1, 2, 3, 4-5, 6-9, 10-15, 16+，稀少高箱向左合并），并以 Leave-one-out 剔除本房计算无污染基准率：`,
      30, 725, W - 60
    );

    // Visual Fraction Equation 1 (measured and horizontally centered)
    const eqY = 768;
    const f1Num = '本行属于第 b 箱人数';
    const f1Den = '本直播间该行总人数';
    const f2Num = '第 b 箱中剔除本房后属对方该档人数';
    const f2Den = '第 b 箱剔除本房总人数';
    const preTxt = '基准率 E =';
    const postTxt = '，期望重合 μ = n × E';

    ctx.font = `700 13.5px ${FONT}`;
    const preW = ctx.measureText(preTxt).width;
    const postW = ctx.measureText(postTxt).width;
    ctx.font = `500 11.5px ${FONT}`;
    const f1W = Math.max(ctx.measureText(f1Num).width, ctx.measureText(f1Den).width) + 14;
    const f2W = Math.max(ctx.measureText(f2Num).width, ctx.measureText(f2Den).width) + 14;
    const sigW = 22;
    const mulW = 16;
    const eqTotalW = preW + 10 + sigW + 8 + f1W + 10 + mulW + 10 + f2W + 10 + postW;
    let curX = (W - eqTotalW) / 2;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 13.5px ${FONT}`;
    ctx.fillStyle = theme.fg;
    ctx.fillText(preTxt, curX, eqY);
    curX += preW + 10;

    ctx.textAlign = 'center';
    ctx.font = `400 25px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = theme.fg;
    ctx.fillText('Σ', curX + sigW / 2, eqY - 2);
    ctx.font = `italic 10.5px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = theme.muted;
    ctx.fillText('b', curX + sigW / 2, eqY + 15);
    curX += sigW + 8;

    const drawFrac = (x, width, num, den) => {
      const cxF = x + width / 2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `500 11.5px ${FONT}`;
      ctx.fillStyle = theme.fg;
      ctx.fillText(num, cxF, eqY - 10);
      ctx.beginPath();
      ctx.moveTo(x, eqY);
      ctx.lineTo(x + width, eqY);
      ctx.strokeStyle = theme.fg;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillText(den, cxF, eqY + 11);
    };

    drawFrac(curX, f1W, f1Num, f1Den);
    curX += f1W + 10;

    ctx.textAlign = 'center';
    ctx.font = `600 14px ${FONT}`;
    ctx.fillStyle = theme.fg;
    ctx.fillText('×', curX + mulW / 2, eqY);
    curX += mulW + 10;

    drawFrac(curX, f2W, f2Num, f2Den);
    curX += f2W + 10;

    ctx.textAlign = 'left';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillStyle = theme.fg;
    ctx.fillText(postTxt, curX, eqY);

    // Secondary Equation Pill
    fillRoundRect(ctx, 30, 800, W - 60, 28, 7, theme.subEqBg, theme.border, 0.8);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 11px ${MONO}`;
    ctx.fillStyle = theme.fg;
    ctx.fillText(
      '平滑倍率 L = (X + 5) / (μ + 5)   ·   95% 置信下界 L_lower = Gamma⁻¹(0.05; X+2, μ+2)   ·   高出基准百分点 Δpp = (X/n − E) × 100',
      W / 2, 814.5, W - 76
    );

    // Footnote & Watermark
    ctx.textAlign = 'left';
    ctx.font = `600 11px ${FONT}`;
    ctx.fillStyle = theme.noteFg;
    ctx.fillText(
      '引入贝叶斯平滑先验（m = 5）与 Gamma-Poisson 95% 置信下界（m₀ = 2），既消除纯差值对大直播间人气的倾斜，也抑制 1 人偶然重合噪声。',
      30, 845, W - 60
    );

    ctx.font = `500 11px ${FONT}`;
    ctx.fillStyle = theme.muted;
    ctx.fillText(`VirtuaReal 粉丝团星图 · 5×5 勋章等级重合矩阵 (${dateRangeTxt || latestDate || winLbl})`, 30, 868);
    ctx.textAlign = 'right';
    ctx.font = `600 11px ${MONO}`;
    ctx.fillStyle = theme.linkFg;
    ctx.fillText(WATERMARK_URL, W - 30, 868);

    openModal(`${name} · 5×5 勋章等级与粉丝重合矩阵`, `vr_fans_matrix_${name}_${win}_${sortMode}.png`, c);
  }

  return { exportRawCanvas, exportFansMatrix };
})();
