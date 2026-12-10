/* 由 tools/build_cards.py 从《二币战争_增益卡总表_新颖机制版.txt》生成，请勿手改 */
window.CARDS_DATA = {
 "hand": [
  {
   "id": "c123",
   "name": "烈日炎炎",
   "glyph": "烈",
   "text": "全场增伤小幅、回血小幅；自己增伤大幅，本关每次回合开始把场上一个负面状态点燃成增伤",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "allAlly"
    },
    {
     "t": "atk",
     "n": 3,
     "who": "self"
    },
    {
     "t": "heal",
     "n": 2,
     "who": "allAlly"
    }
   ]
  },
  {
   "id": "c124",
   "name": "决斗",
   "glyph": "决",
   "text": "与一个目标立约：谁先出手谁自伤小幅，另一方增伤中幅，直到一方倒下",
   "ops": [
    {
     "t": "atk",
     "n": 2,
     "who": "self"
    },
    {
     "t": "selfdmg",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c125",
   "name": "用妈妈考试",
   "glyph": "用",
   "text": "自己增伤大幅；被标记敌人易伤中幅，其每次攻击自己时反而给自己叠增伤",
   "ops": [
    {
     "t": "atk",
     "n": 3,
     "who": "self"
    },
    {
     "t": "stack",
     "key": "vuln",
     "n": 2,
     "max": 3,
     "who": "target",
     "tick": false
    }
   ]
  },
  {
   "id": "c126",
   "name": "演武仪典",
   "glyph": "演",
   "text": "增伤大幅；本关首次用这张卡打出的伤害会记录，之后每次回合可以回放一次该伤害",
   "ops": [
    {
     "t": "atk",
     "n": 3,
     "who": "self"
    }
   ]
  },
  {
   "id": "c127",
   "name": "舞！舞！舞！",
   "glyph": "舞",
   "text": "行动值中幅提升；每多行动一次，本关下一张增伤卡的效果翻倍",
   "ops": [
    {
     "t": "extra",
     "n": 2,
     "who": "self"
    }
   ]
  },
  {
   "id": "c128",
   "name": "真果粒",
   "glyph": "真",
   "text": "增伤大幅；喝完的空盒留在场上，队友点击空盒可获得一次小额增伤",
   "ops": [
    {
     "t": "atk",
     "n": 3,
     "who": "self"
    }
   ]
  },
  {
   "id": "c129",
   "name": "绿色优酸乳",
   "glyph": "绿",
   "text": "增伤小幅；叠满时把它变成一瓶【红色优酸乳】并立刻打出",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c130",
   "name": "红色优酸乳",
   "glyph": "红",
   "text": "增伤大幅；若本关已喝过绿色优酸乳，本次伤害无视护盾",
   "ops": [
    {
     "t": "atk",
     "n": 3,
     "who": "self"
    },
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c131",
   "name": "包场",
   "glyph": "包",
   "text": "增伤大幅；本关敌方所有回复类效果减半（全场被包下）",
   "ops": [
    {
     "t": "atk",
     "n": 3,
     "who": "self"
    }
   ]
  },
  {
   "id": "c132",
   "name": "执敲扑而鞭笞天下",
   "glyph": "执",
   "text": "增伤大幅；击杀时把该敌人剩余的增伤层数抢过来据为己有",
   "ops": [
    {
     "t": "atk",
     "n": 3,
     "who": "self"
    }
   ]
  },
  {
   "id": "c133",
   "name": "万剑归心",
   "glyph": "万",
   "text": "增伤大幅；把全队成员的增伤集中到自己身上一次打出，之后各归各位",
   "ops": [
    {
     "t": "atk",
     "n": 3,
     "who": "self"
    },
    {
     "t": "atk",
     "n": 1,
     "who": "allAlly"
    }
   ]
  },
  {
   "id": "c134",
   "name": "红色豆本豆",
   "glyph": "红",
   "text": "增伤大幅；每回合开始偷取一个敌方增益转成增伤，偷不到则自伤小幅",
   "ops": [
    {
     "t": "atk",
     "n": 3,
     "who": "self"
    },
    {
     "t": "selfdmg",
     "n": 1,
     "who": "self"
    },
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c135",
   "name": "内卷",
   "glyph": "内",
   "text": "增伤小幅，受伤小幅增加；场上有其他内卷时，双方增伤互相叠加、受伤也互相叠加",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c136",
   "name": "豆本豆",
   "glyph": "豆",
   "text": "增伤小幅；两个【豆本豆】同时在场时合并成一个【红色豆本豆】",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c137",
   "name": "反复品鉴",
   "glyph": "反",
   "text": "增伤大幅；本关每打出一张同名卡，这张卡的增伤再翻一倍",
   "ops": [
    {
     "t": "atk",
     "n": 3,
     "who": "self"
    }
   ]
  },
  {
   "id": "c138",
   "name": "纸杯蛋糕",
   "glyph": "纸",
   "text": "增伤小幅，可叠加；叠满时把整叠层数做成一个【蛋糕】送给队友，队友用一个回合后消失",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c139",
   "name": "见字如面(增伤条)",
   "glyph": "见",
   "text": "增伤小幅，可叠加；满层时把整份层数原样传给一名队友，自己清零",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c140",
   "name": "能量守恒",
   "glyph": "能",
   "text": "增伤小幅，可叠加；队友掉血时自己加速攒层并回血少许",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    },
    {
     "t": "heal",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c141",
   "name": "元气森林",
   "glyph": "元",
   "text": "增伤小幅，可叠加；层数越高，本关受到的治疗量越高（越打越能奶）",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c142",
   "name": "吉他",
   "glyph": "吉",
   "text": "增伤小幅，可叠加；每弹一层，本关全队回血量增加少许",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    },
    {
     "t": "heal",
     "n": 1,
     "who": "allAlly"
    }
   ]
  },
  {
   "id": "c143",
   "name": "美少女的香汗",
   "glyph": "美",
   "text": "增伤小幅，可叠加；集齐条件时额外多拿一张增益，并提升愉悦值",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    },
    {
     "t": "joy",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c144",
   "name": "数学",
   "glyph": "数",
   "text": "增伤小幅，可叠加；满层时出一道【题】，敌方答错则被压制速度，答对则自己清零",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c145",
   "name": "遗失红包",
   "glyph": "遗",
   "text": "增伤小幅，可叠加；关末按层数额外多拿增益，层数顺延到下一关",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c146",
   "name": "exposure",
   "glyph": "e",
   "text": "增伤小幅，可叠加；每暴露一层，敌方一个增益失效一层",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c147",
   "name": "aminous(增伤条)",
   "glyph": "a",
   "text": "增伤小幅，可叠加；集齐英语三件套时整叠转为一次大幅增伤",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c148",
   "name": "presentation(增伤条)",
   "glyph": "p",
   "text": "增伤小幅，可叠加；登台时把层数展示给全场，队友共享一半层数",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c149",
   "name": "采风",
   "glyph": "采",
   "text": "增伤小幅，可叠加；每次采风记录一种敌方卡的样式，集齐多种后解锁一张临时秘法",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c150",
   "name": "人山人海",
   "glyph": "人",
   "text": "增伤小幅，可叠加；我方角色越多，每层额外拿得越多",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c151",
   "name": "产能激增",
   "glyph": "产",
   "text": "增伤小幅，可叠加；叠满时回血小幅，并把过剩产能转成一张随机增益",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    },
    {
     "t": "heal",
     "n": 2,
     "who": "self"
    }
   ]
  },
  {
   "id": "c152",
   "name": "B班杀",
   "glyph": "B",
   "text": "增伤小幅，可叠加；本关每次击杀额外再叠一层并加速少许",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c153",
   "name": "飞驰人生",
   "glyph": "飞",
   "text": "打完速度中幅提升、增伤大幅；本关剩余回合数越少，增伤越高",
   "ops": [
    {
     "t": "atk",
     "n": 3,
     "who": "self"
    }
   ]
  },
  {
   "id": "c154",
   "name": "单调递增",
   "glyph": "单",
   "text": "每次攻击伤害必须比上次高，没做到就自伤小幅；连续达标三次解锁一次无视护盾",
   "ops": [
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    },
    {
     "t": "selfdmg",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c155",
   "name": "自己写的自己受着",
   "glyph": "自",
   "text": "增伤小幅、回血小幅、再增伤小幅；本关写下的一条效果会被敌人复制并反作用于自己一次",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    },
    {
     "t": "heal",
     "n": 2,
     "who": "self"
    }
   ]
  },
  {
   "id": "c156",
   "name": "仙人掌特调",
   "glyph": "仙",
   "text": "增伤小幅，自伤小幅；带刺，被攻击时反扎对方一次小幅",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    },
    {
     "t": "selfdmg",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c157",
   "name": "京东校园",
   "glyph": "京",
   "text": "抄自己一个增益，增伤小幅；抄来的增益次日（下一关）送达，本关先贷款使用",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    },
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c158",
   "name": "清风逐韶华",
   "glyph": "清",
   "text": "抄自己一个增益，增伤小幅；抄来的增益带【溯】标记，用掉后原卡回到手牌",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    },
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c159",
   "name": "生化奶牛",
   "glyph": "生",
   "text": "增伤小幅，叠满回血小幅；产奶可喂给一名队友，使其下回合增伤小幅",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    },
    {
     "t": "heal",
     "n": 2,
     "who": "self"
    }
   ]
  },
  {
   "id": "c160",
   "name": "九一学社",
   "glyph": "九",
   "text": "我方增伤小幅，凑满后全队再小幅；凑满时发起一次【时政点评】，看敌方手牌并作废其一",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "allAlly"
    }
   ]
  },
  {
   "id": "c161",
   "name": "淘宝",
   "glyph": "淘",
   "text": "多拿一张增益，增伤小幅；多拿的这张可退货换一张同类型",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c162",
   "name": "排练",
   "glyph": "排",
   "text": "多拿一张增益，增伤小幅；本关第二次用此卡时，增伤按已排练次数结算",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c163",
   "name": "斗尺",
   "glyph": "斗",
   "text": "多拿一张增益，增伤小幅；与敌方比大小，赢了抢对方一张增益，输了送一张",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c164",
   "name": "有备无患",
   "glyph": "有",
   "text": "多拿一张增益，增伤小幅；存起来的增益在自己血低于一半时自动打出",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c166",
   "name": "手串",
   "glyph": "手",
   "text": "行动值小幅提升；每拨动一圈（一次行动）记录一颗，满圈时本关多行动一次",
   "ops": [
    {
     "t": "extra",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c168",
   "name": "减数分裂",
   "glyph": "减",
   "text": "清空自身全部加成，换增伤中幅；被清掉的加成分裂成两个半份分给两名队友",
   "ops": [
    {
     "t": "atk",
     "n": 2,
     "who": "self"
    }
   ]
  },
  {
   "id": "c169",
   "name": "生物",
   "glyph": "生",
   "text": "回血小幅；溢出部分转为护盾",
   "ops": [
    {
     "t": "heal",
     "n": 2,
     "who": "self"
    },
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c170",
   "name": "冰红茶可乐",
   "glyph": "冰",
   "text": "回血小幅；满血时改为获得护盾并加速少许",
   "ops": [
    {
     "t": "heal",
     "n": 2,
     "who": "self"
    },
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c171",
   "name": "雀巢茶萃",
   "glyph": "雀",
   "text": "回血小幅；连喝三瓶，第三瓶改为回血中幅并获得护盾",
   "ops": [
    {
     "t": "heal",
     "n": 3,
     "who": "self"
    },
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c172",
   "name": "供需平衡",
   "glyph": "供",
   "text": "回血小幅；我方回血总量与受伤总量拉平时，全队获得护盾中幅",
   "ops": [
    {
     "t": "heal",
     "n": 2,
     "who": "self"
    },
    {
     "t": "heal",
     "n": 1,
     "who": "allAlly"
    },
    {
     "t": "shield",
     "n": 3,
     "who": "self"
    }
   ]
  },
  {
   "id": "c173",
   "name": "Deep Sleep",
   "glyph": "D",
   "text": "回血小幅，自己出手延后；睡满一觉后醒来首击必中",
   "ops": [
    {
     "t": "heal",
     "n": 2,
     "who": "self"
    },
    {
     "t": "push",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c174",
   "name": "雀巢咖啡",
   "glyph": "雀",
   "text": "行动值中幅提升；提神期间不可被减速，结束后陷入一次出手延后",
   "ops": [
    {
     "t": "extra",
     "n": 2,
     "who": "self"
    },
    {
     "t": "push",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c175",
   "name": "肛铁侠",
   "glyph": "肛",
   "text": "减伤小幅；每次减伤给自己攒一层铁，满层时把铁铸成护盾中幅",
   "ops": [
    {
     "t": "less",
     "n": 1,
     "who": "self"
    },
    {
     "t": "shield",
     "n": 3,
     "who": "self"
    }
   ]
  },
  {
   "id": "c176",
   "name": "铁甲小宝",
   "glyph": "铁",
   "text": "减伤小幅；叠满减伤后变形，本关多行动一次",
   "ops": [
    {
     "t": "less",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c177",
   "name": "请假条",
   "glyph": "请",
   "text": "自伤小幅，得护盾小幅，自己出手延后；归队时速度小幅提升",
   "ops": [
    {
     "t": "shield",
     "n": 2,
     "who": "self"
    },
    {
     "t": "push",
     "n": 1,
     "who": "target"
    },
    {
     "t": "selfdmg",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c178",
   "name": "片刻光明",
   "glyph": "片",
   "text": "挡掉下一次伤害或负面状态；挡下的是致命伤则改为回血中幅",
   "ops": [
    {
     "t": "heal",
     "n": 3,
     "who": "self"
    }
   ]
  },
  {
   "id": "c182",
   "name": "我是外星人",
   "glyph": "我",
   "text": "挡掉一次负面状态，减伤小幅；母星召回：本关首次离场后以半血返回一次",
   "ops": [
    {
     "t": "less",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c183",
   "name": "正能量",
   "glyph": "正",
   "text": "回血小幅，本关首次致命时不死留血；留血后全队获得正能量，各回血少许",
   "ops": [
    {
     "t": "heal",
     "n": 2,
     "who": "self"
    }
   ]
  },
  {
   "id": "c184",
   "name": "《气球》",
   "glyph": "《",
   "text": "回血小幅，本关首次致命时不死留血；气球破了吓敌方全体出手延后一次 [改]",
   "ops": [
    {
     "t": "heal",
     "n": 2,
     "who": "self"
    },
    {
     "t": "push",
     "n": 1,
     "who": "allEnemy"
    }
   ]
  },
  {
   "id": "c185",
   "name": "魔术技巧",
   "glyph": "魔",
   "text": "回血小幅，本关首次致命时不死留血；留血时随机从帽子里摸一张增益",
   "ops": [
    {
     "t": "heal",
     "n": 2,
     "who": "self"
    }
   ]
  },
  {
   "id": "c186",
   "name": "晒太阳",
   "glyph": "晒",
   "text": "自己出手延后，增伤小幅，得护盾小幅；晒足两回合后充能，下次技能必定命中",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    },
    {
     "t": "shield",
     "n": 2,
     "who": "self"
    },
    {
     "t": "push",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c188",
   "name": "水房",
   "glyph": "水",
   "text": "饮数次回血小幅，溢出部分转护盾；饮尽时爆发一次大回血（热量存储）",
   "ops": [
    {
     "t": "heal",
     "n": 2,
     "who": "self"
    },
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c189",
   "name": "海绵",
   "glyph": "海",
   "text": "受到伤害减半，减掉的部分转为护盾（反伤分流）",
   "ops": [
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c190",
   "name": "牛奶盒",
   "glyph": "牛",
   "text": "血量低于一半时，本回合回血翻倍（残血爆发）",
   "ops": [
    {
     "t": "heal",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c191",
   "name": "保温杯",
   "glyph": "保",
   "text": "下回合受到的伤害减半，并回血小幅",
   "ops": [
    {
     "t": "heal",
     "n": 2,
     "who": "self"
    }
   ]
  },
  {
   "id": "c192",
   "name": "创可贴",
   "glyph": "创",
   "text": "自伤后立刻回血少许，并获得护盾少许",
   "ops": [
    {
     "t": "heal",
     "n": 1,
     "who": "self"
    },
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    },
    {
     "t": "selfdmg",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c193",
   "name": "急救包",
   "glyph": "急",
   "text": "血量低于一半时直接使用，回血中幅并获得护盾中幅",
   "ops": [
    {
     "t": "heal",
     "n": 3,
     "who": "self"
    },
    {
     "t": "shield",
     "n": 3,
     "who": "self"
    }
   ]
  },
  {
   "id": "c194",
   "name": "献血",
   "glyph": "献",
   "text": "自伤中幅，全队回血小幅，自己愉悦值小幅提升",
   "ops": [
    {
     "t": "heal",
     "n": 2,
     "who": "allAlly"
    },
    {
     "t": "selfdmg",
     "n": 1,
     "who": "self"
    },
    {
     "t": "joy",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c195",
   "name": "献血证",
   "glyph": "献",
   "text": "本关累计自伤，关末等量回血；累计越高下关加速越高（自伤积累）",
   "ops": [
    {
     "t": "heal",
     "n": 1,
     "who": "self"
    },
    {
     "t": "selfdmg",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c196",
   "name": "回光返照",
   "glyph": "回",
   "text": "血量低于一线时，本回合增伤大幅、速度大幅提升（残血爆发）",
   "ops": [
    {
     "t": "atk",
     "n": 3,
     "who": "self"
    }
   ]
  },
  {
   "id": "c197",
   "name": "续命",
   "glyph": "续",
   "text": "本关首次致命时留极少血，并获得护盾中幅与速度中幅",
   "ops": [
    {
     "t": "shield",
     "n": 3,
     "who": "self"
    }
   ]
  },
  {
   "id": "c198",
   "name": "自习室",
   "glyph": "自",
   "text": "本关不死、血量锁在极低；关末按残余血量换愉悦值与护盾 [需底层功能]",
   "ops": [
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    },
    {
     "t": "joy",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c199",
   "name": "铁布衫",
   "glyph": "铁",
   "text": "减伤数回合，结束时爆发加速（护盾反制）",
   "ops": [
    {
     "t": "less",
     "n": 1,
     "who": "self"
    },
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c200",
   "name": "金钟罩",
   "glyph": "金",
   "text": "获得护盾中幅，带盾期间受伤减少；护盾被打破时反打并减速（护盾反制反锁）",
   "ops": [
    {
     "t": "shield",
     "n": 3,
     "who": "self"
    }
   ]
  },
  {
   "id": "c201",
   "name": "护身符",
   "glyph": "护",
   "text": "把下一次负面状态吃掉，转为等量护盾（负面吃成盾）",
   "ops": [
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c202",
   "name": "反弹护盾",
   "glyph": "反",
   "text": "带盾期间被打，反弹伤害并回血少许（护盾反制）",
   "ops": [
    {
     "t": "heal",
     "n": 1,
     "who": "self"
    },
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c203",
   "name": "换血",
   "glyph": "换",
   "text": "与目标交换当前血量；自己血量更低时额外获得护盾与加速（血量交换）",
   "ops": [
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c204",
   "name": "以血还血",
   "glyph": "以",
   "text": "受伤时一半回给自己、一半打回去；若带护盾则全部回给自己（反伤分流）",
   "ops": [
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c205",
   "name": "校医院值班表",
   "glyph": "校",
   "text": "本关关末愉悦值最高的角色额外复生一次 [需底层功能]",
   "ops": [
    {
     "t": "joy",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c206",
   "name": "开盒",
   "glyph": "开",
   "text": "去掉敌人一个增益，并偷成自己的（偷取）",
   "ops": [
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c207",
   "name": "政治",
   "glyph": "政",
   "text": "去掉敌人一个增益，并使其本关不能再获得同类型增益（封禁一类牌）",
   "ops": [
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c208",
   "name": "春药",
   "glyph": "春",
   "text": "去掉敌人一个增益，把它卸到自己装备栏当作一次性装备使用（卸成装备）",
   "ops": [
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c209",
   "name": "质壁分离",
   "glyph": "质",
   "text": "去掉敌人一个增益，使其本回合所有装备效果失效（装备失效）",
   "ops": [
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c210",
   "name": "身后有眼",
   "glyph": "身",
   "text": "去掉敌人一个增益；若去掉的是隐身或闪避类，改为造成伤害中幅（破隐）",
   "ops": [
    {
     "t": "true",
     "n": 2,
     "who": "target"
    },
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c211",
   "name": "目击！圣遗物",
   "glyph": "目",
   "text": "去掉敌人一个增益，并换成一张随机增益塞回对方牌库（换掉一个增益）",
   "ops": [
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c212",
   "name": "大调查",
   "glyph": "大",
   "text": "查看敌方手牌，然后挑一个增益去掉（看牌后摘取）",
   "ops": [
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c213",
   "name": "试弱电荷",
   "glyph": "试",
   "text": "查看敌方增益，有则去掉一个；无则自己获得护盾小幅（有则摘，无则盾）",
   "ops": [
    {
     "t": "shield",
     "n": 2,
     "who": "self"
    },
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c214",
   "name": "我超！盒",
   "glyph": "我",
   "text": "开盒翻面，本次去掉的增益改为复制给自己并额外再摸一张（开盒翻面）",
   "ops": [
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c215",
   "name": "大扫除",
   "glyph": "大",
   "text": "去掉全体一个增益；每去掉一个，自己回血小幅（全体清扫）",
   "ops": [
    {
     "t": "heal",
     "n": 2,
     "who": "self"
    },
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c216",
   "name": "抓情侣",
   "glyph": "抓",
   "text": "抄敌人一个增益给自己；若敌方场上还有其【情侣】，两位一起被削弱",
   "ops": [
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c217",
   "name": "调座位2.0",
   "glyph": "调",
   "text": "抄敌人一个增益给自己；把被抄者在队列里的位置往后挪一格",
   "ops": [
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c218",
   "name": "与子同袍",
   "glyph": "与",
   "text": "抄敌人一个增益给自己；护盾在队友间共享",
   "ops": [
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    },
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c219",
   "name": "九龙抬棺",
   "glyph": "九",
   "text": "抄敌人一个增益给自己；棺材压顶，被抄者下回合出手延后",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "target"
    },
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c220",
   "name": "你再卷一个试试",
   "glyph": "你",
   "text": "自己挨打后抄敌人一个增益",
   "ops": [
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c221",
   "name": "疏散演练",
   "glyph": "疏",
   "text": "敌人不去掉一个增益，就造成伤害小幅",
   "ops": [
    {
     "t": "true",
     "n": 1,
     "who": "target"
    },
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c222",
   "name": "真的在印了",
   "glyph": "真",
   "text": "去掉敌人一个增益，给它挂[素材]，它打出的增益无效；同时目标数次行动无法回血（沉默恢复）",
   "ops": [
    {
     "t": "heal",
     "n": 1,
     "who": "self"
    },
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c225",
   "name": "图书馆(事件)",
   "glyph": "图",
   "text": "造成伤害中幅后，目标数次行动无法回血（沉默恢复）",
   "ops": [
    {
     "t": "heal",
     "n": 1,
     "who": "self"
    },
    {
     "t": "true",
     "n": 2,
     "who": "target"
    }
   ]
  },
  {
   "id": "c226",
   "name": "禁止鸣笛",
   "glyph": "禁",
   "text": "敌出战出手延后；其下次发声类效果失效（发声惩罚）",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c227",
   "name": "厕所香薰",
   "glyph": "厕",
   "text": "敌出战出手延后；被熏到的目标下回合无法使用装备",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c228",
   "name": "透明胶",
   "glyph": "透",
   "text": "敌出战出手延后；被贴住的目标本回合不能打出增益卡",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c229",
   "name": "军训",
   "glyph": "军",
   "text": "敌出战出手延后，本回合我方先动；敌方全体行动值各减一点",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "allEnemy"
    }
   ]
  },
  {
   "id": "c230",
   "name": "铁窗泪",
   "glyph": "铁",
   "text": "把敌出战踢出场一会儿（移出一轮）；其归队后带一层【案底】，受伤增加",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c231",
   "name": "上课了",
   "glyph": "上",
   "text": "敌方全体出手延后；最后拍卡的那一方丢光手牌",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "allEnemy"
    }
   ]
  },
  {
   "id": "c232",
   "name": "神秘校领导2.0",
   "glyph": "神",
   "text": "敌方全体出手延后；被点名的目标下回合被冻结",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "allEnemy"
    }
   ]
  },
  {
   "id": "c233",
   "name": "苦难行军",
   "glyph": "苦",
   "text": "敌方全体出手延后，速度小幅下降；走完全程者反被我方夹击一次",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "allEnemy"
    }
   ]
  },
  {
   "id": "c234",
   "name": "仙之人兮列如麻",
   "glyph": "仙",
   "text": "敌方全体出手延后；镇压两轮，期间无法行动",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "allEnemy"
    }
   ]
  },
  {
   "id": "c235",
   "name": "横眉冷对千夫指",
   "glyph": "横",
   "text": "敌方全体出手延后，自己自伤小幅、下次增伤小幅；手机制裁，其下回合选牌被替换",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    },
    {
     "t": "push",
     "n": 1,
     "who": "allEnemy"
    },
    {
     "t": "selfdmg",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c236",
   "name": "杜绝霸凌",
   "glyph": "杜",
   "text": "本回合打过人的角色立刻挨等量伤害，并出手延后",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c237",
   "name": "热力环流",
   "glyph": "热",
   "text": "我方全体出手延后，敌方全体也出手延后；手牌在队伍间左传",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "allEnemy"
    }
   ]
  },
  {
   "id": "c238",
   "name": "今天的作业",
   "glyph": "今",
   "text": "给敌人挂标记，它下回合出手延后；交不齐则再延一回合",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c239",
   "name": "惊鸿一瞥",
   "glyph": "惊",
   "text": "给敌人挂标记，它下回合出手延后；照面之敌本关无法隐身",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c240",
   "name": "BGM",
   "glyph": "B",
   "text": "给敌人挂标记，它下回合出手延后；集齐三份标记时触发愉悦值",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "target"
    },
    {
     "t": "joy",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c241",
   "name": "英语",
   "glyph": "英",
   "text": "给敌人挂标记，它下回合出手延后；集齐英语三件套时改为冻结两回合",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c242",
   "name": "砸瓦鲁多",
   "glyph": "砸",
   "text": "敌方全体出手延后，自己本关增伤中幅；时间停止期间敌方所有持续伤害停走",
   "ops": [
    {
     "t": "atk",
     "n": 2,
     "who": "self"
    },
    {
     "t": "push",
     "n": 1,
     "who": "allEnemy"
    }
   ]
  },
  {
   "id": "c243",
   "name": "抚琴",
   "glyph": "抚",
   "text": "给敌人挂标记，之后它易伤小幅；琴音共鸣，标记者受伤时向两侧扩散",
   "ops": [
    {
     "t": "stack",
     "key": "vuln",
     "n": 1,
     "max": 3,
     "who": "target",
     "tick": false
    }
   ]
  },
  {
   "id": "c244",
   "name": "龟兔赛跑·杯壁下流",
   "glyph": "龟",
   "text": "敌方全体速度小幅下降，自己增伤小幅；领先者被杯壁挡下，落后者加速反超",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c245",
   "name": "弹射起步",
   "glyph": "弹",
   "text": "速度大幅提升；起步冲撞第一个挡路的敌人造成伤害并使其倒地一回合",
   "ops": [
    {
     "t": "true",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c246",
   "name": "汽车总动员",
   "glyph": "汽",
   "text": "我方全体速度中幅提升；排头车破风，全队额外获得减伤",
   "ops": [
    {
     "t": "less",
     "n": 1,
     "who": "allAlly"
    }
   ]
  },
  {
   "id": "c247",
   "name": "男士香水",
   "glyph": "男",
   "text": "行动值大幅提升，但会吸引敌人优先打你；被打三次后香水用完",
   "ops": [
    {
     "t": "extra",
     "n": 2,
     "who": "self"
    }
   ]
  },
  {
   "id": "c248",
   "name": "小心地滑",
   "glyph": "小",
   "text": "自己出手延后；起身时速度小幅提升",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c249",
   "name": "我在班上玩米塔",
   "glyph": "我",
   "text": "自己出手延后；本关不死但不可行动，关末按残余血量换愉悦",
   "ops": [
    {
     "t": "push",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c250",
   "name": "伟伟到来",
   "glyph": "伟",
   "text": "召唤一个有血量的替身替你挡刀；伟伟在场时全队愉悦值小幅提升",
   "ops": [
    {
     "t": "summon",
     "name": "替身",
     "hp": 4,
     "who": "self"
    },
    {
     "t": "joy",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c251",
   "name": "易碎物品",
   "glyph": "易",
   "text": "召唤替身替你挡刀；替身死亡时在攻击者装备上留下负面状态",
   "ops": [
    {
     "t": "summon",
     "name": "替身",
     "hp": 4,
     "who": "self"
    }
   ]
  },
  {
   "id": "c252",
   "name": "倒树",
   "glyph": "倒",
   "text": "召唤替身替你挡刀；替身被打掉时打断对方摸牌",
   "ops": [
    {
     "t": "summon",
     "name": "替身",
     "hp": 4,
     "who": "self"
    }
   ]
  },
  {
   "id": "c253",
   "name": "套蛙",
   "glyph": "套",
   "text": "召唤替身，两只在场时每回合多送一张牌（送的牌必为增益卡）",
   "ops": [
    {
     "t": "summon",
     "name": "替身",
     "hp": 4,
     "who": "self"
    }
   ]
  },
  {
   "id": "c254",
   "name": "带刀小绿",
   "glyph": "带",
   "text": "召唤替身替你挡刀；替身每回合给一个三选一行动",
   "ops": [
    {
     "t": "summon",
     "name": "替身",
     "hp": 4,
     "who": "self"
    }
   ]
  },
  {
   "id": "c255",
   "name": "高雅人士",
   "glyph": "高",
   "text": "召唤替身并按其回合行动，跳到目标格触发问答",
   "ops": [
    {
     "t": "summon",
     "name": "替身",
     "hp": 4,
     "who": "self"
    }
   ]
  },
  {
   "id": "c256",
   "name": "19号旧日实验体",
   "glyph": "1",
   "text": "回合结束召唤替身，同时去掉全体一个增益；替身在场时敌方全部增益失效，并按累积伤害结算",
   "ops": [
    {
     "t": "summon",
     "name": "替身",
     "hp": 4,
     "who": "self"
    },
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  },
  {
   "id": "c257",
   "name": "说你不想在这里我也不想在这里",
   "glyph": "说",
   "text": "召唤替身替你挡刀；替身在场时敌方无法召唤",
   "ops": [
    {
     "t": "summon",
     "name": "替身",
     "hp": 4,
     "who": "self"
    }
   ]
  },
  {
   "id": "c258",
   "name": "套娃",
   "glyph": "套",
   "text": "召唤替身替你挨伤害；替身被打掉时再开出一只小替身",
   "ops": [
    {
     "t": "summon",
     "name": "替身",
     "hp": 4,
     "who": "self"
    }
   ]
  },
  {
   "id": "c259",
   "name": "替身",
   "glyph": "替",
   "text": "召唤替身替你挨伤害；替身在场时本体不可选中",
   "ops": [
    {
     "t": "summon",
     "name": "替身",
     "hp": 4,
     "who": "self"
    }
   ]
  },
  {
   "id": "c260",
   "name": "突击检查",
   "glyph": "突",
   "text": "自伤中幅，下次增伤小幅；自伤部分转为护盾",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    },
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    },
    {
     "t": "selfdmg",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c261",
   "name": "对不起",
   "glyph": "对",
   "text": "自伤小幅，下次增伤小幅，本关仅一次",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    },
    {
     "t": "selfdmg",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c262",
   "name": "过期牛奶",
   "glyph": "过",
   "text": "自伤小幅，增伤小幅；自伤部分转为护盾",
   "ops": [
    {
     "t": "atk",
     "n": 1,
     "who": "self"
    },
    {
     "t": "shield",
     "n": 1,
     "who": "self"
    },
    {
     "t": "selfdmg",
     "n": 1,
     "who": "self"
    }
   ]
  },
  {
   "id": "c264",
   "name": "男同小说",
   "glyph": "男",
   "text": "本关增伤中幅、速度中幅提升，但只能打敌方血最多的那个 [改]",
   "ops": [
    {
     "t": "atk",
     "n": 2,
     "who": "self"
    }
   ]
  },
  {
   "id": "c267",
   "name": "垃圾桶里的补充练习",
   "glyph": "垃",
   "text": "抄回本关丢掉过的一个增益，并额外再摸一张",
   "ops": [
    {
     "t": "steal",
     "n": 1,
     "who": "target"
    }
   ]
  }
 ],
 "field": [
  {
   "id": "f01",
   "name": "阶梯教室",
   "glyph": "阶",
   "text": "战斗开始时，我方全体本局伤害 +1。",
   "ops": [
    {
     "t": "fieldAtk",
     "n": 1
    }
   ]
  },
  {
   "id": "f02",
   "name": "操场跑道",
   "glyph": "跑",
   "text": "战斗开始时，我方全体本局每回合行动次数上限 +1。",
   "ops": [
    {
     "t": "fieldExtra",
     "n": 1
    }
   ]
  },
  {
   "id": "f03",
   "name": "医务室",
   "glyph": "医",
   "text": "战斗开始时，我方全体回复 3 点生命。",
   "ops": [
    {
     "t": "fieldHeal",
     "n": 3
    }
   ]
  },
  {
   "id": "f04",
   "name": "食堂后厨",
   "glyph": "厨",
   "text": "战斗开始时，我方全体生命上限 +2 并回复 2 点。",
   "ops": [
    {
     "t": "fieldMaxHp",
     "n": 2
    }
   ]
  },
  {
   "id": "f05",
   "name": "小卖部门口",
   "glyph": "卖",
   "text": "战斗开始时，我方全体获得 2 点护盾。",
   "ops": [
    {
     "t": "fieldShield",
     "n": 2
    }
   ]
  },
  {
   "id": "f06",
   "name": "图书馆",
   "glyph": "书",
   "text": "战斗开始时，我方全体本局受到伤害 -1。",
   "ops": [
    {
     "t": "fieldLess",
     "n": 1
    }
   ]
  },
  {
   "id": "f07",
   "name": "广播站",
   "glyph": "播",
   "text": "战斗开始时，对敌方出战角色造成 2 点真实伤害。",
   "ops": [
    {
     "t": "fieldStrike",
     "n": 2
    }
   ]
  },
  {
   "id": "f08",
   "name": "天台",
   "glyph": "台",
   "text": "战斗开始时，我方出战角色本局伤害 +2。",
   "ops": [
    {
     "t": "fieldFrontAtk",
     "n": 2
    }
   ]
  }
 ]
};
