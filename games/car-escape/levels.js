/**
 * 原木积木工坊 · 移车出库 50 关精选严审题库与实时 BFS 求解引擎
 *
 * 四色木珠难度分区（对齐 wooden-theme.css 四组实木漆色）：
 * - sage : 4x4 启蒙区（10 关，2~5 步，超大热区零挫败入门）
 * - honey: 5x5 入门区（12 关，3~7 步，引入 3 格公交/搅拌车/大卡车）
 * - sky  : 6x6 进阶区（16 关，4~9 步，经典标准棋盘）
 * - coral: 6x6 挑战区（12 关，10~17 步，亲子共玩挑战）
 *
 * 防撞款硬规则：
 * - 主角固定为 vehicles[0]（kind: "hero"，2 格横车，行固定为 exitRow）
 * - 场上配角仅使用 taxi/jeep/coupe/pickup/van（2 格）与 bus/mixer/truck（3 格），
 *   绝不出现 police/fire/ambulance，确保多主角任意切换零撞款。
 */
(function attachCarEscapeLevels(global) {
  "use strict";

  const ZONES = [
  {
    "id": "sage",
    "size": 4,
    "exitRow": 1,
    "levels": [
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 1,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 2,
            "len": 2,
            "kind": "pickup"
          }
        ],
        "moves": 2
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 1,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 2,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 0,
            "len": 2,
            "kind": "coupe"
          }
        ],
        "moves": 2
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 1,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 2,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 3,
            "len": 2,
            "kind": "jeep"
          }
        ],
        "moves": 3
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 1,
            "c": 1,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 1,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 3,
            "len": 2,
            "kind": "taxi"
          }
        ],
        "moves": 3
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 1,
            "c": 1,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 0,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 3,
            "len": 2,
            "kind": "pickup"
          }
        ],
        "moves": 3
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 1,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 2,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 0,
            "len": 2,
            "kind": "pickup"
          }
        ],
        "moves": 3
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 1,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 2,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 2,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 3,
            "len": 2,
            "kind": "van"
          }
        ],
        "moves": 4
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 1,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 2,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 3,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 1,
            "len": 2,
            "kind": "jeep"
          }
        ],
        "moves": 4
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 1,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 3,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 2,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 0,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 2,
            "c": 1,
            "len": 2,
            "kind": "pickup"
          }
        ],
        "moves": 4
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 1,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 3,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 2,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 2,
            "c": 1,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 2,
            "len": 2,
            "kind": "coupe"
          }
        ],
        "moves": 5
      }
    ]
  },
  {
    "id": "honey",
    "size": 5,
    "exitRow": 2,
    "levels": [
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 1,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 3,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 3,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 1,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 1,
            "len": 2,
            "kind": "coupe"
          }
        ],
        "moves": 3
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 0,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 1,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 0,
            "len": 2,
            "kind": "taxi"
          }
        ],
        "moves": 3
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 1,
            "c": 2,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 3,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 1,
            "len": 2,
            "kind": "jeep"
          }
        ],
        "moves": 4
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 4,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 1,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 1,
            "c": 2,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 3,
            "len": 2,
            "kind": "coupe"
          }
        ],
        "moves": 4
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 1,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 3,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 4,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 2,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 1,
            "c": 0,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 2,
            "len": 2,
            "kind": "jeep"
          }
        ],
        "moves": 5
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 1,
            "c": 1,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 3,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 2,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 4,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 0,
            "len": 2,
            "kind": "taxi"
          }
        ],
        "moves": 5
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 3,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 2,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 0,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 1,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 2,
            "len": 3,
            "kind": "truck"
          }
        ],
        "moves": 5
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 1,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 0,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 3,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 4,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 3,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 2,
            "len": 2,
            "kind": "van"
          }
        ],
        "moves": 5
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 1,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 4,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 0,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 2,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 1,
            "c": 1,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 3,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 3,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 0,
            "len": 2,
            "kind": "van"
          }
        ],
        "moves": 6
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 1,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 0,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 1,
            "c": 2,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 2,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 0,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 3,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 3,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 2,
            "len": 3,
            "kind": "bus"
          }
        ],
        "moves": 6
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 4,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 1,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 2,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 3,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 1,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 0,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 0,
            "len": 2,
            "kind": "pickup"
          }
        ],
        "moves": 6
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 1,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 3,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 2,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 1,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 3,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 2,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 2,
            "len": 2,
            "kind": "pickup"
          }
        ],
        "moves": 7
      }
    ]
  },
  {
    "id": "sky",
    "size": 6,
    "exitRow": 2,
    "levels": [
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 1,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 0,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 2,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 3,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 1,
            "c": 2,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 5,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 4,
            "len": 2,
            "kind": "pickup"
          }
        ],
        "moves": 4
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 1,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 4,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 4,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 0,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 2,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 1,
            "len": 2,
            "kind": "taxi"
          }
        ],
        "moves": 5
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 1,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 0,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 3,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 3,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 2,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 5,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 3,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 3,
            "len": 2,
            "kind": "pickup"
          }
        ],
        "moves": 5
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 1,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 5,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 2,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 3,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 1,
            "c": 2,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 3,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 0,
            "len": 2,
            "kind": "jeep"
          }
        ],
        "moves": 5
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 0,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 5,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 3,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 3,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 1,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 4,
            "len": 2,
            "kind": "van"
          }
        ],
        "moves": 6
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 4,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 4,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 5,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 2,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 3,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 3,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 0,
            "len": 3,
            "kind": "bus"
          }
        ],
        "moves": 6
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 1,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 2,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 4,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 5,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 2,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 2,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 1,
            "len": 2,
            "kind": "van"
          }
        ],
        "moves": 6
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 1,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 0,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 0,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 3,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 3,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "h",
            "r": 1,
            "c": 2,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 4,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 3,
            "len": 2,
            "kind": "pickup"
          }
        ],
        "moves": 7
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 1,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 3,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 3,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 5,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 2,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 2,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 1,
            "len": 2,
            "kind": "van"
          }
        ],
        "moves": 7
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 5,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 3,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 0,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 0,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 3,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 2,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 0,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 4,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 3,
            "len": 2,
            "kind": "jeep"
          }
        ],
        "moves": 8
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 4,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 3,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 2,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 5,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 3,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 1,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 0,
            "len": 2,
            "kind": "pickup"
          }
        ],
        "moves": 8
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 3,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 2,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 5,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 1,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 2,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 5,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 4,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 3,
            "len": 3,
            "kind": "bus"
          }
        ],
        "moves": 8
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 3,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 0,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 2,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 1,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 0,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 3,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 4,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 4,
            "len": 2,
            "kind": "pickup"
          }
        ],
        "moves": 9
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 2,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 0,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 4,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 2,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 4,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 1,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 5,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 1,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 3,
            "len": 2,
            "kind": "pickup"
          }
        ],
        "moves": 9
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 3,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 4,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 2,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 1,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 1,
            "c": 2,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 5,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 4,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 1,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 4,
            "len": 2,
            "kind": "taxi"
          }
        ],
        "moves": 9
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 5,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "h",
            "r": 1,
            "c": 2,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 2,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 3,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 4,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 3,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 2,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 0,
            "len": 2,
            "kind": "coupe"
          }
        ],
        "moves": 9
      }
    ]
  },
  {
    "id": "coral",
    "size": 6,
    "exitRow": 2,
    "levels": [
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 3,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 4,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 4,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 3,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 0,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 5,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 1,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 2,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 1,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 5,
            "len": 2,
            "kind": "jeep"
          }
        ],
        "moves": 10
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 1,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 3,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 0,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 5,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 2,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 1,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "h",
            "r": 1,
            "c": 1,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 4,
            "len": 3,
            "kind": "truck"
          }
        ],
        "moves": 10
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 1,
            "c": 2,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 3,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 1,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 2,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 4,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 2,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 0,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 5,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 4,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 0,
            "len": 2,
            "kind": "jeep"
          }
        ],
        "moves": 11
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 1,
            "c": 1,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 0,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 4,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 2,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 5,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 0,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 1,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 2,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 5,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 4,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 3,
            "len": 2,
            "kind": "taxi"
          }
        ],
        "moves": 11
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 4,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 1,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 3,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 2,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 2,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 5,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 4,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 0,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 0,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 2,
            "len": 2,
            "kind": "jeep"
          }
        ],
        "moves": 12
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 1,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 4,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 5,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 3,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 1,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 3,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 4,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 1,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 2,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 0,
            "len": 2,
            "kind": "coupe"
          }
        ],
        "moves": 12
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 2,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 1,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 2,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 3,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 1,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 3,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 5,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 4,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 5,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 2,
            "len": 2,
            "kind": "pickup"
          }
        ],
        "moves": 13
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 3,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 5,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 2,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 4,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 0,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 1,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 3,
            "len": 2,
            "kind": "coupe"
          }
        ],
        "moves": 14
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 2,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 4,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 3,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 5,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 1,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 2,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 4,
            "len": 2,
            "kind": "van"
          }
        ],
        "moves": 14
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 4,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 1,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 3,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 5,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "h",
            "r": 3,
            "c": 0,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 2,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 2,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 4,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 4,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 0,
            "len": 2,
            "kind": "pickup"
          }
        ],
        "moves": 14
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 1,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "h",
            "r": 1,
            "c": 3,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 2,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 5,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 4,
            "c": 1,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 4,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 0,
            "len": 3,
            "kind": "bus"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 2,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "h",
            "r": 5,
            "c": 3,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 3,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 0,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 2,
            "c": 5,
            "len": 2,
            "kind": "van"
          }
        ],
        "moves": 15
      },
      {
        "vehicles": [
          {
            "dir": "h",
            "r": 2,
            "c": 0,
            "len": 2,
            "kind": "hero"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 2,
            "len": 2,
            "kind": "pickup"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 1,
            "len": 2,
            "kind": "van"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 3,
            "len": 2,
            "kind": "jeep"
          },
          {
            "dir": "h",
            "r": 0,
            "c": 0,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 5,
            "len": 3,
            "kind": "mixer"
          },
          {
            "dir": "h",
            "r": 4,
            "c": 3,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 0,
            "c": 4,
            "len": 3,
            "kind": "truck"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 5,
            "len": 2,
            "kind": "coupe"
          },
          {
            "dir": "v",
            "r": 1,
            "c": 2,
            "len": 2,
            "kind": "taxi"
          },
          {
            "dir": "v",
            "r": 3,
            "c": 0,
            "len": 2,
            "kind": "pickup"
          }
        ],
        "moves": 17
      }
    ]
  }
];

  /**
   * 检查当前局面的主角车前方到右侧出口之间是否完全畅通
   */
  function isHeroClear(size, exitRow, vehicles, positions) {
    const hero = vehicles[0];
    const heroCol = positions ? positions[0] : hero.c;
    const startC = heroCol + hero.len;
    for (let i = 1; i < vehicles.length; i++) {
      const v = vehicles[i];
      const p = positions ? positions[i] : (v.dir === "h" ? v.c : v.r);
      if (v.dir === "h") {
        if (v.r === exitRow && p >= startC) return false;
      } else {
        if (v.c >= startC && p <= exitRow && exitRow < p + v.len) return false;
      }
    }
    return true;
  }

  /**
   * 计算某辆车沿自身主轴可滑动的整数格边界 [minPos, maxPos]
   */
  function getSlideBounds(size, vehicles, positions, index) {
    const grid = new Int8Array(size * size);
    grid.fill(-1);
    for (let i = 0; i < vehicles.length; i++) {
      if (i === index) continue;
      const v = vehicles[i];
      const p = positions[i];
      if (v.dir === "h") {
        const base = v.r * size;
        for (let k = 0; k < v.len; k++) grid[base + p + k] = i;
      } else {
        for (let k = 0; k < v.len; k++) grid[(p + k) * size + v.c] = i;
      }
    }

    const target = vehicles[index];
    const cur = positions[index];
    let minPos = cur;
    let maxPos = cur;

    if (target.dir === "h") {
      const base = target.r * size;
      while (minPos > 0 && grid[base + minPos - 1] === -1) minPos--;
      while (maxPos + target.len < size && grid[base + maxPos + target.len] === -1) maxPos++;
    } else {
      while (minPos > 0 && grid[(minPos - 1) * size + target.c] === -1) minPos--;
      while (maxPos + target.len < size && grid[(maxPos + target.len) * size + target.c] === -1) maxPos++;
    }

    return { min: minPos, max: maxPos };
  }

  /**
   * 实时 BFS 最短路径求解器（毫秒级）
   * 无论当前棋盘多凌乱，均返回最优下一步 { index, from, to } 与剩余最少步数 moves。
   * 当主角已畅通时，直接建议将主角滑出右侧出口（to = size - hero.len + 1）。
   */
  function solveBFS(size, exitRow, vehicles, currentPositions, maxStates = 60000) {
    const n = vehicles.length;
    const initPos = currentPositions
      ? currentPositions.slice()
      : vehicles.map((v) => (v.dir === "h" ? v.c : v.r));

    if (isHeroClear(size, exitRow, vehicles, initPos)) {
      return {
        solvable: true,
        clearNow: true,
        moves: 1,
        firstMove: { index: 0, from: initPos[0], to: size - vehicles[0].len + 1 },
      };
    }

    const encode = (pos) => pos.join(",");
    const visited = new Set([encode(initPos)]);
    const queue = [{ pos: initPos, dist: 0, firstMove: null }];
    let head = 0;
    const grid = new Int8Array(size * size);

    while (head < queue.length) {
      if (visited.size > maxStates) return { solvable: false, clearNow: false, moves: -1, firstMove: null };
      const { pos, dist, firstMove } = queue[head++];

      grid.fill(-1);
      for (let i = 0; i < n; i++) {
        const v = vehicles[i];
        const p = pos[i];
        if (v.dir === "h") {
          const base = v.r * size;
          for (let k = 0; k < v.len; k++) grid[base + p + k] = i;
        } else {
          for (let k = 0; k < v.len; k++) grid[(p + k) * size + v.c] = i;
        }
      }

      for (let i = 0; i < n; i++) {
        const v = vehicles[i];
        const p = pos[i];

        for (let np = p - 1; np >= 0; np--) {
          const cell = v.dir === "h" ? v.r * size + np : np * size + v.c;
          if (grid[cell] !== -1) break;
          const nextPos = pos.slice();
          nextPos[i] = np;
          const key = encode(nextPos);
          if (!visited.has(key)) {
            visited.add(key);
            const fm = firstMove || { index: i, from: p, to: np };
            if (isHeroClear(size, exitRow, vehicles, nextPos)) {
              return { solvable: true, clearNow: false, moves: dist + 2, firstMove: fm };
            }
            queue.push({ pos: nextPos, dist: dist + 1, firstMove: fm });
          }
        }

        for (let np = p + 1; np + v.len <= size; np++) {
          const cell =
            v.dir === "h" ? v.r * size + (np + v.len - 1) : (np + v.len - 1) * size + v.c;
          if (grid[cell] !== -1) break;
          const nextPos = pos.slice();
          nextPos[i] = np;
          const key = encode(nextPos);
          if (!visited.has(key)) {
            visited.add(key);
            const fm = firstMove || { index: i, from: p, to: np };
            if (isHeroClear(size, exitRow, vehicles, nextPos)) {
              return { solvable: true, clearNow: false, moves: dist + 2, firstMove: fm };
            }
            queue.push({ pos: nextPos, dist: dist + 1, firstMove: fm });
          }
        }
      }
    }

    return { solvable: false, clearNow: false, moves: -1, firstMove: null };
  }

  const api = {
    ZONES,
    isHeroClear,
    getSlideBounds,
    solveBFS,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.CarEscapeLevels = api;
  }
})(typeof window !== "undefined" ? window : null);
