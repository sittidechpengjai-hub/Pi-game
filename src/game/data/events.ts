import { BlessingDef, BlessingId, GameEventDef } from '../types';

export const BLESSINGS: Record<BlessingId, BlessingDef> = {
  iron_oath: {
    id: 'iron_oath',
    name: 'คำสาบานเหล็กกล้า',
    desc: 'ATK ทั้งอาณาจักร +4 และทะลุเกราะ +1',
    color: '#e06d3b',
  },
  golden_charter: {
    id: 'golden_charter',
    name: 'กฎบัตรทองคำ',
    desc: 'รับเหรียญ +5 ทุกรอบ และขยายขีดจำกัดทรัพยากร +25',
    color: '#d9a441',
  },
  verdant_vitality: {
    id: 'verdant_vitality',
    name: 'พรแห่งพงไพร',
    desc: 'พลังชีวิตสูงสุดเมือง +12 และฟื้นฟู +3 ทุกรอบ',
    color: '#3fb07a',
  },
  storm_focus: {
    id: 'storm_focus',
    name: 'เนตรแห่งพายุ',
    desc: 'มานา +3 ทุกรอบ และหน่วยระยะไกลโจมตีแรงขึ้น +4',
    color: '#38a8e8',
  },
  ancient_expansion: {
    id: 'ancient_expansion',
    name: 'เข็มทิศโบราณ',
    desc: 'ขยายกระดานทันที +3 ช่อง และวางสิ่งปลูกสร้างบนป่าได้',
    color: '#c48bff',
  },
  shadow_edge: {
    id: 'shadow_edge',
    name: 'คมเงาราตรี',
    desc: 'ATK ทั้งอาณาจักร +7 แต่ลด HP สูงสุดเมือง 6',
    color: '#a364d8',
  },
  dawn_aegis: {
    id: 'dawn_aegis',
    name: 'โล่รุ่งอรุณ',
    desc: 'เริ่มทุกศึกพร้อมโล่ +14 และ DEF +3',
    color: '#6ca0dc',
  },
  arcane_tide: {
    id: 'arcane_tide',
    name: 'กระแสดารา',
    desc: 'แปลงมานาทุก 2 หน่วยเป็นโล่เริ่มต้น และมานา +3/รอบ',
    color: '#d6689b',
  },
};

export const RANDOM_EVENTS: GameEventDef[] = [
  {
    id: 'evt_merchant_caravan',
    title: 'ขบวนคาราวานหลงทาง',
    subtitle: 'เหตุการณ์ระหว่างทาง',
    kind: 'event',
    description: 'พ่อค้าต่างแดนขอพักพิงหน้ากำแพงเมือง พร้อมเสนอแลกเปลี่ยนของล้ำค่าในราคาพิเศษ',
    iconKey: 'caravan',
    choices: [
      {
        id: 'trade_gold_hp',
        label: 'จ่าย 15 เหรียญ ซื้อยาสมานแผล (+14 HP)',
        costCheck: { gold: 15 },
        outcomeText: 'เมืองได้รับการดูแลอย่างดี ฟื้นฟูพลังชีวิต +14',
        effect: { gold: -15, hp: 14 },
      },
      {
        id: 'help_food',
        label: 'บริจาค 10 เสบียง รับการ์ดข้ามฝ่ายแบบสุ่ม',
        costCheck: { food: 10 },
        outcomeText: 'พ่อค้ามอบตำราลับจากต่างอาณาจักรให้เป็นสิ่งตอบแทน',
        effect: { food: -10, grantRandomFactionCard: true },
      },
      {
        id: 'tax_them',
        label: 'เก็บค่าผ่านทาง (+18 เหรียญ)',
        outcomeText: 'คลังเมืองได้เหรียญเพิ่มอย่างปลอดภัย',
        effect: { gold: 18 },
      },
    ],
  },
  {
    id: 'evt_ancient_ruin',
    title: 'ซากวิหารลึกลับ',
    subtitle: 'เหตุการณ์เสี่ยงดวง',
    kind: 'event',
    description: 'นักสำรวจพบประตูหินสลักอักขระโบราณ ด้านในอาจซ่อนสมบัติหรือกับดักอันตราย',
    iconKey: 'ruin',
    choices: [
      {
        id: 'enter_ruin',
        label: 'บุกเข้าสำรวจ (เสีย 8 HP · รับการ์ดหายาก + 10 มานา)',
        riskTag: 'ความเสี่ยงสูง',
        costCheck: { hp: 8 },
        outcomeText: 'แม้บาดเจ็บจากกับดัก แต่ได้คัมภีร์หายากและมานามหาศาล!',
        effect: { hp: -8, mana: 10, grantRareCard: true },
      },
      {
        id: 'study_outside',
        label: 'ถอดรหัสด้านนอก (+14 มานา)',
        outcomeText: 'ปลอดภัยและได้เก็บเกี่ยวมานาจากอักขระรอบนอก',
        effect: { mana: 14 },
      },
      {
        id: 'expand_map',
        label: 'จ่าย 12 เหรียญ ทำแผนที่ขยายพื้นที่ (+2 ช่อง)',
        costCheck: { gold: 12 },
        outcomeText: 'นักทำแผนที่เปิดเส้นทางรอบซากวิหารสำเร็จ ขยายกระดาน +2 ช่อง',
        effect: { gold: -12, expandTiles: 2 },
      },
    ],
  },
  {
    id: 'evt_village_rescue',
    title: 'หมู่บ้านถูกปิดล้อม',
    subtitle: 'เหตุการณ์พันธมิตร',
    kind: 'event',
    description: 'ชาวบ้านใกล้ชายแดนส่งสัญญาณขอความช่วยเหลือจากการโจมตีของกองโจรเร่ร่อน',
    iconKey: 'village',
    choices: [
      {
        id: 'send_troops',
        label: 'ส่งเสบียงช่วย 12 หน่วย (รับโล่ +10 ศึกหน้า & ฟื้น +8 HP)',
        costCheck: { food: 12 },
        outcomeText: 'ชาวบ้านซาบซึ้งและส่งทหารอาสามาช่วยป้องกันเมือง',
        effect: { food: -12, shieldBonus: 10, hp: 8 },
      },
      {
        id: 'share_magic',
        label: 'จ่าย 10 มานา ขับไล่กองโจร (อัปเกรดการ์ดบนกระดาน 1 ใบ)',
        costCheck: { mana: 10 },
        outcomeText: 'พลังเวททำให้กองทัพมีขวัญกำลังใจ การ์ดบนกระดานได้รับการอัปเกรด!',
        effect: { mana: -10, upgradeRandomCard: true },
      },
      {
        id: 'recruit_labor',
        label: 'รับผู้ลี้ภัยเข้าทำงาน (+15 เสบียง, +10 เหรียญ)',
        outcomeText: 'แรงงานใหม่ช่วยเพิ่มผลผลิตให้เมืองทันที',
        effect: { food: 15, gold: 10 },
      },
    ],
  },
  {
    id: 'evt_forge_masters',
    title: 'ช่างตีเหล็กพเนจร',
    subtitle: 'เหตุการณ์พัฒนาอาณาจักร',
    kind: 'event',
    description: 'คณะช่างตีเหล็กฝีมือเยี่ยมแวะมาขอใช้เตาหลอมเพื่อแลกกับการเสริมอาวุธให้กองทัพ',
    iconKey: 'anvil',
    choices: [
      {
        id: 'upgrade_board',
        label: 'จ่าย 16 เหรียญ อัปเกรดการ์ด 1 ใบ (+เลเวล)',
        costCheck: { gold: 16 },
        outcomeText: 'อาวุธและสิ่งปลูกสร้างถูกขัดเกลาจนแข็งแกร่งขึ้น!',
        effect: { gold: -16, upgradeRandomCard: true },
      },
      {
        id: 'buy_iron',
        label: 'แลก 10 มานาเป็น 20 เหรียญ',
        costCheck: { mana: 10 },
        outcomeText: 'อาวุธเวทถูกซื้อไปด้วยราคาสูง',
        effect: { mana: -10, gold: 20 },
      },
      {
        id: 'free_shield',
        label: 'ซ่อมแซมกำแพงเมือง (โล่ +8 ศึกหน้า)',
        outcomeText: 'ช่างเหล็กช่วยเสริมคานประตูเมืองชั่วคราว',
        effect: { shieldBonus: 8 },
      },
    ],
  },
  {
    id: 'evt_moon_shrine',
    title: 'ศิลาจันทราส่องแสง',
    subtitle: 'เหตุการณ์เสี่ยงดวง',
    kind: 'event',
    description: 'แสงสีม่วงฉายเหนือทุ่งหญ้า พลังโบราณพร้อมมอบพรแลกกับคำมั่นสัญญา',
    iconKey: 'moon',
    choices: [
      {
        id: 'blood_gold',
        label: 'แลก 6 HP รับเหรียญ +26',
        riskTag: 'แลกเลือด',
        costCheck: { hp: 6 },
        outcomeText: 'พลังจันทราเสกทองคำโบราณขึ้นหน้าประตูเมือง',
        effect: { hp: -6, gold: 26 },
      },
      {
        id: 'expand_cap',
        label: 'ขยายเพดานเก็บทรัพยากรทุกชนิด +30',
        outcomeText: 'คลังและยุ้งฉางถูกเสริมด้วยเวทมิติ',
        effect: { capBonus: 30, mana: 6 },
      },
      {
        id: 'peace_heal',
        label: 'รับพรแห่งความสงบ (+10 HP)',
        outcomeText: 'ความเหน็ดเหนื่อยของชาวเมืองจางหายไป',
        effect: { hp: 10 },
      },
    ],
  },
];

export const BLESSING_EVENTS: GameEventDef[] = [
  {
    id: 'bless_act_1',
    title: 'พรจากผู้พิทักษ์โบราณ',
    subtitle: 'เลือกพรประจำช่วง',
    kind: 'blessing',
    description: 'อาณาจักรของคุณพิสูจน์ความกล้าหาญได้สำเร็จ ผู้พิทักษ์เสนอพรศักดิ์สิทธิ์หนึ่งประการเพื่อเดินทางต่อ',
    iconKey: 'crown',
    choices: [
      {
        id: 'pick_iron',
        label: 'คำสาบานเหล็กกล้า — ATK +4 และทะลุเกราะ +1',
        outcomeText: 'กองทัพได้รับพลังโจมตีถาวร +4 และทะลุเกราะ +1',
        effect: { blessing: 'iron_oath' },
      },
      {
        id: 'pick_gold',
        label: 'กฎบัตรทองคำ — เหรียญ +5/รอบ และเพดาน +25',
        outcomeText: 'สภาการค้าเจริญรุ่งเรืองอย่างก้าวกระโดด',
        effect: { blessing: 'golden_charter', gold: 15 },
      },
      {
        id: 'pick_expand',
        label: 'เข็มทิศโบราณ — ขยายกระดาน +3 ช่อง และสร้างบนป่าได้',
        outcomeText: 'อาณาจักรขยายพรมแดนกว้างขวางและผสานกับผืนป่า',
        effect: { blessing: 'ancient_expansion', expandTiles: 3 },
      },
    ],
  },
  {
    id: 'bless_act_2',
    title: 'ศิลาแห่งสามสภา',
    subtitle: 'เลือกพรประจำช่วง',
    kind: 'blessing',
    description: 'พายุแห่งสงครามทวีความรุนแรง เลือกแนวทางที่จะพลิกโฉมกฎของอาณาจักรคุณ',
    iconKey: 'star',
    choices: [
      {
        id: 'pick_verdant',
        label: 'พรแห่งพงไพร — HP สูงสุด +12 และฟื้น +3/รอบ',
        outcomeText: 'เมืองของคุณแข็งแรงและฟื้นฟูตัวเองได้ต่อเนื่อง',
        effect: { blessing: 'verdant_vitality', maxHp: 12, hp: 12 },
      },
      {
        id: 'pick_storm',
        label: 'เนตรแห่งพายุ — มานา +3/รอบ และหน่วยระยะไกล ATK +4',
        outcomeText: 'สายลมหนุนส่งลูกศรและอักขระของกองทัพ',
        effect: { blessing: 'storm_focus', mana: 12 },
      },
      {
        id: 'pick_arcane',
        label: 'กระแสดารา — มานา 2 = โล่ 1 และมานา +3/รอบ',
        outcomeText: 'มานาคงเหลือจะกลายเป็นเกราะป้องกันเมืองอัตโนมัติ',
        effect: { blessing: 'arcane_tide', mana: 10 },
      },
    ],
  },
  {
    id: 'bless_act_3',
    title: 'คำปฏิญาณก่อนบัลลังก์',
    subtitle: 'เลือกพรขั้นสูงสุด',
    kind: 'blessing',
    description: 'เหลือเพียงช่วงสุดท้ายก่อนถึงบัลลังก์เก้าอาณาจักร จงเลือกพรที่จะนำทางสู่ชัยชนะ',
    iconKey: 'eclipse',
    choices: [
      {
        id: 'pick_shadow',
        label: 'คมเงาราตรี — ATK +7 (HP สูงสุด -6)',
        riskTag: 'ความเสี่ยงสูง',
        outcomeText: 'อาณาจักรโอบรับพลังมืดเพื่อความเด็ดขาดในการบุก',
        effect: { blessing: 'shadow_edge', maxHp: -6 },
      },
      {
        id: 'pick_aegis',
        label: 'โล่รุ่งอรุณ — โล่เริ่มศึก +14 และ DEF +3',
        outcomeText: 'กำแพงแสงสว่างปกป้องเมืองของคุณทุกการต่อสู้',
        effect: { blessing: 'dawn_aegis', hp: 10 },
      },
      {
        id: 'pick_iron_2',
        label: 'คำสาบานเหล็กกล้า — ATK +4 และทะลุเกราะ +1',
        outcomeText: 'เสริมพลังคมดาบให้เจาะเกราะศัตรูช่วงสุดท้าย',
        effect: { blessing: 'iron_oath', expandTiles: 2 },
      },
    ],
  },
];

export const PREBOSS_EVENTS: Record<1 | 2 | 3, GameEventDef> = {
  1: {
    id: 'preboss_1',
    title: 'เตรียมรับศึกบอส: จ้าวป้อมเหล็กหลอม',
    subtitle: 'ทางเลือกก่อนศึกใหญ่ (รอบที่ 8)',
    kind: 'preboss',
    description: 'เสียงปืนใหญ่ดังมาจากหุบเขาเถ้า คุณมีเวลาตัดสินใจครั้งสุดท้ายก่อนปะทะจ้าวป้อม',
    iconKey: 'boss',
    choices: [
      {
        id: 'pb1_sabotage',
        label: 'ลอบทำลายเสบียงศัตรู (จ่าย 12 เหรียญ · ลด HP บอส 15%)',
        costCheck: { gold: 12 },
        outcomeText: 'สายลับวางเพลิงคลังดินปืน บอสจะเริ่มศึกด้วย HP ลดลง 15%',
        effect: { gold: -12, nextEnemyDebuffHp: 15 },
      },
      {
        id: 'pb1_fortify',
        label: 'เสริมแนวปราการ (+16 โล่ในศึกนี้ & ฟื้น +8 HP)',
        outcomeText: 'ทหารช่างเร่งเสริมเหล็กดามประตูเมืองพร้อมรับการบุก',
        effect: { shieldBonus: 16, hp: 8 },
      },
      {
        id: 'pb1_train',
        label: 'ฝึกซ้อมเข้ม (ขยายกระดาน +1 & มานา +10)',
        outcomeText: 'พื้นที่วางทัพถูกจัดระเบียบใหม่พร้อมรับมือ',
        effect: { expandTiles: 1, mana: 10 },
      },
    ],
  },
  2: {
    id: 'preboss_2',
    title: 'เตรียมรับศึกบอส: ราชินีมหาพายุ',
    subtitle: 'ทางเลือกก่อนศึกใหญ่ (รอบที่ 16)',
    kind: 'preboss',
    description: 'เมฆดำหมุนวนเหนือกำแพงเมือง สายฟ้าฟาดลงมาไม่ขาดสาย เลือกแผนรับมือทันที',
    iconKey: 'storm',
    choices: [
      {
        id: 'pb2_ground',
        label: 'สร้างสายล่อฟ้า (จ่าย 14 เหรียญ · ลด ATK บอส 5 หน่วย)',
        costCheck: { gold: 14 },
        outcomeText: 'สายล่อฟ้าลดความรุนแรงของพายุลงอย่างเห็นได้ชัด',
        effect: { gold: -14, nextEnemyDebuffAtk: 5 },
      },
      {
        id: 'pb2_rally',
        label: 'ระดมเสบียงเต็มพิกัด (+18 โล่ & +12 HP)',
        outcomeText: 'เมืองเตรียมพร้อมรับมือสายฟ้าฟาดทุกระลอก',
        effect: { shieldBonus: 18, hp: 12 },
      },
      {
        id: 'pb2_upgrade',
        label: 'ปลุกอักขระโบราณ (อัปเกรดการ์ดบนกระดาน 1 ใบ)',
        outcomeText: 'พลังอาณาจักรพุ่งสูงขึ้นพร้อมสู้ศึกกลางเวหา',
        effect: { upgradeRandomCard: true, mana: 8 },
      },
    ],
  },
  3: {
    id: 'preboss_3',
    title: 'ศึกตัดสิน: จักรพรรดิสุริยคราส',
    subtitle: 'ทางเลือกก่อนศึกสุดท้าย (รอบที่ 24)',
    kind: 'preboss',
    description: 'นี่คือการปะทะครั้งสุดท้ายเพื่อชิงบัลลังก์เก้าอาณาจักร จงเลือกแผนเด็ดขาด!',
    iconKey: 'eclipse',
    choices: [
      {
        id: 'pb3_strike',
        label: 'โจมตีตัดกำลัง (จ่าย 18 เหรียญ · ลด HP บอส 18% และ ATK -4)',
        costCheck: { gold: 18 },
        outcomeText: 'กองหน้าจู่โจมทัพหน้าของจักรพรรดิจนเสียกระบวน!',
        effect: { gold: -18, nextEnemyDebuffHp: 18, nextEnemyDebuffAtk: 4 },
      },
      {
        id: 'pb3_last_stand',
        label: 'รวมพลังทุกฝ่าย (+24 โล่ & ฟื้น +18 HP)',
        outcomeText: 'ทุกอาณาจักรพันธมิตรส่งแสงแห่งความหวังมาปกป้องกำแพง',
        effect: { shieldBonus: 24, hp: 18 },
      },
      {
        id: 'pb3_all_in',
        label: 'ขยายแนวรบสูงสุด (ขยายกระดาน +2 & อัปเกรด 1 ใบ)',
        outcomeText: 'เปิดพรมแดนเต็มกำลังเพื่อใช้ทุกคอมโบที่มี!',
        effect: { expandTiles: 2, upgradeRandomCard: true },
      },
    ],
  },
};
