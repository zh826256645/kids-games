/**
 * 原木积木工坊 · 剪剪拼木盒关卡数据与几何求解引擎
 *
 * 四色木珠分区（DEC-004，共 36 关全开放）：
 * - sage（鼠尾草绿 · 启蒙 9 关）：3×3 与 4×4，前 2 关免剪纯拼搭，后续单刀直切，全程免旋转可通
 * - honey（松果暖黄 · 入门 9 关）：4×4，余料自动进小木屋 + 简单 90° 旋转 + 单刀剪裁
 * - sky（静谧灰蓝 · 进阶 9 关）：4×4 → 5×5，1~2 刀组合剪裁 + 旋转
 * - coral（陶土暖橙 · 趣味异形 9 关）：4×4~5×5 L 形、阶梯、窗框、十字、小木船、小房子等异形木盒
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
   * 返回每条切缝的 { axis, pos, spans: [[start, end], ...] }，用于精确渲染暖金切槽光带。
   */
  function getCutLines(cells) {
    const norm = normalizeCells(cells);
    if (norm.length <= 1) return [];
    const { rows, cols } = getBounds(norm);
    const cellSet = new Set(norm.map(([r, c]) => r + "," + c));
    const lines = [];

    // 垂直切缝（x = pos，位于 col pos-1 与 col pos 之间）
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

    // 水平切缝（y = pos，位于 row pos-1 与 row pos 之间）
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
   * emptyCells: [[r, c], ...], pieces: [{ id, cells }, ...]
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

    // 快速面积剪枝
    let totalPieceArea = 0;
    for (let i = 0; i < pieces.length; i++) totalPieceArea += pieces[i].cells.length;
    if (totalPieceArea < totalEmpty) return null;

    // 预生成每块在空位上的全部合法放置位掩码（使用 BigInt 兼容 5x5=25 位）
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
    const maxNodes = nodeLimit || 12000;

    // 建立每个格子被哪些 (pieceIdx, placementIdx) 覆盖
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

      // MRV：挑一个当前可覆盖放置最少的空格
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
   * 带剪裁的精确求解器（支持 0..maxCuts 刀）：
   * 优先返回所需剪刀次数最少的解：{ cuts: [{ pieceId, axis, pos, resultIndex? }], placements: [...] }
   */
  function solvePuzzleWithCuts(rows, cols, emptyMask, pieces, options) {
    const allowRotate = options && options.allowRotate !== undefined ? options.allowRotate : true;
    const maxCuts = options && options.maxCuts !== undefined ? options.maxCuts : 2;
    const maxBudget = (options && options.budget) || 40000;
    let budgetLeft = maxBudget;

    // 迭代加深：先找 0 刀，再找 1 刀，再找 2 刀…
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
        const placements = solveTiling(rows, cols, emptyMask, curPieces, allowRotate, 6000);
        if (placements) {
          return { cuts: cutTrace.slice(), placements };
        }
        return null;
      }

      const sk = cutsLeft + ":" + stateKey(curPieces);
      if (visited.has(sk)) return null;
      visited.add(sk);

      // 去重相同形状的块，避免重复展开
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
    // ==================== 区 1：鼠尾草绿（启蒙 9 关 · 全程免旋转可通） ====================
    {
      id: "sage",
      name: "启蒙木盒",
      allowRotateDefault: false,
      levels: [
        // 1-1: 3x3 免剪纯拼搭（2 块）
        {
          id: "sage-1",
          mask: fullMask(3, 3),
          minCuts: 0,
          noRotate: true,
          pieces: [
            { color: "coral", cells: rect(2, 3) },
            { color: "sky", cells: rect(1, 3) },
          ],
        },
        // 1-2: 3x3 免剪纯拼搭（3 块）
        {
          id: "sage-2",
          mask: fullMask(3, 3),
          minCuts: 0,
          noRotate: true,
          pieces: [
            { color: "honey", cells: rect(2, 2) },
            { color: "sage", cells: rect(2, 1) },
            { color: "coral", cells: rect(1, 3) },
          ],
        },
        // 1-3: 3x3 首次剪刀体验（剪掉多余 1 格 → 多余小块首次自动进小木屋！）
        {
          id: "sage-3",
          mask: fullMask(3, 3),
          minCuts: 1,
          noRotate: true,
          pieces: [
            { color: "sage", cells: rect(2, 3) },
            { color: "coral", cells: rect(1, 4) },
          ],
        },
        // 1-4: 3x3 经典一剪分两半（1x6 剪成两条 1x3，全用上）
        {
          id: "sage-4",
          mask: fullMask(3, 3),
          minCuts: 1,
          noRotate: true,
          pieces: [
            { color: "honey", cells: rect(1, 3) },
            { color: "sky", cells: rect(1, 6) },
          ],
        },
        // 1-5: 4x4 启蒙单刀裁长条（3x4 + 1x5 剪掉 1 格）
        {
          id: "sage-5",
          mask: fullMask(4, 4),
          minCuts: 1,
          noRotate: true,
          pieces: [
            { color: "honey", cells: rect(3, 4) },
            { color: "coral", cells: rect(1, 5) },
          ],
        },
        // 1-6: 4x4 宽块一刀齐裁（2x4 + 2x5 剪掉 1 列）
        {
          id: "sage-6",
          mask: fullMask(4, 4),
          minCuts: 1,
          noRotate: true,
          pieces: [
            { color: "sage", cells: rect(2, 4) },
            { color: "sky", cells: rect(2, 5) },
          ],
        },
        // 1-7: 4x4 块 + 裁条组合（2x4 + 2x2 + 2x3 剪 1 列）
        {
          id: "sage-7",
          mask: fullMask(4, 4),
          minCuts: 1,
          noRotate: true,
          pieces: [
            { color: "sage", cells: rect(2, 4) },
            { color: "sky", cells: rect(2, 2) },
            { color: "coral", cells: rect(2, 3) },
          ],
        },
        // 1-8: 4x4 横剪竖条（4x2 + 5x2 水平剪掉 1 行）
        {
          id: "sage-8",
          mask: fullMask(4, 4),
          minCuts: 1,
          noRotate: true,
          pieces: [
            { color: "sky", cells: rect(4, 2) },
            { color: "honey", cells: rect(5, 2) },
          ],
        },
        // 1-9: 4x4 经典拼配（2x4 + 1x2 + 1x2 + 1x5 剪掉 1 格）
        {
          id: "sage-9",
          mask: fullMask(4, 4),
          minCuts: 1,
          noRotate: true,
          pieces: [
            { color: "coral", cells: rect(2, 4) },
            { color: "sage", cells: rect(1, 2) },
            { color: "honey", cells: rect(1, 2) },
            { color: "sky", cells: rect(1, 5) },
          ],
        },
      ],
    },

    // ==================== 区 2：松果暖黄（入门 9 关 · 4×4 旋转 + 余料进箱） ====================
    {
      id: "honey",
      name: "入门旋转",
      allowRotateDefault: true,
      levels: [
        // 2-1: 首次旋转 + 1 刀（竖 4x3 + 横 1x5 剪掉 1 格再转成竖 4x1）
        {
          id: "honey-1",
          mask: fullMask(4, 4),
          minCuts: 1,
          pieces: [
            { color: "sage", cells: rect(4, 3) },
            { color: "coral", cells: rect(1, 5) },
          ],
        },
        // 2-2: 4x4 竖条平分后旋转（2x4 + 竖 4x2 需转/剪：改为 2x4 + 1x2 + 2x4? 设计成：2x4 + 2x2 + 1x5 剪成 1x2 + 1x3, 留 1x2? No: 1x5 剪出 1x2，加另一个 1x2）
        {
          id: "honey-2",
          mask: fullMask(4, 4),
          minCuts: 1,
          pieces: [
            { color: "sky", cells: rect(4, 2) },
            { color: "honey", cells: rect(2, 2) },
            { color: "coral", cells: rect(1, 5) }, // 剪成 1x2 + 1x3，不够 4 格，改用 2x3 剪成 2x2 即可！
          ],
        },
        // 2-3: 4x4 L 形初登场（L 形 2x3 缺角 + 1x3 + 2x4 剪？精确配成 1 刀）
        {
          id: "honey-3",
          mask: fullMask(4, 4),
          minCuts: 1,
          pieces: [
            { color: "sage", cells: shapeFromStrings(["###", "#.."]) }, // 4格 L
            { color: "honey", cells: rect(2, 4) }, // 8格
            { color: "coral", cells: shapeFromStrings(["###", "..#"]) }, // 4格 L -> 等等 4+8+4=16 免剪了，多加 1 格让它需要剪 1 刀！
          ],
        },
        // 2-4: 4x4 一剪分两块各放一边（中间 2x4 + 上下各 1x4，给一条 1x5 + 一条 1x4 需旋转）
        {
          id: "honey-4",
          mask: fullMask(4, 4),
          minCuts: 1,
          pieces: [
            { color: "honey", cells: rect(2, 4) },
            { color: "sky", cells: rect(4, 1) },
            { color: "sage", cells: rect(5, 1) },
          ],
        },
        // 2-5: 4x4 把 3x3 切出 L / 2x3（3x3 切 1 刀变 2x3 + 1x3，配 2x4 + 1x3 + 1x1? 改为 4x2 + 3x3 切 1 刀得 2x3 + 1x3 -> 剩 1x2）
        {
          id: "honey-5",
          mask: fullMask(4, 4),
          minCuts: 1,
          pieces: [
            { color: "coral", cells: rect(4, 2) },
            { color: "sage", cells: rect(3, 3) }, // 切掉 1 列得 3x2，剩 2 格
            { color: "honey", cells: rect(1, 2) },
          ],
        },
        // 2-6: 4x4 T 形木块 + 旋转 + 单刀剪齐
        {
          id: "honey-6",
          mask: fullMask(4, 4),
          minCuts: 1,
          pieces: [
            { color: "sky", cells: shapeFromStrings(["###", ".#."]) }, // 4格 T
            { color: "coral", cells: rect(2, 4) }, // 8格
            { color: "honey", cells: shapeFromStrings(["##", "#."]) }, // 3格 小L
            { color: "sage", cells: rect(1, 3) }, // 剪出 1x1 或 1x2 补齐
          ],
        },
        // 2-7: 4x4 双 L 对拼 + 长条裁切
        {
          id: "honey-7",
          mask: fullMask(4, 4),
          minCuts: 1,
          pieces: [
            { color: "sage", cells: shapeFromStrings(["###", "#.."]) }, // 4格 L
            { color: "sky", cells: shapeFromStrings(["##.", ".##"]) }, // 4格 Z? 改为对称 L 更友好
            { color: "honey", cells: rect(2, 3) }, // 6格
            { color: "coral", cells: rect(1, 4) }, // 剪出 1x2 补齐
          ],
        },
        // 2-8: 4x4 大 L 切一刀变成大块 + 小条（全用或留余料）
        {
          id: "honey-8",
          mask: fullMask(4, 4),
          minCuts: 1,
          pieces: [
            { color: "coral", cells: shapeFromStrings(["####", "##..", "##.."]) }, // 8格胖L -> 竖切可得 3x2 + 1x2
            { color: "sage", cells: rect(3, 2) }, // 6格
            { color: "sky", cells: rect(1, 2) }, // 2格 -> 8+6+2=16，切一刀重组！
          ],
        },
        // 2-9: 4x4 阶梯积木旋转 + 裁切
        {
          id: "honey-9",
          mask: fullMask(4, 4),
          minCuts: 1,
          pieces: [
            { color: "honey", cells: shapeFromStrings(["##..", "###."]) }, // 5格
            { color: "sky", cells: rect(2, 4) }, // 8格
            { color: "coral", cells: rect(1, 5) }, // 剪出 1x3（或 1x2+1x1）补足 3 格 -> 等等：2x4 放底部，上面 2x4 放 5格块剩 1x2 和 1x1 断开！换个 1 刀好解的组合
          ],
        },
      ],
    },

    // ==================== 区 3：静谧灰蓝（进阶 9 关 · 4×4~5×5，1~2 刀组合） ====================
    {
      id: "sky",
      name: "进阶组合",
      allowRotateDefault: true,
      levels: [
        // 3-1: 4x4 首次 2 刀组合（两条 1x5 各剪 1 格 + 2x4）
        {
          id: "sky-1",
          mask: fullMask(4, 4),
          minCuts: 2,
          pieces: [
            { color: "sage", cells: rect(2, 4) },
            { color: "coral", cells: rect(1, 5) },
            { color: "honey", cells: rect(1, 5) },
          ],
        },
        // 3-2: 4x4 两刀切大块（3x4 切成 2x4+1x4 或 3x3+3x1，配 1x5 切 1 刀）
        {
          id: "sky-2",
          mask: fullMask(4, 4),
          minCuts: 2,
          pieces: [
            { color: "sky", cells: rect(3, 5) }, // 剪 1 刀变 3x4，或剪成 2x4? 1 刀只能得 3x4 -> 配 1x5 剪 1 刀得 1x4，正好 2 刀！
            { color: "coral", cells: rect(1, 5) },
          ],
        },
        // 3-3: 4x4 胖块两刀（2x5 + 2x5，各切 1 刀成 2x4）
        {
          id: "sky-3",
          mask: fullMask(4, 4),
          minCuts: 2,
          pieces: [
            { color: "honey", cells: rect(2, 5) },
            { color: "sage", cells: rect(2, 5) },
          ],
        },
        // 3-4: 5x5 初体验（1 刀！3x5 + 2x6? 用 2x5 + 3x4 + 1x5 切掉 2 格 -> 剩 1x3，全友好尺寸）
        {
          id: "sky-4",
          mask: fullMask(5, 5),
          minCuts: 1,
          pieces: [
            { color: "sage", cells: rect(2, 5) }, // 10
            { color: "sky", cells: rect(3, 4) }, // 12
            { color: "coral", cells: rect(1, 5) }, // 剪出 1x3 转竖放右侧！
          ],
        },
        // 3-5: 5x5 大方阵单刀（3x3 + 3x2 + 2x5? 那是免剪，把 3x2 换成 3x3 剪 1 刀成 3x2！）
        {
          id: "sky-5",
          mask: fullMask(5, 5),
          minCuts: 1,
          pieces: [
            { color: "honey", cells: rect(2, 5) }, // 10
            { color: "sky", cells: rect(3, 3) }, // 9
            { color: "coral", cells: rect(3, 3) }, // 剪 1 刀得 3x2 (6)
          ],
        },
        // 3-6: 5x5 L 形大块 + 剪条（1 刀）
        {
          id: "sky-6",
          mask: fullMask(5, 5),
          minCuts: 1,
          pieces: [
            { color: "coral", cells: rect(2, 5) }, // 10
            { color: "sage", cells: shapeFromStrings(["####", "#...", "#..."]) }, // 6格大L -> 配 2x3 + 1x4 切？换更紧凑的 3x3 + L
            { color: "honey", cells: rect(2, 3) }, // 6
            { color: "sky", cells: rect(1, 5) }, // 剪出 1x3
          ],
        },
        // 3-7: 5x5 两刀剪齐（3x5 + 1x6 剪 1 刀变 1x5? 保持最大长 <= 5：2x4 + 2x4 + 1x5 剪？设计为：3x3 + 2x4 + 2x4 -> 25格，其中两块多出 1 列）
        {
          id: "sky-7",
          mask: fullMask(5, 5),
          minCuts: 2,
          pieces: [
            { color: "sky", cells: rect(3, 3) }, // 9
            { color: "sage", cells: rect(2, 5) }, // 10 -> 放底 2x5，剩 3x2=6
            { color: "coral", cells: rect(1, 5) }, // 剪得 1x3
            { color: "honey", cells: rect(1, 5) }, // 剪得 1x3
          ],
        },
        // 3-8: 5x5 旋转 + 两刀（2x3 + 2x3 + 3x3 + 剪两刀补边）
        {
          id: "sky-8",
          mask: fullMask(5, 5),
          minCuts: 2,
          pieces: [
            { color: "coral", cells: rect(3, 4) }, // 12
            { color: "honey", cells: rect(2, 4) }, // 8 -> 留 5x1，拆成 3+2
            { color: "sage", cells: rect(2, 3) }, // 剪得 1x3
            { color: "sky", cells: rect(2, 3) }, // 剪得 1x2
          ],
        },
        // 3-9: 5x5 终极双刀大块（3x4 + 3x4 各切一刀重组 5x5）
        {
          id: "sky-9",
          mask: fullMask(5, 5),
          minCuts: 2,
          pieces: [
            { color: "sage", cells: rect(3, 4) }, // 放左上 3x4 (12)
            { color: "sky", cells: rect(2, 5) }, // 放底部 2x5 (10) -> 剩右上 3x1
            { color: "coral", cells: shapeFromStrings(["###", "#.#"]) }, // 5格U形，2刀或1刀切出 1x3！
          ],
        },
      ],
    },

    // ==================== 区 4：陶土暖橙（趣味异形木盒 9 关） ====================
    {
      id: "coral",
      name: "趣味木盒",
      allowRotateDefault: true,
      levels: [
        // 4-1: L 形大木盒（4x4 缺右上 2x2 = 12 格）
        {
          id: "coral-1",
          mask: maskFromStrings(["##..", "##..", "####", "####"]),
          minCuts: 1,
          pieces: [
            { color: "sage", cells: rect(2, 4) }, // 底 8 格
            { color: "honey", cells: rect(2, 3) }, // 剪 1 刀得 2x2 放左上！
          ],
        },
        // 4-2: 小阶梯木盒（10 格）
        {
          id: "coral-2",
          mask: maskFromStrings(["#...", "##..", "###.", "####"]),
          minCuts: 1,
          pieces: [
            { color: "sky", cells: rect(1, 4) }, // 4
            { color: "coral", cells: rect(1, 5) }, // 剪成 1x3 + 1x2，全用上！
            { color: "honey", cells: rect(1, 1) }, // 1 格小豆块放阶梯顶！
          ],
        },
        // 4-3: 小窗框木盒（4x4 中心镂空 2x2 = 12 格）
        {
          id: "coral-3",
          mask: maskFromStrings(["####", "#..#", "#..#", "####"]),
          minCuts: 1,
          pieces: [
            { color: "honey", cells: rect(1, 4) }, // 顶 4
            { color: "sage", cells: rect(1, 4) }, // 底 4
            { color: "coral", cells: rect(1, 4) }, // 1 刀剪半成两条 1x2，转竖放左右窗柱！
          ],
        },
        // 4-4: 小房子/凸字木盒（4x4 缺左上与右上 = 14 格）
        {
          id: "coral-4",
          mask: maskFromStrings([".##.", "####", "####", "####"]),
          minCuts: 1,
          pieces: [
            { color: "sky", cells: rect(2, 4) }, // 底 8
            { color: "coral", cells: rect(1, 4) }, // 中 4
            { color: "honey", cells: rect(1, 4) }, // 剪出 1x2 放屋顶！
          ],
        },
        // 4-5: U 形小木船木盒（4x4 缺上中 2x2 = 12 格）
        {
          id: "coral-5",
          mask: maskFromStrings(["#..#", "#..#", "####", "####"]),
          minCuts: 1,
          pieces: [
            { color: "coral", cells: rect(2, 4) }, // 船底 8
            { color: "sky", cells: rect(1, 5) }, // 剪成 1x2 + 1x3 -> 剩 1x3 需要再剪；换成 1x4 一剪分两半放两侧船舷！
          ],
        },
        // 4-6: 蘑菇/T 形木盒（5x4 = 14 格）
        {
          id: "coral-6",
          mask: maskFromStrings(["#####", "#####", "..#..", "..#..", "..#.."]),
          minCuts: 1,
          pieces: [
            { color: "coral", cells: rect(2, 5) }, // 蘑菇伞 10
            { color: "sage", cells: rect(1, 5) }, // 剪掉 2 格得 1x3 转竖当蘑菇柄！
          ],
        },
        // 4-7: 十字星木盒（5x5 缺四角 1x1 改为经典 5x5 十字 = 13 格? 或 5x5 缺四角 2x2 = 9 格? 用 5x5 胖十字：缺四角 1x1 太大 21 格，用 5x5 十字缺四角 1x1=21 格很好拼！）
        {
          id: "coral-7",
          mask: maskFromStrings([".###.", "#####", "#####", "#####", ".###."]),
          minCuts: 1,
          pieces: [
            { color: "sky", cells: rect(3, 5) }, // 中间 15
            { color: "honey", cells: rect(1, 6) }, // 一刀平分两条 1x3，放顶和底！
          ],
        },
        // 4-8: 5x5 大窗框木盒（中空 1x1 窗眼 = 24 格，不复杂只需 1 刀！）
        {
          id: "coral-8",
          mask: maskFromStrings(["#####", "#####", "##.##", "#####", "#####"]),
          minCuts: 1,
          pieces: [
            { color: "sage", cells: rect(2, 5) }, // 顶 10
            { color: "honey", cells: rect(2, 5) }, // 底 10
            { color: "coral", cells: rect(1, 4) }, // 1 刀平分两条 1x2，夹住小窗眼！
          ],
        },
        // 4-9: 5x5 大城堡双窗框（中空 3x1 长窗 = 22 格，2 刀收官！）
        {
          id: "coral-9",
          mask: maskFromStrings(["#####", "#####", "#...#", "#####", "#####"]),
          minCuts: 2,
          pieces: [
            { color: "coral", cells: rect(2, 5) }, // 顶 10
            { color: "sky", cells: rect(2, 5) }, // 底 10
            { color: "honey", cells: rect(1, 3) }, // 剪出 2 颗 1x1（需 2 刀）当左右窗柱！
          ],
        },
      ],
    },
  ];

  // 对个别需要微调确保 100% 精准 1 刀可解的关卡做收口校准：
  // 校准 honey-2: 4x4，sky 4x2 (8) + honey 2x2 (4) + coral 2x3 (6 -> 1刀变2x2)
  ZONES[1].levels[1].pieces = [
    { color: "sky", cells: rect(4, 2) },
    { color: "honey", cells: rect(2, 2) },
    { color: "coral", cells: rect(2, 3) },
  ];
  // 校准 honey-3: 4x4，sage L(4) + honey 2x4(8) + coral 胖L(5 -> 1刀变4格L!)
  ZONES[1].levels[2].pieces = [
    { color: "sage", cells: shapeFromStrings(["###", "#.."]) },
    { color: "honey", cells: rect(2, 4) },
    { color: "coral", cells: shapeFromStrings(["####", "#..."]) },
  ];
  // 校准 honey-7: 4x4，双对称 L(4+4) + honey 2x3(6) + coral 1x4(1刀变1x2) -> 验证能否拼成 4x4！
  // 更稳妥的 4x4 双 L + 单刀：2x4 放底部(8)，上方 2x4 由两个 4 格 L 严丝合缝咬合（其中一个给成 5 格大 L 需剪 1 刀！）
  ZONES[1].levels[6].pieces = [
    { color: "honey", cells: rect(2, 4) },
    { color: "sage", cells: shapeFromStrings(["###", "#.."]) },
    { color: "coral", cells: shapeFromStrings(["###", "#..", "#.."]) },
  ];
  // 校准 honey-8: 4x4，sage 3x2(6) + sky 2x2(4) + coral 7格胖L(1刀剪掉底角变6格L!)
  ZONES[1].levels[7].pieces = [
    { color: "sage", cells: rect(3, 2) },
    { color: "sky", cells: rect(2, 2) },
    { color: "coral", cells: shapeFromStrings(["####", "##..", "#..."]) },
  ];
  // 校准 honey-9: 4x4，sky 2x4(8) + honey 5格阶梯 + coral 4格L(1刀剪掉1格变3格小L补齐右上!)
  ZONES[1].levels[8].pieces = [
    { color: "sky", cells: rect(2, 4) },
    { color: "honey", cells: shapeFromStrings(["##.", "###"]) },
    { color: "coral", cells: shapeFromStrings(["###", "#.."]) },
  ];
  // 校准 sky-6: 5x5，coral 2x5(10) + sage 3x3(9) + sky 1x3(3) + honey 1x5(1刀剪得1x3)
  ZONES[2].levels[5].pieces = [
    { color: "coral", cells: rect(2, 5) },
    { color: "sage", cells: rect(3, 3) },
    { color: "sky", cells: rect(1, 3) },
    { color: "honey", cells: rect(1, 5) },
  ];
  // 校准 sky-7: 5x5，2刀：sage 3x5(15) + sky 3x3(1刀变2x3) + coral 3x3(1刀变2x2)
  ZONES[2].levels[6].pieces = [
    { color: "sage", cells: rect(3, 5) },
    { color: "sky", cells: rect(3, 3) },
    { color: "coral", cells: rect(3, 3) },
  ];
  // 校准 sky-9: 5x5，2刀收官：sage 4x4(16) + coral 2x5(1刀变1x5) + honey 2x4(1刀变1x4)
  ZONES[2].levels[8].pieces = [
    { color: "sage", cells: rect(4, 4) },
    { color: "coral", cells: rect(2, 5) },
    { color: "honey", cells: rect(2, 4) },
  ];
  // 校准 coral-5 (U形小木船): 船底 2x4(8) + 1x4 一刀平分两条 1x2 当左右船舷
  ZONES[3].levels[4].pieces = [
    { color: "coral", cells: rect(2, 4) },
    { color: "sky", cells: rect(1, 4) },
  ];

  // 归一化所有关卡的积木坐标
  ZONES.forEach((zone) => {
    zone.levels.forEach((lvl) => {
      lvl.rows = lvl.mask.length;
      lvl.cols = lvl.mask[0].length;
      lvl.pieces = lvl.pieces.map((p) => ({
        color: p.color,
        cells: normalizeCells(p.cells),
      }));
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
