/**
 * 原木积木工坊 · 移车出库 车辆 SVG 资产与专属木质拟声音效
 *
 * 约束：
 * - 全车身严禁任何文字或数字（POLICE / TAXI / 110 / 119 等一律用纯图形特征替代）
 * - 低饱和护眼实木漆色，对齐 shared/wooden-theme.css
 * - 场上配角池（taxi/jeep/coupe/pickup/van/bus/mixer/truck）与三类主角（police/fire/ambulance）严格互斥防撞款
 */
(function attachCarEscapeAssets(global) {
  "use strict";

  const HERO_TYPES = ["police", "fire", "ambulance"];

  /**
   * 顶部多主角切换木条用的萌系侧面原木小车 SVG（零文字）
   */
  const HERO_BADGE_SVGS = {
    police: `
      <svg viewBox="0 0 64 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="27" y="5" width="5" height="5" rx="2.5" fill="#C96457"/>
        <rect x="32" y="5" width="5" height="5" rx="2.5" fill="#5F86A2"/>
        <path d="M10 26V21C10 18.2 12.2 16 15 16H19L23.5 10.5C24.8 9 26.6 8.2 28.5 8.2H39.5C41.8 8.2 43.9 9.5 45 11.5L47.8 16H51C53.8 16 56 18.2 56 21V26C56 28.2 54.2 30 52 30H14C11.8 30 10 28.2 10 26Z" fill="#5D768E" stroke="#463526" stroke-width="2" stroke-linejoin="round"/>
        <path d="M21 16L24.5 11.5C25.3 10.5 26.5 10 27.8 10H39C40.5 10 41.9 10.8 42.6 12.2L44.8 16H21Z" fill="#F6EFE2"/>
        <rect x="23" y="16" width="19" height="10" rx="2" fill="#F6EFE2"/>
        <rect x="25.5" y="11.5" width="6.5" height="4.2" rx="1.5" fill="#8FB1C6"/>
        <rect x="33.8" y="11.5" width="7.2" height="4.2" rx="1.5" fill="#8FB1C6"/>
        <circle cx="53" cy="21" r="2" fill="#F2D48B"/>
        <circle cx="20" cy="30" r="5.2" fill="#5B4431" stroke="#463526" stroke-width="1.6"/>
        <circle cx="20" cy="30" r="2.2" fill="#EAD9C0"/>
        <circle cx="46" cy="30" r="5.2" fill="#5B4431" stroke="#463526" stroke-width="1.6"/>
        <circle cx="46" cy="30" r="2.2" fill="#EAD9C0"/>
      </svg>`,
    fire: `
      <svg viewBox="0 0 64 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="44" y="6" width="6" height="4.5" rx="2.2" fill="#E9C16D"/>
        <rect x="11" y="9" width="26" height="4.5" rx="2" fill="#F4E7D3" stroke="#5B4431" stroke-width="1.6"/>
        <line x1="17" y1="9.5" x2="17" y2="13" stroke="#8A694D" stroke-width="1.6"/>
        <line x1="23" y1="9.5" x2="23" y2="13" stroke="#8A694D" stroke-width="1.6"/>
        <line x1="29" y1="9.5" x2="29" y2="13" stroke="#8A694D" stroke-width="1.6"/>
        <path d="M10 15C10 12.8 11.8 11 14 11H46C49.5 11 52.2 12.8 53.5 16L55.5 21V26C55.5 28.2 53.7 30 51.5 30H14C11.8 30 10 28.2 10 26V15Z" fill="#D5735B" stroke="#463526" stroke-width="2" stroke-linejoin="round"/>
        <rect x="14.5" y="16.5" width="21" height="7" rx="2.5" fill="#F2E4CE" opacity="0.9"/>
        <path d="M40.5 14.5H48C49.6 14.5 51 15.6 51.5 17.1L52.6 20.5H40.5V14.5Z" fill="#9BB9CA"/>
        <circle cx="53.5" cy="24" r="1.8" fill="#F4D78C"/>
        <circle cx="20" cy="30" r="5.2" fill="#5B4431" stroke="#463526" stroke-width="1.6"/>
        <circle cx="20" cy="30" r="2.2" fill="#EAD9C0"/>
        <circle cx="46" cy="30" r="5.2" fill="#5B4431" stroke="#463526" stroke-width="1.6"/>
        <circle cx="46" cy="30" r="2.2" fill="#EAD9C0"/>
      </svg>`,
    ambulance: `
      <svg viewBox="0 0 64 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="42" y="6" width="6.5" height="4.5" rx="2.2" fill="#D5735B"/>
        <path d="M10 14C10 11.8 11.8 10 14 10H41C44.2 10 46.8 11.4 48.2 14L50.5 17.5H52.5C54.7 17.5 56 19.2 56 21.5V26C56 28.2 54.2 30 52 30H14C11.8 30 10 28.2 10 26V14Z" fill="#F6EFE2" stroke="#463526" stroke-width="2" stroke-linejoin="round"/>
        <rect x="11" y="23.5" width="43.5" height="3.2" rx="1.2" fill="#D5735B" opacity="0.85"/>
        <path d="M40.5 13H45.5L48.6 18H40.5V13Z" fill="#95B4C6"/>
        <rect x="23" y="13.5" width="3.8" height="9.2" rx="1.2" fill="#D5735B"/>
        <rect x="20.3" y="16.2" width="9.2" height="3.8" rx="1.2" fill="#D5735B"/>
        <circle cx="20" cy="30" r="5.2" fill="#5B4431" stroke="#463526" stroke-width="1.6"/>
        <circle cx="20" cy="30" r="2.2" fill="#EAD9C0"/>
        <circle cx="46" cy="30" r="5.2" fill="#5B4431" stroke="#463526" stroke-width="1.6"/>
        <circle cx="46" cy="30" r="2.2" fill="#EAD9C0"/>
      </svg>`,
  };

  /**
   * 俯视原木积木小车统一坐标系：
   * - 2 格横向车：viewBox="0 0 200 100"（车头朝右）
   * - 3 格横向车：viewBox="0 0 300 100"（车头朝右）
   * - 竖向车由外层容器旋转 90°（车头朝下）呈现，确保细节比例完全一致
   */
  function wheels2() {
    return `
      <rect x="30" y="6" width="30" height="9" rx="4.5" fill="#5A4230"/>
      <rect x="136" y="6" width="30" height="9" rx="4.5" fill="#5A4230"/>
      <rect x="30" y="85" width="30" height="9" rx="4.5" fill="#5A4230"/>
      <rect x="136" y="85" width="30" height="9" rx="4.5" fill="#5A4230"/>
    `;
  }

  function wheels3() {
    return `
      <rect x="36" y="6" width="32" height="9" rx="4.5" fill="#5A4230"/>
      <rect x="136" y="6" width="32" height="9" rx="4.5" fill="#5A4230"/>
      <rect x="232" y="6" width="32" height="9" rx="4.5" fill="#5A4230"/>
      <rect x="36" y="85" width="32" height="9" rx="4.5" fill="#5A4230"/>
      <rect x="136" y="85" width="32" height="9" rx="4.5" fill="#5A4230"/>
      <rect x="232" y="85" width="32" height="9" rx="4.5" fill="#5A4230"/>
    `;
  }

  function woodSheen(w) {
    return `
      <rect x="12" y="14" width="${w - 24}" height="32" rx="18" fill="#FFFFFF" opacity="0.16"/>
      <line x1="26" y1="30" x2="${w - 30}" y2="30" stroke="#FFFFFF" stroke-width="1.5" opacity="0.14" stroke-linecap="round"/>
      <line x1="34" y1="74" x2="${w - 34}" y2="74" stroke="#4D3624" stroke-width="1.5" opacity="0.1" stroke-linecap="round"/>
    `;
  }

  function headlights(x) {
    return `
      <rect x="${x}" y="22" width="7" height="14" rx="3.5" fill="#F8E3A3" stroke="#6B5039" stroke-width="1.2"/>
      <rect x="${x}" y="64" width="7" height="14" rx="3.5" fill="#F8E3A3" stroke="#6B5039" stroke-width="1.2"/>
    `;
  }

  function getHeroTopSvg(heroType) {
    if (heroType === "fire") {
      return `
        <svg viewBox="0 0 200 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          ${wheels2()}
          <!-- 陶土暖红原木消防车身 -->
          <rect x="10" y="12" width="180" height="76" rx="22" fill="#D5735B" stroke="#7A3E2F" stroke-width="3"/>
          ${woodSheen(200)}
          <!-- 驾驶室前挡风玻璃 -->
          <path d="M138 22H154C162 22 167 27 167 35V65C167 73 162 78 154 78H138C134 78 132 75 132 71V29C132 25 134 22 138 22Z" fill="#8FB1C6" stroke="#5A4230" stroke-width="2.2"/>
          <path d="M142 27H153C157 27 160 30 160 34V43" stroke="#E9F4FA" stroke-width="3" stroke-linecap="round" opacity="0.65"/>
          <!-- 原木云梯（高辨识度特征） -->
          <rect x="24" y="30" width="98" height="40" rx="8" fill="#BD5E47" opacity="0.55"/>
          <rect x="26" y="33" width="94" height="7" rx="3.5" fill="#F4E7D3" stroke="#6B5039" stroke-width="1.8"/>
          <rect x="26" y="60" width="94" height="7" rx="3.5" fill="#F4E7D3" stroke="#6B5039" stroke-width="1.8"/>
          <rect x="38" y="38" width="6" height="24" rx="2" fill="#EAD6B8"/>
          <rect x="54" y="38" width="6" height="24" rx="2" fill="#EAD6B8"/>
          <rect x="70" y="38" width="6" height="24" rx="2" fill="#EAD6B8"/>
          <rect x="86" y="38" width="6" height="24" rx="2" fill="#EAD6B8"/>
          <rect x="102" y="38" width="6" height="24" rx="2" fill="#EAD6B8"/>
          <!-- 顶部暖黄闪灯 -->
          <rect x="128" y="36" width="14" height="28" rx="7" fill="#5A4230"/>
          <circle class="siren-light siren-light--a" cx="135" cy="43" r="5" fill="#F7D56C"/>
          <circle class="siren-light siren-light--b" cx="135" cy="57" r="5" fill="#F09B6B"/>
          ${headlights(182)}
        </svg>`;
    }

    if (heroType === "ambulance") {
      return `
        <svg viewBox="0 0 200 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          ${wheels2()}
          <!-- 奶油原木救护车身 -->
          <rect x="10" y="12" width="180" height="76" rx="22" fill="#F6EFE2" stroke="#8C735B" stroke-width="3"/>
          <!-- 侧边柔和陶土红装饰线 -->
          <rect x="18" y="15" width="132" height="6" rx="3" fill="#D5735B" opacity="0.82"/>
          <rect x="18" y="79" width="132" height="6" rx="3" fill="#D5735B" opacity="0.82"/>
          ${woodSheen(200)}
          <!-- 前挡风玻璃 -->
          <path d="M140 23H155C163 23 168 28 168 36V64C168 72 163 77 155 77H140C136 77 134 74 134 70V30C134 26 136 23 140 23Z" fill="#8FB1C6" stroke="#5A4230" stroke-width="2.2"/>
          <path d="M144 28H154C158 28 161 31 161 35V44" stroke="#E9F4FA" stroke-width="3" stroke-linecap="round" opacity="0.65"/>
          <!-- 车顶醒目大红十字 -->
          <rect x="57" y="29" width="18" height="42" rx="5" fill="#D5735B"/>
          <rect x="45" y="41" width="42" height="18" rx="5" fill="#D5735B"/>
          <!-- 车顶双闪急救灯 -->
          <rect x="122" y="34" width="14" height="32" rx="7" fill="#5A4230"/>
          <circle class="siren-light siren-light--a" cx="129" cy="42" r="5" fill="#E36D59"/>
          <circle class="siren-light siren-light--b" cx="129" cy="58" r="5" fill="#F8D88A"/>
          ${headlights(182)}
        </svg>`;
    }

    // Default: police（对齐方案 A 拍板图：沉稳灰蓝车身 + 奶油白车顶 + 红蓝双闪警灯）
    return `
      <svg viewBox="0 0 200 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${wheels2()}
        <rect x="10" y="12" width="180" height="76" rx="24" fill="#59748D" stroke="#3F5569" stroke-width="3"/>
        ${woodSheen(200)}
        <!-- 奶油白车顶与车门中部色块 -->
        <rect x="56" y="15" width="76" height="70" rx="14" fill="#F5ECDD" stroke="#4D3D2F" stroke-width="2"/>
        <!-- 前后挡风玻璃 -->
        <path d="M128 24H146C153 24 157 29 157 36V64C157 71 153 76 146 76H128V24Z" fill="#8FB1C6" stroke="#453628" stroke-width="2.2"/>
        <path d="M40 28H56V72H40C35 72 32 68 32 63V37C32 32 35 28 40 28Z" fill="#8FB1C6" stroke="#453628" stroke-width="2.2"/>
        <!-- 车顶红蓝双闪圆角警灯 -->
        <rect x="85" y="31" width="18" height="38" rx="9" fill="#463526"/>
        <rect class="siren-light siren-light--a" x="88" y="34" width="12" height="15" rx="6" fill="#DE6B58"/>
        <rect class="siren-light siren-light--b" x="88" y="51" width="12" height="15" rx="6" fill="#5E95BD"/>
        <!-- 车头前盖原木微线条 -->
        <line x1="164" y1="34" x2="177" y2="34" stroke="#E8DFCF" stroke-width="2.2" stroke-linecap="round" opacity="0.45"/>
        <line x1="164" y1="66" x2="177" y2="66" stroke="#E8DFCF" stroke-width="2.2" stroke-linecap="round" opacity="0.45"/>
        ${headlights(182)}
      </svg>`;
  }

  function getBlockerSvg(kind) {
    switch (kind) {
      case "taxi":
        // 松果暖黄小车（无字棋格小顶灯）
        return `
          <svg viewBox="0 0 200 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            ${wheels2()}
            <rect x="10" y="12" width="180" height="76" rx="24" fill="#E8C06A" stroke="#9C772D" stroke-width="3"/>
            ${woodSheen(200)}
            <path d="M126 24H146C153 24 158 29 158 36V64C158 71 153 76 146 76H126V24Z" fill="#7D9BAE" stroke="#5A4230" stroke-width="2.2"/>
            <path d="M40 28H56V72H40C34 72 31 68 31 63V37C31 32 34 28 40 28Z" fill="#7D9BAE" stroke="#5A4230" stroke-width="2.2"/>
            <rect x="56" y="23" width="70" height="54" rx="12" fill="#F0CF82" stroke="#9C772D" stroke-width="2"/>
            <!-- 零文字黑白木质小顶灯 -->
            <rect x="85" y="37" width="14" height="26" rx="5" fill="#F6EFE2" stroke="#6B5039" stroke-width="1.8"/>
            <rect x="88" y="40" width="8" height="6" rx="1.5" fill="#6B5039"/>
            <rect x="88" y="54" width="8" height="6" rx="1.5" fill="#6B5039"/>
            ${headlights(182)}
          </svg>`;

      case "jeep":
        // 鼠尾草绿吉普（车顶原木行李架 + 尾部备胎）
        return `
          <svg viewBox="0 0 200 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            ${wheels2()}
            <!-- 尾部圆木备胎 -->
            <rect x="6" y="34" width="10" height="32" rx="5" fill="#5A4230"/>
            <rect x="14" y="13" width="176" height="74" rx="18" fill="#8EAD85" stroke="#53704C" stroke-width="3"/>
            ${woodSheen(200)}
            <!-- 前挡风 -->
            <rect x="134" y="22" width="22" height="56" rx="7" fill="#7D9BAE" stroke="#4D3D2F" stroke-width="2.2"/>
            <!-- 车顶木质行李架（三根竖向支撑柱置于两条横轨下方并补齐原木描边，衔接利落清晰） -->
            <rect x="34" y="23" width="84" height="54" rx="10" fill="#7B9B73" stroke="#53704C" stroke-width="2"/>
            <rect x="52" y="33" width="6" height="34" rx="1.5" fill="#DFC59D" stroke="#6B5039" stroke-width="1.5"/>
            <rect x="73" y="33" width="6" height="34" rx="1.5" fill="#DFC59D" stroke="#6B5039" stroke-width="1.5"/>
            <rect x="94" y="33" width="6" height="34" rx="1.5" fill="#DFC59D" stroke="#6B5039" stroke-width="1.5"/>
            <rect x="44" y="30" width="64" height="6" rx="3" fill="#E8D4B4" stroke="#6B5039" stroke-width="1.5"/>
            <rect x="44" y="64" width="64" height="6" rx="3" fill="#E8D4B4" stroke="#6B5039" stroke-width="1.5"/>
            ${headlights(182)}
          </svg>`;

      case "coupe":
        // 暖陶土橙流线小跑车（对齐方案 A 拍板图里的珊瑚木小车）
        return `
          <svg viewBox="0 0 200 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            ${wheels2()}
            <rect x="10" y="13" width="180" height="74" rx="28" fill="#DC856B" stroke="#994D38" stroke-width="3"/>
            ${woodSheen(200)}
            <!-- 奶油木条纹装饰 -->
            <rect x="150" y="42" width="32" height="16" rx="6" fill="#F4E5CE" opacity="0.55"/>
            <path d="M122 25H144C151 25 156 30 156 37V63C156 70 151 75 144 75H122V25Z" fill="#7D9BAE" stroke="#5A4230" stroke-width="2.2"/>
            <path d="M40 29H56V71H40C35 71 32 67 32 62V38C32 33 35 29 40 29Z" fill="#7D9BAE" stroke="#5A4230" stroke-width="2.2"/>
            <rect x="56" y="24" width="66" height="52" rx="16" fill="#E6987F" stroke="#994D38" stroke-width="2"/>
            ${headlights(182)}
          </svg>`;

      case "pickup":
        // 静谧灰蓝皮卡（后斗装满温暖原木条）
        return `
          <svg viewBox="0 0 200 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            ${wheels2()}
            <rect x="10" y="13" width="180" height="74" rx="18" fill="#85ABC0" stroke="#486B7F" stroke-width="3"/>
            ${woodSheen(200)}
            <!-- 后斗原木箱 -->
            <rect x="20" y="21" width="70" height="58" rx="9" fill="#63879C" stroke="#486B7F" stroke-width="2"/>
            <rect x="26" y="27" width="58" height="13" rx="5" fill="#E9D3B0" stroke="#7A5B44" stroke-width="1.6"/>
            <rect x="26" y="43.5" width="58" height="13" rx="5" fill="#DEC196" stroke="#7A5B44" stroke-width="1.6"/>
            <rect x="26" y="60" width="58" height="13" rx="5" fill="#E9D3B0" stroke="#7A5B44" stroke-width="1.6"/>
            <!-- 驾驶室与前挡风 -->
            <rect x="98" y="21" width="42" height="58" rx="10" fill="#9BBDD0" stroke="#486B7F" stroke-width="2"/>
            <path d="M138 24H154C160 24 164 28 164 34V66C164 72 160 76 154 76H138V24Z" fill="#647F91" stroke="#453628" stroke-width="2.2"/>
            ${headlights(182)}
          </svg>`;

      case "van":
        // 燕麦浅棕圆润面包小车（双天窗）
        return `
          <svg viewBox="0 0 200 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            ${wheels2()}
            <rect x="10" y="12" width="180" height="76" rx="22" fill="#C9A882" stroke="#7D5E3E" stroke-width="3"/>
            ${woodSheen(200)}
            <rect x="22" y="20" width="114" height="60" rx="14" fill="#DBC09D" stroke="#7D5E3E" stroke-width="2"/>
            <rect x="34" y="30" width="38" height="40" rx="9" fill="#F5EBDC" stroke="#8C6D4D" stroke-width="1.8"/>
            <rect x="84" y="30" width="38" height="40" rx="9" fill="#F5EBDC" stroke="#8C6D4D" stroke-width="1.8"/>
            <path d="M144 23H160C167 23 172 28 172 35V65C172 72 167 77 160 77H144V23Z" fill="#7D9BAE" stroke="#5A4230" stroke-width="2.2"/>
            ${headlights(182)}
          </svg>`;

      case "bus":
        // 3 格静谧灰蓝大巴车（三格原木天窗，对齐方案 C 蓝巴士）
        return `
          <svg viewBox="0 0 300 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            ${wheels3()}
            <rect x="10" y="12" width="280" height="76" rx="22" fill="#82A8BE" stroke="#486B7F" stroke-width="3"/>
            ${woodSheen(300)}
            <rect x="24" y="20" width="212" height="60" rx="14" fill="#95B8CC" stroke="#486B7F" stroke-width="2"/>
            <!-- 三格奶油天窗 -->
            <rect x="38" y="30" width="46" height="40" rx="9" fill="#F2E7D5" stroke="#587A8E" stroke-width="2"/>
            <rect x="104" y="30" width="46" height="40" rx="9" fill="#F2E7D5" stroke="#587A8E" stroke-width="2"/>
            <rect x="170" y="30" width="46" height="40" rx="9" fill="#F2E7D5" stroke="#587A8E" stroke-width="2"/>
            <!-- 大前挡风 -->
            <path d="M244 22H264C271 22 276 27 276 34V66C276 73 271 78 264 78H244V22Z" fill="#5D7B8E" stroke="#453628" stroke-width="2.2"/>
            ${headlights(282)}
          </svg>`;

      case "mixer":
        // 3 格原木水泥搅拌车（鼠尾草绿车头 + 奶油斜纹木质滚筒）
        return `
          <svg viewBox="0 0 300 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            ${wheels3()}
            <!-- 底盘框架 -->
            <rect x="12" y="14" width="276" height="72" rx="20" fill="#D5C2A5" stroke="#7A5B44" stroke-width="3"/>
            <!-- 旋转滚筒（椭圆奶油原木 + 暖黄/棕斜纹） -->
            <rect x="24" y="19" width="186" height="62" rx="30" fill="#F6EFE2" stroke="#7A5B44" stroke-width="2.4"/>
            <path d="M62 21L82 21L64 79L44 79Z" fill="#E6BE6A"/>
            <path d="M112 21L132 21L114 79L94 79Z" fill="#8EAD85"/>
            <path d="M162 21L180 21L162 79L144 79Z" fill="#E6BE6A"/>
            <rect x="24" y="19" width="186" height="62" rx="30" stroke="#7A5B44" stroke-width="2.4"/>
            <!-- 驾驶室（鼠尾草绿） -->
            <rect x="218" y="15" width="70" height="70" rx="18" fill="#8EAD85" stroke="#53704C" stroke-width="2.6"/>
            <path d="M244 23H262C269 23 274 28 274 35V65C274 72 269 77 262 77H244V23Z" fill="#7D9BAE" stroke="#453628" stroke-width="2.2"/>
            ${headlights(281)}
          </svg>`;

      case "truck":
      default:
        // 3 格原木大货车（松果黄车头 + 浅枫木拼板货厢）
        return `
          <svg viewBox="0 0 300 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            ${wheels3()}
            <rect x="10" y="13" width="280" height="74" rx="18" fill="#EAD6B8" stroke="#856547" stroke-width="3"/>
            <!-- 货厢木板拼缝 -->
            <rect x="18" y="20" width="192" height="60" rx="10" fill="#F3E5CE" stroke="#856547" stroke-width="2"/>
            <line x1="22" y1="40" x2="206" y2="40" stroke="#C5A984" stroke-width="2"/>
            <line x1="22" y1="60" x2="206" y2="60" stroke="#C5A984" stroke-width="2"/>
            <line x1="80" y1="22" x2="80" y2="78" stroke="#D5BC99" stroke-width="1.8" stroke-dasharray="5 5"/>
            <line x1="146" y1="22" x2="146" y2="78" stroke="#D5BC99" stroke-width="1.8" stroke-dasharray="5 5"/>
            <!-- 暖黄车头 -->
            <rect x="218" y="15" width="70" height="70" rx="17" fill="#E6BE6A" stroke="#9C772D" stroke-width="2.6"/>
            <path d="M244 23H262C269 23 274 28 274 35V65C274 72 269 77 262 77H244V23Z" fill="#7D9BAE" stroke="#453628" stroke-width="2.2"/>
            ${headlights(281)}
          </svg>`;
    }
  }

  function getVehicleSvg(kind, heroType) {
    if (kind === "hero") return getHeroTopSvg(heroType || "police");
    return getBlockerSvg(kind);
  }

  /**
   * 移车出库专属木质拟声音效（纯 Web Audio API，与 WoodenAudio.isMuted() 同步）
   */
  let audioCtx = null;
  function getCtx() {
    try {
      if (global.WoodenAudio && global.WoodenAudio.isMuted()) return null;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
        const resumed = audioCtx.resume();
        if (resumed && typeof resumed.catch === "function") {
          resumed.catch(() => {});
        }
      }
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function playNote(freqStart, freqEnd, duration, type, peakGain, delaySec = 0) {
    try {
      const ctx = getCtx();
      if (!ctx) return;
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration * 0.8);
      }
      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (_) {
      // 音频受限或异常时静默降级，绝不阻断游戏交互
    }
  }

  const CarEscapeAudio = {
    // 滑过一格：轻脆木槽咔哒
    tick() {
      playNote(420, 310, 0.055, "triangle", 0.14);
    },
    // 撞到阻挡车/木框：温和闷木碰撞
    bump() {
      playNote(185, 110, 0.095, "sine", 0.22);
    },
    // 路通栏杆抬起：明亮柔和双音叮咚
    gateOpen() {
      playNote(587.33, 587.33, 0.14, "sine", 0.14, 0);
      playNote(880.0, 880.0, 0.22, "sine", 0.16, 0.085);
    },
    // 路重新堵上栏杆落下：柔和低木哒声
    gateClose() {
      playNote(340, 240, 0.1, "triangle", 0.1);
    },
    // 切换主角：萌趣轻柔木哨（不刺耳）
    heroSwitch(heroType) {
      if (heroType === "fire") {
        playNote(523.25, 659.25, 0.15, "triangle", 0.15, 0);
        playNote(659.25, 783.99, 0.18, "triangle", 0.14, 0.11);
      } else if (heroType === "ambulance") {
        playNote(659.25, 659.25, 0.13, "sine", 0.14, 0);
        playNote(523.25, 523.25, 0.16, "sine", 0.14, 0.12);
      } else {
        playNote(587.33, 783.99, 0.13, "sine", 0.14, 0);
        playNote(783.99, 587.33, 0.15, "sine", 0.13, 0.11);
      }
    },
    // 主角出警加速冲出缺口
    heroExit(heroType) {
      if (heroType === "fire") {
        playNote(440, 659.25, 0.18, "triangle", 0.16, 0);
        playNote(659.25, 880, 0.22, "triangle", 0.16, 0.15);
      } else if (heroType === "ambulance") {
        playNote(698.46, 698.46, 0.14, "sine", 0.15, 0);
        playNote(523.25, 523.25, 0.14, "sine", 0.15, 0.13);
        playNote(698.46, 880, 0.22, "sine", 0.16, 0.26);
      } else {
        playNote(587.33, 880, 0.15, "sine", 0.15, 0);
        playNote(880, 659.25, 0.14, "sine", 0.14, 0.14);
        playNote(659.25, 1046.5, 0.22, "sine", 0.16, 0.27);
      }
    },
  };

  global.CarEscapeAssets = {
    HERO_TYPES,
    HERO_BADGE_SVGS,
    getVehicleSvg,
    getHeroTopSvg,
  };
  global.CarEscapeAudio = CarEscapeAudio;
})(window);
