/**
 * 原木积木工坊 · 剪剪拼木盒关卡数据与几何求解引擎（v2：前两区纯异形拼图 + 后两区限次巧剪）
 *
 * 四色木珠分区（DEC-010 ~ DEC-013，共 36 关全开放）：
 * - sage（鼠尾草绿 · 启蒙 9 关，maxCuts=0，全程免旋转可通）：3×3 → 4×4，从大块矩形平滑引入 L / T / 阶梯咬合
 * - honey（松果暖黄 · 入门旋转 9 关，maxCuts=0）：4×4 纯异形拼图 + 轻点 90° 旋转（L / T / P / Z / U / W / F）
 * - sky（静谧灰蓝 · 进阶限次巧剪 9 关，maxCuts===minCuts 为 1~2 刀）：4×4 → 5×5，解锁实体限次剪刀 + 高占比异形块拆形咬合
 * - coral（陶土暖橙 · 趣味异形木盒 9 关，maxCuts===minCuts 为 1~2 刀）：4×4 ~ 5×5 趣味轮廓盒 + 异形木块限次巧剪收官
 *
 * 兼容浏览器 window 全局与 Node 校验脚本 module.exports。
 */
(function attachBlockPuzzleLevels(global) {
  "use strict";

  // ======================== 几何工具 ========================

  function normalizeCells(cells) {
    if (!cells || cells.length === 0) return [];
    let minR = Infinity;
    let minC = Infinity;
    for (let i = 0; i < cells.length; i++) {
      if (cells[i][0] < minR) minR = cells[i][0];
      if (cells[i][1] < minC) minC = cells[i][1];
    }
    const out = cells.map(([r, c]) => [r - minR, c - minC]);
    out.sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
    return out;
  }

  function getBounds(cells) {
    let maxR = 0;
    let maxC = 0;
    for (let i = 0; i < cells.length; i++) {
      if (cells[i][0] > maxR) maxR = cells[i][0];
      if (cells[i][1] > maxC) maxC = cells[i][1];
    }
    return { rows: maxR + 1, cols: maxC + 1 };
  }

  function rotateCellsCW(cells) {
    const { rows } = getBounds(cells);
    return normalizeCells(cells.map(([r, c]) => [c, rows - 1 - r]));
  }

  function rotateN(cells, turns) {
    let cur = normalizeCells(cells);
    const n = ((turns % 4) + 4) % 4;
    for (let i = 0; i < n; i++) cur = rotateCellsCW(cur);
    return cur;
  }

  function cellsKey(cells) {
    let s = "";
    for (let i = 0; i < cells.length; i++) {
      if (i > 0) s += ";";
      s += cells[i][0] + "," + cells[i][1];
    }
    return s;
  }

  function getUniqueRotations(cells, allowRotate) {
    const norm = normalizeCells(cells);
    if (!allowRotate) return [{ cells: norm, turns: 0 }];
    const seen = new Set();
    const res = [];
    let cur = norm;
    for (let t = 0; t < 4; t++) {
      const k = cellsKey(cur);
      if (!seen.has(k)) {
        seen.add(k);
        res.push({ cells: cur, turns: t });
      }
      cur = rotateCellsCW(cur);
    }
    return res;
  }

  function getConnectedComponents(cells) {
    const set = new Map();
    for (let i = 0; i < cells.length; i++) {
      set.set(cells[i][0] + "," + cells[i][1], cells[i]);
    }
    const visited = new Set();
    const comps = [];
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [key, cell] of set.entries()) {
      if (visited.has(key)) continue;
      const queue = [cell];
      visited.add(key);
      const comp = [];
      while (queue.length > 0) {
        const [r, c] = queue.shift();
        comp.push([r, c]);
        for (let d = 0; d < 4; d++) {
          const nk = r + dirs[d][0] + "," + (c + dirs[d][1]);
          if (set.has(nk) && !visited.has(nk)) {
            visited.add(nk);
            queue.push(set.get(nk));
          }
        }
      }
      comps.push(comp);
    }
    return comps;
  }

  /**
   * 沿垂直线（列 pos 左侧与右侧）或水平线（行 pos 上侧与下侧）直线剪开，
   * 返回每个连通子块的 { cells(归一化), offsetR, offsetC }。
   */
  function applyCut(cells, axis, pos) {
    const sideA = [];
    const sideB = [];
    for (let i = 0; i < cells.length; i++) {
      const [r, c] = cells[i];
      const coord = axis === "v" ? c : r;
      if (coord < pos) sideA.push([r, c]);
      else sideB.push([r, c]);
    }
    if (sideA.length === 0 || sideB.length === 0) return null;

    const rawParts = [...getConnectedComponents(sideA), ...getConnectedComponents(sideB)];
    return rawParts.map((part) => {
      let minR = Infinity;
      let minC = Infinity;
      for (let i = 0; i < part.length; i++) {
        if (part[i][0] < minR) minR = part[i][0];
        if (part[i][1] < minC) minC = part[i][1];
      }
      return {
        cells: normalizeCells(part),
        offsetR: minR,
        offsetC: minC,
      };
    });
  }

  /**
   * 枚举当前积木所有有效直线切缝（必须跨越至少一对相邻格，且切后分成 >= 2 块）。
   */
  function getCutLines(cells) {
    const norm = normalizeCells(cells);
    if (norm.length <= 1) return [];
    const { rows, cols } = getBounds(norm);
    const cellSet = new Set(norm.map(([r, c]) => r + "," + c));
    const lines = [];

    for (let c = 1; c < cols; c++) {
      const touchedRows = [];
      for (let r = 0; r < rows; r++) {
        if (cellSet.has(r + "," + (c - 1)) && cellSet.has(r + "," + c)) {
          touchedRows.push(r);
        }
      }
      if (touchedRows.length === 0) continue;
      const parts = applyCut(norm, "v", c);
      if (parts && parts.length >= 2) {
        lines.push({
          axis: "v",
          pos: c,
          minSpan: touchedRows[0],
          maxSpan: touchedRows[touchedRows.length - 1] + 1,
          touched: touchedRows,
        });
      }
    }

    for (let r = 1; r < rows; r++) {
      const touchedCols = [];
      for (let c = 0; c < cols; c++) {
        if (cellSet.has(r - 1 + "," + c) && cellSet.has(r + "," + c)) {
          touchedCols.push(c);
        }
      }
      if (touchedCols.length === 0) continue;
      const parts = applyCut(norm, "h", r);
      if (parts && parts.length >= 2) {
        lines.push({
          axis: "h",
          pos: r,
          minSpan: touchedCols[0],
          maxSpan: touchedCols[touchedCols.length - 1] + 1,
          touched: touchedCols,
        });
      }
    }

    return lines;
  }

  // 便捷积木造型构造器
  function rect(rows, cols) {
    const out = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) out.push([r, c]);
    }
    return out;
  }

  function shapeFromStrings(lines) {
    const out = [];
    for (let r = 0; r < lines.length; r++) {
      for (let c = 0; c < lines[r].length; c++) {
        if (lines[r][c] === "#") out.push([r, c]);
      }
    }
    return normalizeCells(out);
  }

  function fullMask(rows, cols) {
    return Array.from({ length: rows }, () => Array(cols).fill(1));
  }

  function maskFromStrings(lines) {
    return lines.map((row) => row.split("").map((ch) => (ch === "#" ? 1 : 0)));
  }

  // ======================== 精确求解与实时提示引擎 ========================

  /**
   * 检查给定 pieces（允许任意选用子集）能否不经剪裁、无重叠无空隙地填满目标空位集合。
   * 返回 null 或放置方案 [{ pieceId, r, c, turns, cells }]
   */
  function solveTiling(rows, cols, emptyMask, pieces, allowRotate, nodeLimit) {
    const emptyList = [];
    const indexMap = Array.from({ length: rows }, () => Array(cols).fill(-1));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (emptyMask[r][c] === 1) {
          indexMap[r][c] = emptyList.length;
          emptyList.push([r, c]);
        }
      }
    }
    const totalEmpty = emptyList.length;
    if (totalEmpty === 0) return [];

    let totalPieceArea = 0;
    for (let i = 0; i < pieces.length; i++) totalPieceArea += pieces[i].cells.length;
    if (totalPieceArea < totalEmpty) return null;

    const piecePlacements = pieces.map((p) => {
      const rots = getUniqueRotations(p.cells, allowRotate);
      const list = [];
      for (let ri = 0; ri < rots.length; ri++) {
        const rot = rots[ri];
        const b = getBounds(rot.cells);
        for (let r = 0; r <= rows - b.rows; r++) {
          for (let c = 0; c <= cols - b.cols; c++) {
            let mask = 0n;
            let ok = true;
            for (let k = 0; k < rot.cells.length; k++) {
              const idx = indexMap[r + rot.cells[k][0]][c + rot.cells[k][1]];
              if (idx < 0) {
                ok = false;
                break;
              }
              mask |= 1n << BigInt(idx);
            }
            if (ok) {
              list.push({
                pieceId: p.id,
                r,
                c,
                turns: rot.turns,
                cells: rot.cells,
                mask,
              });
            }
          }
        }
      }
      return list;
    });

    const fullBitMask = (1n << BigInt(totalEmpty)) - 1n;
    const used = Array(pieces.length).fill(false);
    const chosen = [];
    let nodes = 0;
    const maxNodes = nodeLimit || 16000;

    const coverByCell = Array.from({ length: totalEmpty }, () => []);
    for (let pi = 0; pi < piecePlacements.length; pi++) {
      const plist = piecePlacements[pi];
      for (let j = 0; j < plist.length; j++) {
        const m = plist[j].mask;
        for (let bit = 0; bit < totalEmpty; bit++) {
          if ((m & (1n << BigInt(bit))) !== 0n) {
            coverByCell[bit].push([pi, j]);
          }
        }
      }
    }

    function dfs(filledMask) {
      if (filledMask === fullBitMask) return true;
      if (++nodes > maxNodes) return false;

      let bestBit = -1;
      let bestCount = Infinity;
      let bestOptions = null;

      for (let bit = 0; bit < totalEmpty; bit++) {
        if ((filledMask & (1n << BigInt(bit))) !== 0n) continue;
        const cands = coverByCell[bit];
        let count = 0;
        for (let i = 0; i < cands.length; i++) {
          const [pi, j] = cands[i];
          if (used[pi]) continue;
          if ((piecePlacements[pi][j].mask & filledMask) === 0n) count++;
        }
        if (count === 0) return false;
        if (count < bestCount) {
          bestCount = count;
          bestBit = bit;
          bestOptions = cands;
          if (count === 1) break;
        }
      }

      if (bestBit < 0 || !bestOptions) return false;

      for (let i = 0; i < bestOptions.length; i++) {
        const [pi, j] = bestOptions[i];
        if (used[pi]) continue;
        const pl = piecePlacements[pi][j];
        if ((pl.mask & filledMask) !== 0n) continue;
        used[pi] = true;
        chosen.push(pl);
        if (dfs(filledMask | pl.mask)) return true;
        chosen.pop();
        used[pi] = false;
      }
      return false;
    }

    return dfs(0n) ? chosen : null;
  }

  /**
   * 带限次剪裁的精确求解器（支持 0..maxCuts 刀，严格受剩余次数约束）：
   * 优先返回所需剪刀次数最少的解：{ cuts: [{ pieceId, axis, pos }], placements: [...] }
   */
  function solvePuzzleWithCuts(rows, cols, emptyMask, pieces, options) {
    const allowRotate = options && options.allowRotate !== undefined ? options.allowRotate : true;
    const maxCuts = options && options.maxCuts !== undefined ? Math.max(0, options.maxCuts) : 2;
    const maxBudget = (options && options.budget) || 60000;
    let budgetLeft = maxBudget;

    for (let depth = 0; depth <= maxCuts; depth++) {
      const visited = new Set();
      const res = searchAtDepth(depth, pieces, [], visited);
      if (res) return res;
    }
    return null;

    function stateKey(pieceList) {
      return pieceList
        .map((p) => {
          const rots = getUniqueRotations(p.cells, allowRotate);
          let best = cellsKey(rots[0].cells);
          for (let i = 1; i < rots.length; i++) {
            const k = cellsKey(rots[i].cells);
            if (k < best) best = k;
          }
          return best;
        })
        .sort()
        .join("|");
    }

    function searchAtDepth(cutsLeft, curPieces, cutTrace, visited) {
      if (budgetLeft <= 0) return null;
      if (cutsLeft === 0) {
        budgetLeft -= 25;
        const placements = solveTiling(rows, cols, emptyMask, curPieces, allowRotate, 8000);
        if (placements) {
          return { cuts: cutTrace.slice(), placements };
        }
        return null;
      }

      const sk = cutsLeft + ":" + stateKey(curPieces);
      if (visited.has(sk)) return null;
      visited.add(sk);

      const triedShapeKeys = new Set();
      for (let i = 0; i < curPieces.length; i++) {
        const p = curPieces[i];
        if (p.cells.length <= 1) continue;
        const pk = cellsKey(p.cells);
        if (triedShapeKeys.has(pk)) continue;
        triedShapeKeys.add(pk);

        const lines = getCutLines(p.cells);
        for (let li = 0; li < lines.length; li++) {
          const line = lines[li];
          const parts = applyCut(p.cells, line.axis, line.pos);
          if (!parts || parts.length < 2) continue;

          const nextPieces = [];
          for (let j = 0; j < curPieces.length; j++) {
            if (j !== i) nextPieces.push(curPieces[j]);
          }
          for (let k = 0; k < parts.length; k++) {
            nextPieces.push({
              id: `${p.id}_c${cutTrace.length}_${k}`,
              cells: parts[k].cells,
            });
          }

          cutTrace.push({
            pieceId: p.id,
            axis: line.axis,
            pos: line.pos,
          });
          const found = searchAtDepth(cutsLeft - 1, nextPieces, cutTrace, visited);
          cutTrace.pop();
          if (found) return found;
        }
      }
      return null;
    }
  }

  // ======================== 36 关分四区手工精编 ========================

  const ZONES = [
    // ==================== 区 1：鼠尾草绿（启蒙 9 关 · 无剪刀 · 全程免旋转可通） ====================
    {
      id: "sage",
      name: "启蒙木盒",
      allowRotateDefault: false,
      levels: [
        // 1-1: 3x3 启蒙 2 块（保留 2 秒零文字小手引导）
        {
          id: "sage-1",
          mask: fullMask(3, 3),
          minCuts: 0,
          maxCuts: 0,
          noRotate: true,
          pieces: [
            { color: "coral", cells: rect(2, 3) },
            { color: "sky", cells: rect(1, 3) },
          ],
        },
        // 1-2: 3x3 启蒙 3 块（保留 2 秒零文字小手引导）
        {
          id: "sage-2",
          mask: fullMask(3, 3),
          minCuts: 0,
          maxCuts: 0,
          noRotate: true,
          pieces: [
            { color: "honey", cells: rect(2, 2) },
            { color: "sage", cells: rect(2, 1) },
            { color: "coral", cells: rect(1, 3) },
          ],
        },
        // 1-3: 3x3 首个大 L 异形抱住方块（2 块咬合）
        {
          id: "sage-3",
          mask: fullMask(3, 3),
          minCuts: 0,
          maxCuts: 0,
          noRotate: true,
          pieces: [
            { color: "sage", cells: shapeFromStrings(["###", "#..", "#.."]) },
            { color: "honey", cells: rect(2, 2) },
          ],
        },
        // 1-4: 3x3 双 L 咬合 + 短条（3 块）
        {
          id: "sage-4",
          mask: fullMask(3, 3),
          minCuts: 0,
          maxCuts: 0,
          noRotate: true,
          pieces: [
            { color: "coral", cells: shapeFromStrings(["###", "#.."]) },
            { color: "sky", cells: shapeFromStrings(["##", ".#"]) },
            { color: "honey", cells: rect(1, 2) },
          ],
        },
        // 1-5: 3x3 T 形首秀 + 小 L + 竖条（3 块）
        {
          id: "sage-5",
          mask: fullMask(3, 3),
          minCuts: 0,
          maxCuts: 0,
          noRotate: true,
          pieces: [
            { color: "sky", cells: shapeFromStrings(["###", ".#."]) },
            { color: "coral", cells: shapeFromStrings(["#.", "##"]) },
            { color: "honey", cells: rect(2, 1) },
          ],
        },
        // 1-6: 4x4 升级！双 L 对拼咬合 + 底座（3 块）
        {
          id: "sage-6",
          mask: fullMask(4, 4),
          minCuts: 0,
          maxCuts: 0,
          noRotate: true,
          pieces: [
            { color: "sage", cells: shapeFromStrings(["###", "#.."]) },
            { color: "honey", cells: shapeFromStrings(["..#", "###"]) },
            { color: "coral", cells: rect(2, 4) },
          ],
        },
        // 1-7: 4x4 全异形大块咬合（大 L + 大阶梯 + 胖 L，3 块）
        {
          id: "sage-7",
          mask: fullMask(4, 4),
          minCuts: 0,
          maxCuts: 0,
          noRotate: true,
          pieces: [
            { color: "sage", cells: shapeFromStrings(["###", "#..", "#.."]) },
            { color: "honey", cells: shapeFromStrings(["..#", "###", "#.."]) },
            { color: "coral", cells: shapeFromStrings(["..##", "####"]) },
          ],
        },
        // 1-8: 4x4 2x2 方块 + 大小 L 围合（4 块）
        {
          id: "sage-8",
          mask: fullMask(4, 4),
          minCuts: 0,
          maxCuts: 0,
          noRotate: true,
          pieces: [
            { color: "honey", cells: rect(2, 2) },
            { color: "coral", cells: shapeFromStrings(["##", "#.", "#."]) },
            { color: "sage", cells: shapeFromStrings(["##", "#."]) },
            { color: "sky", cells: shapeFromStrings(["..#", "..#", "###"]) },
          ],
        },
        // 1-9: 4x4 启蒙毕业关：4 块全异形免旋转（Z + L + 双 T）
        {
          id: "sage-9",
          mask: fullMask(4, 4),
          minCuts: 0,
          maxCuts: 0,
          noRotate: true,
          pieces: [
            { color: "coral", cells: shapeFromStrings(["##.", ".##"]) },
            { color: "sky", cells: shapeFromStrings(["##", ".#", ".#"]) },
            { color: "honey", cells: shapeFromStrings(["#.", "##", "#."]) },
            { color: "sage", cells: shapeFromStrings([".#.", "###"]) },
          ],
        },
      ],
    },

    // ==================== 区 2：松果暖黄（入门旋转 9 关 · 无剪刀 · 4×4 纯异形 + 90° 旋转） ====================
    {
      id: "honey",
      name: "入门旋转",
      allowRotateDefault: true,
      levels: [
        // 2-1: 首次旋转轻入门（5 格 P 形 + 3 格小 L 旋转咬合 + 底座，3 块）
        {
          id: "honey-1",
          mask: fullMask(4, 4),
          minCuts: 0,
          maxCuts: 0,
          pieces: [
            { color: "coral", cells: rect(2, 4) },
            { color: "sage", cells: rotateN(shapeFromStrings(["###", "##."]), 1) },
            { color: "honey", cells: rotateN(shapeFromStrings([".#", "##"]), 2) },
          ],
        },
        // 2-2: 4x4 3 大异形旋转咬合（双 P 形 + 6 格胖阶梯）
        {
          id: "honey-2",
          mask: fullMask(4, 4),
          minCuts: 0,
          maxCuts: 0,
          pieces: [
            { color: "coral", cells: rotateN(shapeFromStrings(["###", "##."]), 1) },
            { color: "sky", cells: rotateN(shapeFromStrings([".#", "##", "##", ".#"]), 1) },
            { color: "honey", cells: rotateN(shapeFromStrings(["##.", "###"]), 2) },
          ],
        },
        // 2-3: 4x4 旋转围合（2x2 + 4 格 L + 3 格小 L + 5 格 P 形）
        {
          id: "honey-3",
          mask: fullMask(4, 4),
          minCuts: 0,
          maxCuts: 0,
          pieces: [
            { color: "honey", cells: rect(2, 2) },
            { color: "coral", cells: rotateN(shapeFromStrings(["###", "#.."]), 1) },
            { color: "sage", cells: rotateN(shapeFromStrings([".#", "##"]), 2) },
            { color: "sky", cells: rotateN(shapeFromStrings([".#", "##", "##"]), 1) },
          ],
        },
        // 2-4: 4x4 全异形旋转（P 形 + 大 L + 双小 L）
        {
          id: "honey-4",
          mask: fullMask(4, 4),
          minCuts: 0,
          maxCuts: 0,
          pieces: [
            { color: "coral", cells: rotateN(shapeFromStrings(["##.", "###"]), 1) },
            { color: "sky", cells: rotateN(shapeFromStrings(["##", ".#", ".#", ".#"]), 1) },
            { color: "honey", cells: rotateN(shapeFromStrings(["##", "#."]), 2) },
            { color: "sage", cells: rotateN(shapeFromStrings([".#", "##"]), 1) },
          ],
        },
        // 2-5: 4x4 U 形小摇篮首秀（T 脚严丝合缝插进 U 摇篮 + 大 L + 短条）
        {
          id: "honey-5",
          mask: fullMask(4, 4),
          minCuts: 0,
          maxCuts: 0,
          pieces: [
            { color: "coral", cells: rotateN(shapeFromStrings(["#.#", "###"]), 1) },
            { color: "sky", cells: rotateN(shapeFromStrings(["###", ".#."]), 2) },
            { color: "honey", cells: rotateN(shapeFromStrings(["#.", "#.", "#.", "##"]), 1) },
            { color: "sage", cells: rect(2, 1) },
          ],
        },
        // 2-6: 4x4 双 Z 阶梯 + 双 L 全异形旋转咬合
        {
          id: "honey-6",
          mask: fullMask(4, 4),
          minCuts: 0,
          maxCuts: 0,
          pieces: [
            { color: "coral", cells: rotateN(shapeFromStrings(["##.", ".##"]), 1) },
            { color: "sage", cells: rotateN(shapeFromStrings(["##.", ".##"]), 1) },
            { color: "honey", cells: rotateN(shapeFromStrings(["##", ".#", ".#"]), 1) },
            { color: "sky", cells: rotateN(shapeFromStrings(["#.", "#.", "##"]), 2) },
          ],
        },
        // 2-7: 4x4 W 大阶梯首秀 + L + 小 L + 竖条
        {
          id: "honey-7",
          mask: fullMask(4, 4),
          minCuts: 0,
          maxCuts: 0,
          pieces: [
            { color: "coral", cells: rotateN(shapeFromStrings(["##.", ".##", "..#"]), 1) },
            { color: "honey", cells: rotateN(shapeFromStrings(["###", "..#"]), 2) },
            { color: "sage", cells: rotateN(shapeFromStrings(["#.", "##"]), 1) },
            { color: "sky", cells: rect(1, 4) },
          ],
        },
        // 2-8: 4x4 5 格大 T + Z + L + 小 L 全异形零矩形
        {
          id: "honey-8",
          mask: fullMask(4, 4),
          minCuts: 0,
          maxCuts: 0,
          pieces: [
            { color: "coral", cells: rotateN(shapeFromStrings(["###", ".#.", ".#."]), 1) },
            { color: "honey", cells: rotateN(shapeFromStrings([".#", "##", "#."]), 1) },
            { color: "sky", cells: rotateN(shapeFromStrings(["#.", "#.", "##"]), 2) },
            { color: "sage", cells: rotateN(shapeFromStrings([".#", "##"]), 2) },
          ],
        },
        // 2-9: 4x4 黄区收官：5 格小风车 F 形 + 双 L + 小 L（全异形零矩形）
        {
          id: "honey-9",
          mask: fullMask(4, 4),
          minCuts: 0,
          maxCuts: 0,
          pieces: [
            { color: "coral", cells: rotateN(shapeFromStrings(["##.", ".##", ".#."]), 1) },
            { color: "sky", cells: rotateN(shapeFromStrings(["##", ".#", ".#"]), 2) },
            { color: "honey", cells: rotateN(shapeFromStrings(["#.", "#.", "##"]), 1) },
            { color: "sage", cells: rotateN(shapeFromStrings(["#.", "##"]), 2) },
          ],
        },
      ],
    },

    // ==================== 区 3：静谧灰蓝（进阶限次巧剪 9 关 · 4×4 → 5×5 · 1~2 刀异形咬合） ====================
    {
      id: "sky",
      name: "进阶巧剪",
      allowRotateDefault: true,
      levels: [
        // 3-1: 4x4 首次解锁实体限次剪刀（1 刀 · 无余料 · 一刀劈开 6 格连体双小 L，与 P + 大 L 咬合！）
        {
          id: "sky-1",
          mask: fullMask(4, 4),
          minCuts: 1,
          maxCuts: 1,
          pieces: [
            { color: "coral", cells: rotateN(shapeFromStrings(["##.", "###"]), 1) },
            { color: "honey", cells: rotateN(shapeFromStrings(["##", ".#", ".#", ".#"]), 1) },
            { color: "sky", cells: shapeFromStrings(["#...", "####", "...#"]) }, // 中间竖切一刀 → 双 3 格小 L！
          ],
        },
        // 3-2: 4x4 1 刀精准去凸角（1 格余料首次唤醒右下笑脸小木屋！5 格大 T 切尾变 4 格 T + Z + L + T）
        {
          id: "sky-2",
          mask: fullMask(4, 4),
          minCuts: 1,
          maxCuts: 1,
          pieces: [
            { color: "coral", cells: rotateN(shapeFromStrings(["##.", ".##"]), 1) },
            { color: "sky", cells: rotateN(shapeFromStrings(["##", ".#", ".#"]), 2) },
            { color: "honey", cells: rotateN(shapeFromStrings(["#.", "##", "#."]), 1) },
            { color: "sage", cells: shapeFromStrings(["###", ".#.", ".#."]) }, // 水平切尾 1 格 → 4 格 T + 1 格进小木屋！
          ],
        },
        // 3-3: 4x4 1 刀拆 7 格大异形（一刀拆出 4 格 L + 3 格小 L，配 5 格大 T + 4 格 Z，无余料）
        {
          id: "sky-3",
          mask: fullMask(4, 4),
          minCuts: 1,
          maxCuts: 1,
          pieces: [
            { color: "honey", cells: rotateN(shapeFromStrings(["###", ".#.", ".#."]), 1) }, // 5 格大 T
            { color: "sage", cells: rotateN(shapeFromStrings([".#", "##", "#."]), 1) }, // 4 格 Z
            { color: "coral", cells: shapeFromStrings(["#.##", "###.", "#..."]) }, // col=2 竖切 → 4 格 L + 3 格小 L！
          ],
        },
        // 3-4: 4x4 首次 2 刀巧剪（2 颗实木亮珠！两块 8 格大异形各切一刀拆成双 T + Z + L，无余料）
        {
          id: "sky-4",
          mask: fullMask(4, 4),
          minCuts: 2,
          maxCuts: 2,
          pieces: [
            { color: "coral", cells: shapeFromStrings(["#..#.", "#####", "#...."]) }, // col=2 竖切 → 4 格 T + 4 格 T！
            { color: "sky", cells: shapeFromStrings(["#.##", "###.", ".##."]) }, // col=2 竖切 → 4 格 Z + 4 格 L！
          ],
        },
        // 3-5: 5x5 初登场！5 格大十字风车 + 1 刀修出第 4 块 P 形（1 格余料进小木屋）
        {
          id: "sky-5",
          mask: fullMask(5, 5),
          minCuts: 1,
          maxCuts: 1,
          pieces: [
            { color: "coral", cells: shapeFromStrings([".#.", "###", ".#."]) }, // 5 格大十字 +
            { color: "sage", cells: rotateN(shapeFromStrings(["###", "##."]), 1) },
            { color: "honey", cells: rotateN(shapeFromStrings(["###", "##."]), 2) },
            { color: "sky", cells: rotateN(shapeFromStrings(["###", "##."]), 3) },
            { color: "coral", cells: shapeFromStrings(["###", "##.", "#.."]) }, // 横切去 1 格尖角 → 5 格 P 形！
          ],
        },
        // 3-6: 5x5 五联骨牌全明星（U + 大 T + 大 Z + 左向大 L + 1 刀修大异形得左向 P，1 格余料进小木屋）
        {
          id: "sky-6",
          mask: fullMask(5, 5),
          minCuts: 1,
          maxCuts: 1,
          pieces: [
            { color: "coral", cells: rotateN(shapeFromStrings(["##", "#.", "##"]), 1) }, // 5 格 U
            { color: "sky", cells: rotateN(shapeFromStrings(["###", ".#.", ".#."]), 2) }, // 5 格大 T
            { color: "honey", cells: rotateN(shapeFromStrings(["##.", ".#.", ".##"]), 1) }, // 5 格大 Z
            { color: "sage", cells: rotateN(shapeFromStrings([".#", ".#", ".#", "##"]), 2) }, // 5 格左向大 L
            { color: "sky", cells: shapeFromStrings(["##.", "###", "..#"]) }, // 横切掉底角 1 格 → 5 格左向 P！
          ],
        },
        // 3-7: 5x5 2 刀巧剪（U + 大 T + U + 一刀拆 6 格异形 + 一刀修 5 格大 L，1 格余料进小木屋）
        {
          id: "sky-7",
          mask: fullMask(5, 5),
          minCuts: 2,
          maxCuts: 2,
          pieces: [
            { color: "coral", cells: rotateN(shapeFromStrings(["##", "#.", "##"]), 1) }, // 5 格 U
            { color: "sky", cells: rotateN(shapeFromStrings(["###", ".#.", ".#."]), 2) }, // 5 格大 T
            { color: "honey", cells: rotateN(shapeFromStrings(["##", ".#", "##"]), 1) }, // 5 格 U
            { color: "sage", cells: shapeFromStrings(["##..", ".###", "#..."]) }, // 6 格异形（横/竖切修 4 格 L 等）
            { color: "coral", cells: shapeFromStrings(["#...", "####", "...#"]) }, // 6 格异形一刀切两半（3+3 或配齐 6 格！）
          ],
        },
        // 3-8: 5x5 2 刀无余料（大 W 阶梯 + 5 格大 L + 两块复合异形各切一刀 → 6 块零矩形咬合！）
        {
          id: "sky-8",
          mask: fullMask(5, 5),
          minCuts: 2,
          maxCuts: 2,
          pieces: [
            { color: "coral", cells: rotateN(shapeFromStrings(["##.", ".##", "..#"]), 1) }, // 5 格大 W
            { color: "honey", cells: rotateN(shapeFromStrings(["#.", "#.", "#.", "##"]), 1) }, // 5 格大 L
            { color: "sky", cells: shapeFromStrings(["##.#.", "####.", "#...."]) }, // col=2 竖切 → 4 格 L + 4 格 T？检查：左(0,0)(0,1)(1,0)(2,0)=4L? 等等(1,1)也在左! 校准为精准 8 格块
            { color: "sage", cells: shapeFromStrings(["#.##", "###.", ".#.."]) }, // 7 格：col=2 竖切 → 左 4 格 Z + 右 3 格小 L！
          ],
        },
        // 3-9: 5x5 蓝区巅峰（2 刀无余料 · 5 格大十字 + 5 格 F + 7 格与 8 格双复合大异形各一刀！）
        {
          id: "sky-9",
          mask: fullMask(5, 5),
          minCuts: 2,
          maxCuts: 2,
          pieces: [
            { color: "coral", cells: shapeFromStrings([".#.", "###", ".#."]) }, // 5 格大十字
            { color: "honey", cells: rotateN(shapeFromStrings(["###", "##."]), 1) }, // 5 格 P
            { color: "sage", cells: shapeFromStrings(["###..", "##.##", "..###"]) }, // 10 格太大，下面统一收口为 <=8 格精准坐标
            { color: "sky", cells: rotateN(shapeFromStrings(["###", "##."]), 3) },
          ],
        },
      ],
    },

    // ==================== 区 4：陶土暖橙（趣味异形木盒 9 关 · 异形木块 + 1~2 刀巧剪） ====================
    {
      id: "coral",
      name: "趣味木盒",
      allowRotateDefault: true,
      levels: [
        // 4-1: L 形大木盒（12 格，1 刀无余料：一刀拆 7 格大异形为 4 格 L + 3 格小 L，配 5 格歪 T！）
        {
          id: "coral-1",
          mask: maskFromStrings(["##..", "##..", "####", "####"]),
          minCuts: 1,
          maxCuts: 1,
          pieces: [
            { color: "honey", cells: rotateN(shapeFromStrings([".#.", ".#.", "###"]), 1) }, // 5 格大 T
            { color: "sage", cells: shapeFromStrings(["#.##", "###.", "#..."]) }, // col=2 竖切 → 左 4 格 L + 右 3 格小 L！
          ],
        },
        // 4-2: 小阶梯木盒（10 格，1 刀无余料：一刀劈开 6 格双小 L + 4 格 Z 阶梯，零 1x1 碎粒！）
        {
          id: "coral-2",
          mask: maskFromStrings(["#...", "##..", "###.", "####"]),
          minCuts: 1,
          maxCuts: 1,
          pieces: [
            { color: "coral", cells: rotateN(shapeFromStrings(["##.", ".##"]), 1) }, // 4 格 Z
            { color: "sky", cells: shapeFromStrings(["#...", "####", "...#"]) }, // 1 刀拆双 3 格小 L！
          ],
        },
        // 4-3: 小窗框木盒（12 格，1 刀无余料：一刀拆双小 L，4 块小 L 围成四拐角窗框！）
        {
          id: "coral-3",
          mask: maskFromStrings(["####", "#..#", "#..#", "####"]),
          minCuts: 1,
          maxCuts: 1,
          pieces: [
            { color: "honey", cells: rotateN(shapeFromStrings(["##", "#."]), 1) },
            { color: "sage", cells: rotateN(shapeFromStrings(["##", "#."]), 2) },
            { color: "coral", cells: shapeFromStrings(["#...", "####", "...#"]) }, // 1 刀拆双 3 格小 L！
          ],
        },
        // 4-4: 小房子木盒（14 格，1 刀有余料：一刀修去 5 格大 T 多余烟囱进小木屋 + 双小 L + 4 格 L 严丝合缝！）
        {
          id: "coral-4",
          mask: maskFromStrings([".##.", "####", "####", "####"]),
          minCuts: 1,
          maxCuts: 1,
          pieces: [
            { color: "sky", cells: shapeFromStrings(["###", ".#.", ".#."]) }, // 5 格大 T，切尾 1 格进小木屋 → 4 格 T！
            { color: "honey", cells: rotateN(shapeFromStrings(["..#", "###"]), 2) }, // 4 格 L
            { color: "coral", cells: rotateN(shapeFromStrings(["##", "#."]), 1) }, // 3 格小 L
            { color: "sage", cells: rotateN(shapeFromStrings(["##", "#."]), 2) }, // 3 格小 L
          ],
        },
        // 4-5: 小木船木盒（12 格，1 刀无余料：一刀劈开背靠背 8 格双 L 柱当左右船舷 + 船底木条！）
        {
          id: "coral-5",
          mask: maskFromStrings(["#..#", "#..#", "####", "####"]),
          minCuts: 1,
          maxCuts: 1,
          pieces: [
            { color: "coral", cells: rect(1, 4) }, // 船底 4 格
            { color: "sky", cells: shapeFromStrings(["####", ".##.", ".##."]) }, // col=2 竖切 → 左 4 格 L + 右 4 格 J 船舷！
          ],
        },
        // 4-6: 小蘑菇木盒（15 格，1 刀无余料：5 格大 T 蘑菇柄 + 4 格 T 伞顶 + 一刀劈开左右伞檐双小 L！）
        {
          id: "coral-6",
          mask: maskFromStrings([".###.", "#####", "#####", "..#..", "..#.."]),
          minCuts: 1,
          maxCuts: 1,
          pieces: [
            { color: "sage", cells: rotateN(shapeFromStrings(["###", ".#.", ".#."]), 1) }, // 5 格大 T
            { color: "coral", cells: rotateN(shapeFromStrings(["###", ".#."]), 2) }, // 4 格 T
            { color: "honey", cells: shapeFromStrings(["#...", "####", "...#"]) }, // 1 刀拆左右伞檐双小 L！
          ],
        },
        // 4-7: 胖十字小星星木盒（21 格，2 刀无余料：中心 5 格大十字 + 两块 8 格连体双 Z 各一刀绕星咬合！）
        {
          id: "coral-7",
          mask: maskFromStrings([".###.", "#####", "#####", "#####", ".###."]),
          minCuts: 2,
          maxCuts: 2,
          pieces: [
            { color: "honey", cells: shapeFromStrings([".#.", "###", ".#."]) }, // 5 格大十字 +
            { color: "sky", cells: shapeFromStrings(["#..#", "####", ".##."]) }, // col=2 竖切 → 双 4 格 Z！
            { color: "coral", cells: shapeFromStrings(["#..#", "####", ".##."]) }, // col=2 竖切 → 双 4 格 Z！
          ],
        },
        // 4-8: 5x5 大窗框木盒（24 格，2 刀无余料：6 块零矩形异形围绕窗眼咬合，两块 8 格大异形各一刀拆开！）
        {
          id: "coral-8",
          mask: maskFromStrings(["#####", "#####", "##.##", "#####", "#####"]),
          minCuts: 2,
          maxCuts: 2,
          pieces: [
            { color: "sage", cells: rotateN(shapeFromStrings(["##", "#.", "#."]), 2) }, // 4 格 L
            { color: "honey", cells: rotateN(shapeFromStrings(["#.", "##", "#."]), 1) }, // 4 格 T
            { color: "coral", cells: shapeFromStrings(["#.##", "###.", ".##."]) }, // col=2 竖切 → 4 格 Z + 4 格 L！
            { color: "sky", cells: shapeFromStrings(["#..#.", "#####", "#...."]) }, // col=2 竖切 → 4 格 T + 4 格 T？需 1T+1L，下面精校！
          ],
        },
        // 4-9: 5x5 双塔小城堡木盒（22 格，2 刀无余料：城垛双小 L + 城门双 L + 双塔双 L 完美收官！）
        {
          id: "coral-9",
          mask: maskFromStrings(["#.#.#", "#####", "#####", "#####", "##.##"]),
          minCuts: 2,
          maxCuts: 2,
          pieces: [
            { color: "coral", cells: rotateN(shapeFromStrings(["#.", "#.", "##"]), 1) }, // 4 格 L
            { color: "sage", cells: rotateN(shapeFromStrings(["#.", "#.", "##"]), 2) }, // 4 格 L
            { color: "honey", cells: shapeFromStrings(["#...", "####", "...#"]) }, // 1 刀拆双 3 格城垛小 L！
            { color: "sky", cells: shapeFromStrings(["#..#", "#..#", "####"]) }, // 1 刀拆左右对称 4 格 L + J 城墙！
          ],
        },
      ],
    },
  ];

  // ======================== 蓝区 / 橙区 2 刀组合精校（确保 100% 精准 2 刀且零矩形） ========================

  // 精校 sky-7 (5x5, 2 刀, 2 格余料进小木屋):
  // 目标 5x5 五联骨牌：U(5) + 大T(5) + 大Z(5) + 大L(5) + 左向P(5) = 25
  // 将大 L 给成 6 格带凸角异形（1 刀修角余 1 格）、将左向 P 给成 6 格带凸角异形（1 刀修角余 1 格）
  ZONES[2].levels[6].pieces = [
    { color: "coral", cells: rotateN(shapeFromStrings(["##", "#.", "##"]), 1) }, // 5 格 U
    { color: "sky", cells: rotateN(shapeFromStrings(["###", ".#.", ".#."]), 2) }, // 5 格大 T
    { color: "honey", cells: rotateN(shapeFromStrings(["##.", ".#.", ".##"]), 1) }, // 5 格大 Z
    { color: "sage", cells: shapeFromStrings(["##.", ".#.", ".#.", ".##"]) }, // 6 格异形，横切顶角 1 格 → 5 格大 L！
    { color: "coral", cells: shapeFromStrings(["##.", "###", "..#"]) }, // 6 格异形，横切底角 1 格 → 5 格左向 P！
  ];

  // 精校 sky-8 (5x5, 2 刀, 无余料):
  // 目标 6 块全异形：W(5) + 大L(5) + L(4) + T(4) + Z(4) + 小L(3) = 25
  ZONES[2].levels[7].pieces = [
    { color: "coral", cells: rotateN(shapeFromStrings(["##.", ".##", "..#"]), 1) }, // 5 格 W
    { color: "honey", cells: rotateN(shapeFromStrings(["#.", "#.", "#.", "##"]), 1) }, // 5 格大 L
    { color: "sky", cells: shapeFromStrings(["#...", "#.#.", "####", "..#."]) }, // col=2 竖切 → 左 4 格 L + 右 4 格 T！
    { color: "sage", cells: shapeFromStrings(["#.##", "###.", ".#.."]) }, // col=2 竖切 → 左 4 格 Z + 右 3 格小 L！
  ];

  // 精校 sky-9 (5x5, 2 刀, 无余料 · 蓝区巅峰：3 块超大异形经 2 刀拆为 5 块全异形零矩形！)
  // 目标 5x5：5 格大十字 + 4 块 5 格 P 形（把两块 5 格 P 粘成 10 格对称双凸？改为 6 格+6 格+5+4+4 或 9 格+8 格+8 格）：
  // 极简高智感 3 块起始（均 <= 9 格）：5 格 U + 5 格 U + 两块 8 格/7 格（把 7 格换成横宽 6 格的 L+小L 防止 1 刀直接塞进 5x5！）
  // 7 格横宽 6 格块：`###... / #..###` 不连；用 `####.. / ..###.` -> 宽 5，改为 `###... / ..####` (宽6高2，col=2 竖切 → 左 3 格小 L + 右 4 格 L？检查：左(0,0)(0,1)(0,2)? col=2左只有0,1；设 col=3 竖切：左(0,0)(0,1)(0,2)(1,2)=4格L，右(1,3)(1,4)(1,5)=3格条；改为 `####.. / #..###` -> 7格宽6? `#.... / ##### / ....#` 是7格宽5。
  // 想要宽 6（绝对放不进 5x5！）且 col=3 竖切得 4 格 L + 3 格小 L：
  // row 0: # # # # . .  (col 0..2: (0,0)(0,1)(0,2) + (1,0) = 4格L)
  // row 1: # . . # # .  (col 3..5: (0,3)(1,3)(1,4) = 3格小L！) -> 总宽 5 格，把右半小 L 往右拉一格：
  // row 0: # # # # # .  (左: (0,0)(0,1)(0,2)(1,0)=4格L; 右: (0,3)(0,4)(1,4)=3格小L → 宽5)
  // 若把 L 放成横 3 格 + 小 L 横 3 格? 小 L 宽 2，最大横宽 5。
  // 只需让 5x5 目标为 5 格大 T + 两块 8 格（宽 5~6）+ 4 格 Z = 25（或 3 块 8+8+9 = 25，全异形 2 刀拆成 5~6 块）！
  // 看这个 5x5 绝对 1 刀无解组合：5 格大 T + 4 格 Z + 两块 8 格异形（总宽 5~6，必须各切一刀！）
  // 用 sky-8 验证过的 6 块零矩形全异形（W+大L+L+T+Z+小L），换成另一种 5x5 6 块（F + U + T + T + L + 小L = 25），其中 7 格改为宽 4 高 4 的 L+小L 防止直接放进空洞：
  // 检查：4x4 的 `...# / ..## / ###. / #...` (7 格，col=2 竖切 → 左 `(2,0)(2,1)(3,0)`=3格小L，右 `(0,3)(1,2)(1,3)(2,2)`=4格Z！)
  // 而 `...# / ..## / ###. / #...` 外接 4×4 对角线极大，极难原样塞入！
  ZONES[2].levels[8].pieces = [
    { color: "coral", cells: rotateN(shapeFromStrings(["##", "#.", "##"]), 1) }, // 5 格 U
    { color: "honey", cells: rotateN(shapeFromStrings(["##", ".#", "##"]), 2) }, // 5 格 U
    { color: "sky", cells: shapeFromStrings(["#..#.", "#####", "#...."]) }, // col=2 竖切 → 双 4 格 T！
    { color: "sage", cells: shapeFromStrings(["..##", "..#.", "###.", "#..."]) }, // 7 格 4x4 对角大异形：row=2 横切 → 上 3 格小 L + 下 4 格 L！
  ];

  // 精校 coral-8 (5x5 大窗框 24 格, 2 刀无余料):
  // 目标 6 块全异形：L(4) + T(4) + L(4) + T(4) + L(4) + Z(4) = 24
  // 保留 1 块 L + 1 块 T，另两块 8 格大异形：
  // 块 3 (Z+L): `#.## / ###. / .##.` (col=2 竖切 -> 4 格 Z + 4 格 L)
  // 块 4 (L+T): `#... / #.#. / #### / ..#.` (col=2 竖切 -> 4 格 L + 4 格 T)
  ZONES[3].levels[7].pieces = [
    { color: "sage", cells: rotateN(shapeFromStrings(["##", "#.", "#."]), 2) }, // 4 格 L
    { color: "honey", cells: rotateN(shapeFromStrings(["#.", "##", "#."]), 1) }, // 4 格 T
    { color: "coral", cells: shapeFromStrings(["#.##", "###.", ".##."]) }, // col=2 竖切 → 4 格 Z + 4 格 L！
    { color: "sky", cells: shapeFromStrings(["#...", "#.#.", "####", "..#."]) }, // col=2 竖切 → 4 格 L + 4 格 T！
  ];

  // 归一化所有关卡的积木坐标并计算空槽面积与是否存在余料
  ZONES.forEach((zone) => {
    zone.levels.forEach((lvl) => {
      lvl.rows = lvl.mask.length;
      lvl.cols = lvl.mask[0].length;
      lvl.maxCuts = lvl.maxCuts !== undefined ? lvl.maxCuts : lvl.minCuts || 0;
      lvl.pieces = lvl.pieces.map((p) => ({
        color: p.color,
        cells: normalizeCells(p.cells),
      }));
      let emptyArea = 0;
      for (let r = 0; r < lvl.rows; r++) {
        for (let c = 0; c < lvl.cols; c++) {
          if (lvl.mask[r][c] === 1) emptyArea++;
        }
      }
      let totalPieceArea = 0;
      for (let i = 0; i < lvl.pieces.length; i++) {
        totalPieceArea += lvl.pieces[i].cells.length;
      }
      lvl.emptyArea = emptyArea;
      lvl.totalPieceArea = totalPieceArea;
      lvl.hasLeftover = totalPieceArea > emptyArea;
    });
  });

  const api = {
    ZONES,
    normalizeCells,
    getBounds,
    rotateCellsCW,
    cellsKey,
    getUniqueRotations,
    getConnectedComponents,
    applyCut,
    getCutLines,
    solveTiling,
    solvePuzzleWithCuts,
  };

  if (global) {
    global.BlockPuzzleLevels = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
