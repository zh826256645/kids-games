/**
 * 原木积木工坊 · 旋转磁性钓鱼盘纯矢量原木美术资产
 * 严格遵循低饱和暖木配色（鼠尾草绿 / 焦糖暖橙 / 奶油白）与零文字原则。
 */
(function attachFishingAssets(global) {
  "use strict";

  const FISH_PALETTES = {
    sage: {
      body: "#8DAE82",
      bodyHi: "#A9C69E",
      bodyShade: "#6D8E63",
      stroke: "#4A6243",
      fin: "#75976B",
      mouthInner: "#7D4135",
      mouthDeep: "#5E2D24",
      cheek: "#E7A08E",
    },
    caramel: {
      body: "#DC8665",
      bodyHi: "#EDA588",
      bodyShade: "#B76346",
      stroke: "#6D3A28",
      fin: "#C87152",
      mouthInner: "#863A2B",
      mouthDeep: "#63271B",
      cheek: "#F4C29F",
    },
    cream: {
      body: "#F2E9DB",
      bodyHi: "#FFFBF4",
      bodyShade: "#D6C6B0",
      stroke: "#6B5039",
      fin: "#E2D3BD",
      mouthInner: "#8E4B3B",
      mouthDeep: "#6A3427",
      cheek: "#E8A692",
    },
  };

  /**
   * 构造搞怪眼睛 SVG（swirl: 螺旋晕晕眼 / wide: 俏皮圆豆眼 / sleepy: 眯眯搞怪眼）
   */
  function getEyeSvg(style, cx, cy, strokeColor, flip) {
    const dir = flip ? -1 : 1;
    if (style === "swirl") {
      return `
        <g transform="translate(${cx} ${cy}) scale(${dir} 1)">
          <circle cx="0" cy="0" r="6.4" fill="#FFFBF2" stroke="${strokeColor}" stroke-width="1.8" />
          <path d="M0 -0.4 C1.8 -0.4 2.4 1.8 0.4 2.6 C-2.2 3.4 -3.6 0.4 -2.2 -2 C-0.4 -4.5 3.8 -3.4 4.2 0.2"
                fill="none" stroke="${strokeColor}" stroke-width="1.75" stroke-linecap="round" />
        </g>
      `;
    }
    if (style === "sleepy") {
      return `
        <g transform="translate(${cx} ${cy})">
          <rect x="-6.2" y="-4.5" width="12.4" height="9.2" rx="4.4" fill="#FFFBF2" stroke="${strokeColor}" stroke-width="1.8" />
          <circle cx="${flip ? -1.4 : 1.4}" cy="1" r="2.7" fill="${strokeColor}" />
          <path d="M-6.4 -1.4 L6.4 -1.4" stroke="${strokeColor}" stroke-width="2.1" stroke-linecap="round" />
        </g>
      `;
    }
    // wide goofy eyes
    return `
      <g transform="translate(${cx} ${cy})">
        <circle cx="0" cy="0" r="6.3" fill="#FFFBF2" stroke="${strokeColor}" stroke-width="1.8" />
        <circle cx="${flip ? -1.4 : 1.4}" cy="0.4" r="3" fill="${strokeColor}" />
        <circle cx="${flip ? -2.4 : 0.4}" cy="-1" r="1.15" fill="#FFFFFF" />
      </g>
    `;
  }

  /**
   * 单条圆润立体木玩小鱼 SVG（同时含闭嘴态与张嘴态图层，由 JS 根据 openAmount 平滑切换）
   * viewBox: 0 0 100 100，鱼头朝上/前，便于从鱼盘上方看清张嘴与银磁点
   */
  function getPondFishSvg(colorKey, eyeStyle) {
    const p = FISH_PALETTES[colorKey] || FISH_PALETTES.sage;
    return `
      <svg class="fish-svg" viewBox="0 0 100 100" fill="none" aria-hidden="true">
        <!-- 槽底投影 -->
        <ellipse cx="50" cy="56" rx="34" ry="30" fill="#5A3F23" opacity="0.22" />

        <!-- 尾鳍与侧鳍（从鱼身下方探出） -->
        <path class="fish-tail" d="M40 76 L31 92 Q50 86 69 92 L60 76 Z" fill="${p.fin}" stroke="${p.stroke}" stroke-width="2.8" stroke-linejoin="round" />
        <ellipse cx="19" cy="57" rx="8.5" ry="5.2" transform="rotate(-22 19 57)" fill="${p.fin}" stroke="${p.stroke}" stroke-width="2.4" />
        <ellipse cx="81" cy="57" rx="8.5" ry="5.2" transform="rotate(22 81 57)" fill="${p.fin}" stroke="${p.stroke}" stroke-width="2.4" />

        <!-- 圆滚滚木质鱼身底色与高光 -->
        <ellipse cx="50" cy="52" rx="32" ry="30" fill="${p.bodyShade}" />
        <ellipse cx="50" cy="49" rx="31.5" ry="29.2" fill="${p.body}" stroke="${p.stroke}" stroke-width="3" />
        <path d="M27 36 Q50 22 73 36" stroke="${p.bodyHi}" stroke-width="5.5" stroke-linecap="round" opacity="0.55" />

        <!-- 鳞片微雕纹理 -->
        <path d="M38 66 Q43 70 48 66 M52 66 Q57 70 62 66 M45 72 Q50 76 55 72"
              stroke="${p.stroke}" stroke-opacity="0.24" stroke-width="2.1" stroke-linecap="round" />

        <!-- 闭嘴层：憨萌微笑嘴线 -->
        <g class="fish-closed-mouth">
          <ellipse cx="29" cy="44" rx="5.2" ry="3" fill="${p.cheek}" opacity="0.55" />
          <ellipse cx="71" cy="44" rx="5.2" ry="3" fill="${p.cheek}" opacity="0.55" />
          <path d="M38 35 Q50 28 62 35" stroke="${p.stroke}" stroke-width="3.1" stroke-linecap="round" />
        </g>

        <!-- 张嘴层：大嘴 + 锯齿白牙 + 银色金属磁铁点 -->
        <g class="fish-open-mouth">
          <!-- 张开的口腔深井 -->
          <ellipse cx="50" cy="36" rx="21.5" ry="16.5" fill="${p.mouthInner}" stroke="${p.stroke}" stroke-width="2.8" />
          <ellipse cx="50" cy="39" rx="16.5" ry="11.5" fill="${p.mouthDeep}" />

          <!-- 上下可爱钝齿 -->
          <path d="M32 32 L36 37.5 L40 31.5 L45 37 L50 31 L55 37 L60 31.5 L64 37.5 L68 32"
                fill="#FFFDF6" stroke="${p.stroke}" stroke-width="1.3" stroke-linejoin="round" />
          <path d="M35 45 L39 40.5 L43 46 L48 41.5 L52 41.5 L57 46 L61 40.5 L65 45"
                fill="#FFFDF6" stroke="${p.stroke}" stroke-width="1.2" stroke-linejoin="round" opacity="0.92" />

          <!-- 口腔中央银色金属磁铁圆片 -->
          <circle class="fish-magnet-glow" cx="50" cy="39" r="10.2" fill="#FFF9E6" opacity="0.28" />
          <circle cx="50" cy="39" r="6.6" fill="#CBD5DB" stroke="#5A6972" stroke-width="2" />
          <circle cx="48.2" cy="37.2" r="2.2" fill="#F8FCFF" />
        </g>

        <!-- 搞怪双眼（张嘴时稍微向两侧/下移以露大嘴，由 CSS transform 驱动） -->
        <g class="fish-eyes">
          ${getEyeSvg(eyeStyle, 33, 55, p.stroke, false)}
          ${getEyeSvg(eyeStyle, 67, 55, p.stroke, true)}
        </g>
      </svg>
    `;
  }

  /**
   * 侧身小鱼 SVG（用于回槽抛物线动画 & 桶内堆叠的收获小鱼）
   */
  function getMiniFishSvg(colorKey, eyeStyle) {
    const p = FISH_PALETTES[colorKey] || FISH_PALETTES.sage;
    return `
      <svg viewBox="0 0 88 62" fill="none" aria-hidden="true">
        <path d="M18 31 L4 18 Q9 31 4 44 Z" fill="${p.fin}" stroke="${p.stroke}" stroke-width="2.6" stroke-linejoin="round" />
        <ellipse cx="47" cy="32" rx="28" ry="20" fill="${p.bodyShade}" />
        <ellipse cx="47" cy="30" rx="27.5" ry="19.2" fill="${p.body}" stroke="${p.stroke}" stroke-width="2.8" />
        <path d="M32 18 Q48 12 62 19" stroke="${p.bodyHi}" stroke-width="4" stroke-linecap="round" opacity="0.6" />
        <path d="M40 31 Q44 35 48 31 M47 36 Q51 40 55 36" stroke="${p.stroke}" stroke-opacity="0.26" stroke-width="2" stroke-linecap="round" />
        <!-- 开心弯弯笑嘴 -->
        <path d="M64 34 Q69 38 74 34" stroke="${p.stroke}" stroke-width="2.5" stroke-linecap="round" />
        <ellipse cx="62" cy="36" rx="3.8" ry="2.2" fill="${p.cheek}" opacity="0.58" />
        ${getEyeSvg(eyeStyle, 59, 24, p.stroke, false)}
      </svg>
    `;
  }

  /**
   * 垂直悬垂小鱼内部矢量（锚点 (0, 0) 为被磁钩吸住的鱼嘴，尾巴朝下可实时摆动）
   * 高度还原方案 B 确认参考图：嘴朝上紧贴银磁片、圆润木玩鱼身与双侧小鳍、底部动态摆尾。
   */
  function getHangingFishInnerSvg(colorKey, eyeStyle, tailAngleDeg) {
    const p = FISH_PALETTES[colorKey] || FISH_PALETTES.sage;
    const tailRot = Number.isFinite(tailAngleDeg) ? tailAngleDeg : 0;
    const finFlutter = tailRot * 0.35;
    return `
      <!-- 动态摆动尾鳍（绕鱼尾根部摆动） -->
      <g transform="translate(0 54) rotate(${tailRot.toFixed(1)})">
        <path d="M-8 0 L-19 20 Q0 13 19 20 L8 0 Z" fill="${p.fin}" stroke="${p.stroke}" stroke-width="2.8" stroke-linejoin="round" />
        <path d="M0 3 L0 14 M-7 5 L-11 15 M7 5 L11 15" stroke="${p.stroke}" stroke-opacity="0.28" stroke-width="1.8" stroke-linecap="round" />
      </g>

      <!-- 左右侧鳍随摆尾轻扇 -->
      <g transform="translate(-20 33) rotate(${(-18 + finFlutter).toFixed(1)})">
        <ellipse cx="-5" cy="2" rx="8.5" ry="5.2" fill="${p.fin}" stroke="${p.stroke}" stroke-width="2.5" />
      </g>
      <g transform="translate(20 33) rotate(${(18 - finFlutter).toFixed(1)})">
        <ellipse cx="5" cy="2" rx="8.5" ry="5.2" fill="${p.fin}" stroke="${p.stroke}" stroke-width="2.5" />
      </g>

      <!-- 圆润垂吊原木鱼身（嘴朝上、肚圆润） -->
      <path d="M0 2 C15 2 24 16 23 34 C22 48 13 56 0 58 C-13 56 -22 48 -23 34 C-24 16 -15 2 0 2 Z"
            fill="${p.bodyShade}" />
      <path d="M0 1 C14.5 1 23 15 22 32.5 C21 46 12.5 54 0 56 C-12.5 54 -21 46 -22 32.5 C-23 15 -14.5 1 0 1 Z"
            fill="${p.body}" stroke="${p.stroke}" stroke-width="3" stroke-linejoin="round" />

      <!-- 柔和木质高光与浅刻鳞纹 -->
      <path d="M-11 14 Q-15 27 -10 40" stroke="${p.bodyHi}" stroke-width="4.5" stroke-linecap="round" opacity="0.58" />
      <path d="M-8 34 Q-4 38 0 34 M0 34 Q4 38 8 34 M-5 42 Q0 46 5 42"
            stroke="${p.stroke}" stroke-opacity="0.25" stroke-width="2" stroke-linecap="round" />

      <!-- 顶部张开贴合磁铁的小圆嘴 -->
      <ellipse cx="0" cy="4.2" rx="8.2" ry="4.6" fill="${p.mouthInner}" stroke="${p.stroke}" stroke-width="2.4" />
      <ellipse cx="0" cy="3.6" rx="4.4" ry="2.2" fill="#CBD5DB" stroke="#5A6972" stroke-width="1.3" />

      <!-- 害羞腮红与搞怪双眼 -->
      <ellipse cx="-14" cy="24" rx="4" ry="2.4" fill="${p.cheek}" opacity="0.6" />
      <ellipse cx="14" cy="24" rx="4" ry="2.4" fill="${p.cheek}" opacity="0.6" />
      <g transform="scale(0.84)">
        ${getEyeSvg(eyeStyle, -11.5, 20, p.stroke, false)}
        ${getEyeSvg(eyeStyle, 11.5, 20, p.stroke, true)}
      </g>
    `;
  }

  /**
   * 独立垂直落桶小鱼 SVG（脱钩落入编织鱼桶时保持垂直下落连贯造型）
   */
  function getHangingFishSvg(colorKey, eyeStyle) {
    return `
      <svg viewBox="-34 -6 68 86" fill="none" aria-hidden="true">
        ${getHangingFishInnerSvg(colorKey, eyeStyle, 0)}
      </svg>
    `;
  }

  /**
   * 编织木篮鱼桶 SVG（handleTone: 'maple' | 'sage' | 'coral'）
   */
  function getBasketSvg(handleTone) {
    const handleColors = {
      maple: { fill: "#DFC8A6", stroke: "#7A5D41" },
      sage: { fill: "#8FAE84", stroke: "#4F6A46" },
      coral: { fill: "#DC856B", stroke: "#7D4331" },
    };
    const h = handleColors[handleTone] || handleColors.maple;
    return `
      <svg class="basket-svg" viewBox="0 0 144 136" fill="none" aria-hidden="true">
        <!-- 地面柔影 -->
        <ellipse cx="72" cy="122" rx="50" ry="10" fill="#6B5039" opacity="0.18" />
        <!-- 后侧圆弧木提手 -->
        <path d="M24 58 C24 16 120 16 120 58" stroke="${h.stroke}" stroke-width="13" stroke-linecap="round" />
        <path d="M24 58 C24 16 120 16 120 58" stroke="${h.fill}" stroke-width="7.5" stroke-linecap="round" />
        <!-- 篮口内部深影 -->
        <ellipse cx="72" cy="60" rx="50" ry="21" fill="#8C6E4D" stroke="#6B5039" stroke-width="3" />
        <ellipse cx="72" cy="63" rx="44" ry="16" fill="#73583B" />
        <!-- 篮身编织主体 -->
        <path d="M22 61 C22 61 28 106 38 115 C47 123 97 123 106 115 C116 106 122 61 122 61 C108 77 36 77 22 61 Z"
              fill="#DFC7A2" stroke="#6B5039" stroke-width="3.2" stroke-linejoin="round" />
        <!-- 编织斜纹质感 -->
        <path d="M30 73 Q72 86 114 73 M33 87 Q72 99 111 87 M37 101 Q72 111 107 101"
              stroke="#B29269" stroke-width="2.6" stroke-linecap="round" />
        <path d="M46 72 L42 115 M64 76 L62 119 M82 76 L84 119 M100 72 L104 115"
              stroke="#B29269" stroke-width="2.2" stroke-linecap="round" opacity="0.72" />
        <!-- 前侧编织粗滚边 -->
        <path d="M20 58 C34 78 110 78 124 58" stroke="#6B5039" stroke-width="11" stroke-linecap="round" />
        <path d="M20 58 C34 78 110 78 124 58" stroke="#EFE0C6" stroke-width="6.5" stroke-linecap="round" />
        <path d="M34 65 L40 69 M50 70 L56 72 M68 72 L75 72 M88 71 L94 69 M104 67 L110 64"
              stroke="#C5A780" stroke-width="2.2" stroke-linecap="round" />
      </svg>
    `;
  }

  /**
   * 桌边可点沙滩木玩配件集合
   */
  const PROP_SVGS = {
    windmill: `
      <svg class="prop-svg" viewBox="0 0 100 112" fill="none" aria-hidden="true">
        <ellipse cx="50" cy="100" rx="28" ry="8" fill="#6B5039" opacity="0.18" />
        <!-- 木塔底座 -->
        <rect x="26" y="88" width="48" height="12" rx="6" fill="#D4B78F" stroke="#6B5039" stroke-width="2.8" />
        <!-- 锥形木塔身 -->
        <path d="M32 90 L39 42 H61 L68 90 Z" fill="#E9C16D" stroke="#6B5039" stroke-width="3" stroke-linejoin="round" />
        <path d="M36 66 H64 M34 79 H66" stroke="#C59C48" stroke-width="2.2" />
        <!-- 小拱门 -->
        <path d="M44 90 V77 A6 6 0 0 1 56 77 V90 Z" fill="#8D6644" stroke="#6B5039" stroke-width="2.2" />
        <!-- 陶土暖橙塔顶 -->
        <path d="M36 44 C36 30 64 30 64 44 Z" fill="#DC856B" stroke="#6B5039" stroke-width="2.8" />
        <!-- 旋转四叶木风车扇叶 -->
        <g class="windmill-blades">
          <g transform="translate(50 42)">
            <g transform="rotate(30)">
              <rect x="-5.5" y="-38" width="11" height="32" rx="4" fill="#F2DEC0" stroke="#6B5039" stroke-width="2.4" />
              <line x1="0" y1="-35" x2="0" y2="-9" stroke="#C0A079" stroke-width="1.8" />
              <line x1="-4.5" y1="-26" x2="4.5" y2="-26" stroke="#C0A079" stroke-width="1.6" />
              <line x1="-4.5" y1="-17" x2="4.5" y2="-17" stroke="#C0A079" stroke-width="1.6" />

              <rect x="-5.5" y="6" width="11" height="32" rx="4" fill="#F2DEC0" stroke="#6B5039" stroke-width="2.4" />
              <line x1="0" y1="9" x2="0" y2="35" stroke="#C0A079" stroke-width="1.8" />
              <line x1="-4.5" y1="17" x2="4.5" y2="17" stroke="#C0A079" stroke-width="1.6" />
              <line x1="-4.5" y1="26" x2="4.5" y2="26" stroke="#C0A079" stroke-width="1.6" />

              <rect x="-38" y="-5.5" width="32" height="11" rx="4" fill="#E8CFA9" stroke="#6B5039" stroke-width="2.4" />
              <line x1="-35" y1="0" x2="-9" y2="0" stroke="#B7976F" stroke-width="1.8" />
              <line x1="-26" y1="-4.5" x2="-26" y2="4.5" stroke="#B7976F" stroke-width="1.6" />
              <line x1="-17" y1="-4.5" x2="-17" y2="4.5" stroke="#B7976F" stroke-width="1.6" />

              <rect x="6" y="-5.5" width="32" height="11" rx="4" fill="#E8CFA9" stroke="#6B5039" stroke-width="2.4" />
              <line x1="9" y1="0" x2="35" y2="0" stroke="#B7976F" stroke-width="1.8" />
              <line x1="17" y1="-4.5" x2="17" y2="4.5" stroke="#B7976F" stroke-width="1.6" />
              <line x1="26" y1="-4.5" x2="26" y2="4.5" stroke="#B7976F" stroke-width="1.6" />
            </g>
            <circle cx="0" cy="0" r="6.5" fill="#DC856B" stroke="#6B5039" stroke-width="2.4" />
            <circle cx="-1.5" cy="-1.5" r="1.8" fill="#FFF7EA" />
          </g>
        </g>
      </svg>
    `,

    sign: `
      <svg class="prop-svg" viewBox="0 0 88 88" fill="none" aria-hidden="true">
        <ellipse cx="44" cy="76" rx="18" ry="5.5" fill="#6B5039" opacity="0.18" />
        <!-- 木桩 -->
        <rect x="38" y="42" width="12" height="34" rx="5" fill="#C9A87E" stroke="#6B5039" stroke-width="2.8" />
        <!-- 可翻转的鼠尾草绿方向箭头木牌 -->
        <g class="sign-arrow-board">
          <path d="M16 20 H56 L74 33 L56 46 H16 A5 5 0 0 1 11 41 V25 A5 5 0 0 1 16 20 Z"
                fill="#8CAE82" stroke="#4D6846" stroke-width="3" stroke-linejoin="round" />
          <path d="M23 33 H54 M47 26 L55 33 L47 40" stroke="#F7F1E4" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" />
        </g>
      </svg>
    `,

    palm: `
      <svg class="prop-svg" viewBox="0 0 100 104" fill="none" aria-hidden="true">
        <ellipse cx="50" cy="92" rx="22" ry="7" fill="#6B5039" opacity="0.18" />
        <!-- 弯曲暖木树干 -->
        <path d="M44 90 Q46 66 52 44" stroke="#6B5039" stroke-width="15" stroke-linecap="round" />
        <path d="M44 90 Q46 66 52 44" stroke="#DFC092" stroke-width="9.5" stroke-linecap="round" />
        <path d="M41 78 L50 77 M43 66 L52 65 M46 54 L54 53" stroke="#B69365" stroke-width="2.2" stroke-linecap="round" />
        <!-- 椰树叶冠（点击摇晃） -->
        <g class="palm-crown">
          <path d="M51 42 C32 34 18 42 12 56 C24 52 38 50 51 46 Z" fill="#81A376" stroke="#4A6343" stroke-width="2.5" stroke-linejoin="round" />
          <path d="M51 42 C70 34 84 42 90 56 C78 52 64 50 51 46 Z" fill="#81A376" stroke="#4A6343" stroke-width="2.5" stroke-linejoin="round" />
          <path d="M51 42 C30 22 22 14 14 26 C26 28 38 35 51 43 Z" fill="#97B88B" stroke="#4A6343" stroke-width="2.5" stroke-linejoin="round" />
          <path d="M51 42 C72 22 80 14 88 26 C76 28 64 35 51 43 Z" fill="#97B88B" stroke="#4A6343" stroke-width="2.5" stroke-linejoin="round" />
          <path d="M51 42 C44 20 46 12 52 10 C59 14 60 26 52 42 Z" fill="#A5C49A" stroke="#4A6343" stroke-width="2.5" stroke-linejoin="round" />
          <!-- 小椰子 -->
          <circle cx="45" cy="48" r="5.5" fill="#B5754A" stroke="#6B4429" stroke-width="2.2" />
          <circle cx="56" cy="48" r="5.5" fill="#C98856" stroke="#6B4429" stroke-width="2.2" />
        </g>
      </svg>
    `,

    rainbow: `
      <svg class="prop-svg" viewBox="0 0 108 92" fill="none" aria-hidden="true">
        <ellipse cx="52" cy="80" rx="38" ry="7" fill="#6B5039" opacity="0.16" />
        <!-- 笑脸小太阳 -->
        <g class="sun-group">
          <g stroke="#E9C16D" stroke-width="4" stroke-linecap="round">
            <line x1="74" y1="10" x2="74" y2="17" />
            <line x1="92" y1="18" x2="87" y2="23" />
            <line x1="98" y1="35" x2="91" y2="35" />
            <line x1="56" y1="18" x2="61" y2="23" />
          </g>
          <circle cx="74" cy="34" r="16" fill="#F0C96E" stroke="#6B5039" stroke-width="2.8" />
          <circle class="sun-eye-l" cx="69.5" cy="32" r="2.1" fill="#6B5039" />
          <circle class="sun-eye-r" cx="78.5" cy="32" r="2.1" fill="#6B5039" />
          <path d="M70.5 38 Q74 41.5 77.5 38" stroke="#6B5039" stroke-width="2.2" stroke-linecap="round" />
        </g>
        <!-- 原木积木彩虹拱 -->
        <path d="M16 74 A36 36 0 0 1 88 74" stroke="#6B5039" stroke-width="16" stroke-linecap="round" />
        <path d="M16 74 A36 36 0 0 1 88 74" stroke="#DC856B" stroke-width="11" stroke-linecap="round" />
        <path d="M25 74 A27 27 0 0 1 79 74" stroke="#E9C16D" stroke-width="9.5" stroke-linecap="round" />
        <path d="M34 74 A18 18 0 0 1 70 74" stroke="#91B088" stroke-width="8.5" stroke-linecap="round" />
        <path d="M43 74 A9 9 0 0 1 61 74" stroke="#85ABC0" stroke-width="7" stroke-linecap="round" />
        <!-- 笑脸软云朵 -->
        <g transform="translate(56 54)">
          <path d="M10 24 H34 A8 8 0 0 0 36 9 A10 10 0 0 0 18 6 A8 8 0 0 0 10 24 Z"
                fill="#FAF4E8" stroke="#6B5039" stroke-width="2.5" stroke-linejoin="round" />
          <circle cx="19" cy="15.5" r="1.5" fill="#6B5039" />
          <circle cx="27" cy="15.5" r="1.5" fill="#6B5039" />
          <path d="M21 18.5 Q23 20.5 25 18.5" stroke="#6B5039" stroke-width="1.8" stroke-linecap="round" />
        </g>
      </svg>
    `,

    lifebuoy: `
      <svg class="prop-svg" viewBox="0 0 88 88" fill="none" aria-hidden="true">
        <ellipse cx="44" cy="73" rx="30" ry="9" fill="#6B5039" opacity="0.18" />
        <circle cx="44" cy="44" r="28" fill="#FAF3E6" stroke="#6B5039" stroke-width="3.2" />
        <!-- 4 段奶油黄条纹 -->
        <path d="M25 24 A27 27 0 0 1 44 17 L44 31 A13 13 0 0 0 35 35 Z" fill="#E9C16D" />
        <path d="M63 24 A27 27 0 0 1 71 44 L57 44 A13 13 0 0 0 53 35 Z" fill="#E9C16D" />
        <path d="M63 64 A27 27 0 0 1 44 71 L44 57 A13 13 0 0 0 53 53 Z" fill="#E9C16D" />
        <path d="M25 64 A27 27 0 0 1 17 44 L31 44 A13 13 0 0 0 35 53 Z" fill="#E9C16D" />
        <circle cx="44" cy="44" r="28" stroke="#6B5039" stroke-width="3.2" />
        <circle cx="44" cy="44" r="13.5" fill="#E5D1B3" stroke="#6B5039" stroke-width="3" />
      </svg>
    `,

    starfish: `
      <svg class="prop-svg" viewBox="0 0 84 84" fill="none" aria-hidden="true">
        <ellipse cx="42" cy="70" rx="24" ry="7" fill="#6B5039" opacity="0.16" />
        <path d="M42 12 L50 30 L70 32 L55 46 L59 66 L42 56 L25 66 L29 46 L14 32 L34 30 Z"
              fill="#F3DFB4" stroke="#6B5039" stroke-width="3" stroke-linejoin="round" />
        <circle cx="42" cy="41" r="3" fill="#D5AE67" />
        <circle cx="42" cy="28" r="2" fill="#D5AE67" />
        <circle cx="53" cy="39" r="2" fill="#D5AE67" />
        <circle cx="31" cy="39" r="2" fill="#D5AE67" />
        <circle cx="49" cy="52" r="2" fill="#D5AE67" />
        <circle cx="35" cy="52" r="2" fill="#D5AE67" />
      </svg>
    `,
  };

  /**
   * 满载小鱼的庆祝木篮 SVG（用于 2P 合作满盘庆祝卡片展示）
   */
  function getFullBasketSvg(handleTone) {
    const handleColors = {
      maple: { fill: "#DFC8A6", stroke: "#7A5D41" },
      sage: { fill: "#8FAE84", stroke: "#4F6A46" },
      coral: { fill: "#DC856B", stroke: "#7D4331" },
    };
    const h = handleColors[handleTone] || handleColors.maple;
    return `
      <svg class="basket-svg" viewBox="0 0 144 136" fill="none" aria-hidden="true">
        <ellipse cx="72" cy="122" rx="50" ry="10" fill="#6B5039" opacity="0.18" />
        <path d="M24 58 C24 16 120 16 120 58" stroke="${h.stroke}" stroke-width="13" stroke-linecap="round" />
        <path d="M24 58 C24 16 120 16 120 58" stroke="${h.fill}" stroke-width="7.5" stroke-linecap="round" />
        <ellipse cx="72" cy="60" rx="50" ry="21" fill="#8C6E4D" stroke="#6B5039" stroke-width="3" />
        <!-- 满篮堆叠的三色微笑小鱼 -->
        <g transform="translate(36 44) rotate(-14)">
          <ellipse cx="18" cy="14" rx="16" ry="11" fill="#8DAE82" stroke="#4A6243" stroke-width="2.4" />
          <circle cx="24" cy="11" r="2.1" fill="#4A6243" />
          <path d="M24 17 Q28 20 31 16" stroke="#4A6243" stroke-width="2" stroke-linecap="round" />
        </g>
        <g transform="translate(68 40) rotate(12)">
          <ellipse cx="18" cy="14" rx="16" ry="11" fill="#DC8665" stroke="#6D3A28" stroke-width="2.4" />
          <circle cx="12" cy="11" r="2.1" fill="#6D3A28" />
          <path d="M6 16 Q10 20 13 17" stroke="#6D3A28" stroke-width="2" stroke-linecap="round" />
        </g>
        <g transform="translate(52 48) rotate(-4)">
          <ellipse cx="18" cy="14" rx="16" ry="11" fill="#F2E9DB" stroke="#6B5039" stroke-width="2.4" />
          <circle cx="24" cy="11" r="2.1" fill="#6B5039" />
          <path d="M24 17 Q28 20 31 16" stroke="#6B5039" stroke-width="2" stroke-linecap="round" />
        </g>
        <path d="M22 61 C22 61 28 106 38 115 C47 123 97 123 106 115 C116 106 122 61 122 61 C108 77 36 77 22 61 Z"
              fill="#DFC7A2" stroke="#6B5039" stroke-width="3.2" stroke-linejoin="round" />
        <path d="M30 73 Q72 86 114 73 M33 87 Q72 99 111 87 M37 101 Q72 111 107 101"
              stroke="#B29269" stroke-width="2.6" stroke-linecap="round" />
        <path d="M46 72 L42 115 M64 76 L62 119 M82 76 L84 119 M100 72 L104 115"
              stroke="#B29269" stroke-width="2.2" stroke-linecap="round" opacity="0.72" />
        <path d="M20 58 C34 78 110 78 124 58" stroke="#6B5039" stroke-width="11" stroke-linecap="round" />
        <path d="M20 58 C34 78 110 78 124 58" stroke="#EFE0C6" stroke-width="6.5" stroke-linecap="round" />
      </svg>
    `;
  }

  global.FishingAssets = {
    FISH_PALETTES,
    getPondFishSvg,
    getMiniFishSvg,
    getHangingFishInnerSvg,
    getHangingFishSvg,
    getBasketSvg,
    getFullBasketSvg,
    PROP_SVGS,
  };
})(window);
