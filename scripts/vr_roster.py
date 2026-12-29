"""VirtuaReal complete 112-member roster, generation groups, and official Bilibili UIDs."""

import re

VR_GROUPS = [
    {"id": "29", "label": "29期", "color": "#c026d3"},
    {"id": "28", "label": "28期", "color": "#0891b2"},
    {"id": "27", "label": "27期", "color": "#2563eb"},
    {"id": "24-26", "label": "24–26期", "color": "#059669"},
    {"id": "20-23", "label": "20–23期", "color": "#7c3aed"},
    {"id": "17-19", "label": "17–19期", "color": "#d97706"},
    {"id": "old", "label": "1–16期元老", "color": "#e11d48"},
    {"id": "link", "label": "Link / Star", "color": "#6366f1"},
]


def map_group_id(gen: str, branch: str) -> str:
    """Map VR_ROSTER `gen` / `branch` fields into canonical dashboard group ids."""
    br = (branch or "").strip()
    g = (gen or "").strip()
    if br in ("Link", "Star") or g in ("Link", "Star") or g.startswith("Link") or g.startswith("Star"):
        return "link"
    m = re.match(r"^(\d+)", g)
    if m:
        num = int(m.group(1))
        if num >= 29:
            return "29"
        if num == 28:
            return "28"
        if num == 27:
            return "27"
        if 24 <= num <= 26:
            return "24-26"
        if 20 <= num <= 23:
            return "20-23"
        if 17 <= num <= 19:
            return "17-19"
        if 1 <= num <= 16:
            return "old"
    return "old"


VR_ROSTER = [
    # ==================== VRP 29期 ====================
    {"id": "白石真", "en": "Makoto", "branch": "VRP", "gen": "29期", "status": "现役"},
    {"id": "凛凛奈", "en": "Nana", "branch": "VRP", "gen": "29期", "status": "现役"},
    {"id": "灯久", "en": "Tokyu", "branch": "VRP", "gen": "29期", "status": "现役"},
    {"id": "池野原", "en": "Hara", "branch": "VRP", "gen": "29期", "status": "现役"},
    # ==================== VRP 28期 ====================
    {"id": "小松绿", "en": "Viridis", "branch": "VRP", "gen": "28期", "status": "现役"},
    {"id": "枝堇", "en": "Sumire", "branch": "VRP", "gen": "28期", "status": "现役"},
    {"id": "灯羽啾", "en": "Chu2u", "branch": "VRP", "gen": "28期", "status": "现役"},
    {"id": "四时小路", "en": "Yotsuji Komichi", "branch": "VRP", "gen": "28期", "status": "暂停活动"},
    # ==================== VRP 27期 ====================
    {"id": "灰泽满", "en": "Hazel", "branch": "VRP", "gen": "27期", "status": "现役"},
    {"id": "十六萤", "en": "Izayoi", "branch": "VRP", "gen": "27期", "status": "现役"},
    {"id": "克罗雅", "en": "Kloa", "branch": "VRP", "gen": "27期", "status": "现役"},
    {"id": "莉蔻", "en": "Liko", "branch": "VRP", "gen": "27期", "status": "现役"},
    # ==================== VRP 26期 ====================
    {"id": "犬绒", "en": "Mofu", "branch": "VRP", "gen": "26期", "status": "现役"},
    {"id": "柚雨", "en": "Kioi", "branch": "VRP", "gen": "26期", "status": "现役"},
    {"id": "能能", "en": "Nori", "branch": "VRP", "gen": "26期", "status": "现役"},
    # ==================== VRP 25期 ====================
    {"id": "三理", "en": "Mitsuri", "branch": "VRP", "gen": "25期", "status": "现役"},
    {"id": "命依", "en": "Mei", "branch": "VRP", "gen": "25期", "status": "现役"},
    {"id": "沐毛", "en": "Meme", "branch": "VRP", "gen": "25期", "status": "现役"},
    {"id": "妮慕", "en": "Nimue", "branch": "VRP", "gen": "25期", "status": "现役"},
    # ==================== VRP 24期 ====================
    {"id": "泽音", "en": "Melody", "branch": "VRP", "gen": "24期", "status": "现役"},
    # ==================== VRP 23期 ====================
    {"id": "花礼", "en": "Harei", "branch": "VRP", "gen": "23期", "status": "现役"},
    {"id": "水鸟川桃代", "en": "Momoka", "branch": "VRP", "gen": "23期", "status": "现役"},
    {"id": "点酥", "en": "Susu", "branch": "VRP", "gen": "23期", "status": "现役"},
    # ==================== VRP 22期 ====================
    {"id": "阿命", "en": "Inochi", "branch": "VRP", "gen": "22期", "status": "毕业/解约"},
    {"id": "鬼间", "en": "Kima", "branch": "VRP", "gen": "22期", "status": "毕业/解约"},
    # ==================== VRP 21期 ====================
    {"id": "米汀", "en": "Nagisa", "branch": "VRP", "gen": "21期", "status": "现役"},
    {"id": "帕可", "en": "Pako", "branch": "VRP", "gen": "21期", "status": "现役"},
    {"id": "雪烛", "en": "Yukisyo", "branch": "VRP", "gen": "21期", "status": "现役"},
    {"id": "向阳", "en": "Hihi", "branch": "VRP", "gen": "21期", "status": "毕业/解约"},
    # ==================== VRP 20期 ====================
    {"id": "兔川弥月", "en": "Mizuki", "branch": "VRP", "gen": "20期", "status": "现役"},
    {"id": "入福步", "en": "Irifuku Ayumi", "branch": "VRP", "gen": "20期", "status": "毕业/解约"},
    {"id": "离枝", "en": "Richi", "branch": "VRP", "gen": "20期", "status": "毕业/解约"},
    {"id": "蜜言", "en": "Mikoto", "branch": "VRP", "gen": "20期", "status": "毕业/解约"},
    {"id": "漆羽", "en": "Urushiha", "branch": "VRP", "gen": "20期", "status": "毕业/解约"},
    {"id": "晴一", "en": "Haruichi", "branch": "VRP", "gen": "20期", "status": "毕业/解约"},
    # ==================== VRP 19期 ====================
    {"id": "雨纪", "en": "Ameki", "branch": "VRP", "gen": "19期", "status": "现役"},
    {"id": "哎小呜", "en": "Awu", "branch": "VRP", "gen": "19期", "status": "现役"},
    {"id": "未知夜", "en": "Michiya", "branch": "VRP", "gen": "19期", "status": "现役"},
    {"id": "初濑", "en": "Hatsuse", "branch": "VRP", "gen": "19期", "status": "毕业/解约"},
    # ==================== VRP 18期 ====================
    {"id": "栞栞", "en": "Shiori", "branch": "VRP", "gen": "18期", "status": "现役"},
    {"id": "伊舞", "en": "Eve", "branch": "VRP", "gen": "18期", "status": "毕业/解约"},
    {"id": "欧珀", "en": "Opal", "branch": "VRP", "gen": "18期", "status": "毕业/解约"},
    # ==================== VRP 17期 ====================
    {"id": "岁己", "en": "Sui", "branch": "VRP", "gen": "17期", "status": "现役"},
    {"id": "莱恩", "en": "Leo", "branch": "VRP", "gen": "17期", "status": "现役"},
    {"id": "江乱", "en": "Era", "branch": "VRP", "gen": "17期", "status": "毕业/解约"},
    # ==================== VRP 16期 ====================
    {"id": "雾深", "en": "Girimi", "branch": "VRP", "gen": "16期", "status": "现役"},
    {"id": "希维", "en": "Sybil", "branch": "VRP", "gen": "16期", "status": "毕业/解约"},
    {"id": "狩砂", "en": "Karisa", "branch": "VRP", "gen": "16期", "status": "毕业/解约"},
    {"id": "希侑", "en": "Kiyuu", "branch": "VRP", "gen": "16期", "status": "毕业/解约"},
    # ==================== VRP 15期 ====================
    {"id": "尤格", "en": "Yog", "branch": "VRP", "gen": "15期", "status": "现役"},
    {"id": "暴食", "en": "Hunger", "branch": "VRP", "gen": "15期", "status": "现役"},
    {"id": "克克", "en": "Keke", "branch": "VRP", "gen": "15期", "status": "毕业/解约"},
    {"id": "友夏", "en": "Uka", "branch": "VRP", "gen": "15期", "status": "毕业/解约"},
    # ==================== VRP 14期 ====================
    {"id": "瑞娅", "en": "Rhea", "branch": "VRP", "gen": "14期", "status": "现役"},
    {"id": "库伽", "en": "Hakuja", "branch": "VRP", "gen": "14期", "status": "现役"},
    {"id": "恋诗夜", "en": "Koxia", "branch": "VRP", "gen": "14期", "status": "毕业/解约"},
    {"id": "未羽", "en": "Miyu", "branch": "VRP", "gen": "14期", "status": "毕业/解约"},
    {"id": "夜宫", "en": "Yomiya", "branch": "VRP", "gen": "14期", "status": "毕业/解约"},
    # ==================== VRP 13期 ====================
    {"id": "轴伊", "en": "Joi", "branch": "VRP", "gen": "13期", "status": "现役"},
    {"id": "桃星", "en": "Tocci", "branch": "VRP", "gen": "13期", "status": "现役"},
    {"id": "吉吉", "en": "Kiti", "branch": "VRP", "gen": "13期", "status": "现役"},
    {"id": "绮楼", "en": "Qilou", "branch": "VRP", "gen": "13期", "status": "现役"},
    # ==================== VRP 12期 ====================
    {"id": "勾檀", "en": "Mayumi", "branch": "VRP", "gen": "12期", "status": "现役"},
    {"id": "九十九", "en": "Tsukumo", "branch": "VRP", "gen": "12期", "status": "毕业/解约"},
    {"id": "犬童", "en": "Kendou", "branch": "VRP", "gen": "12期", "status": "毕业/解约"},
    {"id": "蕾米", "en": "Remi", "branch": "VRP", "gen": "12期", "status": "毕业/解约"},
    # ==================== VRP 11期 ====================
    {"id": "千幽", "en": "Chiyuu", "branch": "VRP", "gen": "11期", "status": "现役"},
    {"id": "伊深", "en": "Imi", "branch": "VRP", "gen": "11期", "status": "毕业/解约"},
    {"id": "田野柴", "en": "Tanoshiba", "branch": "VRP", "gen": "11期", "status": "毕业/解约"},
    {"id": "茉里", "en": "Mari", "branch": "VRP", "gen": "11期", "status": "毕业/解约"},
    # ==================== VRP 10期 ====================
    {"id": "勺", "en": "Shaun", "branch": "VRP", "gen": "10期", "status": "现役"},
    {"id": "悠亚", "en": "Yua", "branch": "VRP", "gen": "10期", "status": "毕业/解约"},
    {"id": "星宸", "en": "Sirius", "branch": "VRP", "gen": "10期", "status": "现役"},
    {"id": "瑞芙", "en": "Reve", "branch": "VRP", "gen": "10期", "status": "现役"},
    # ==================== VRP 9期 ====================
    {"id": "若月千春", "en": "Chiharu", "branch": "VRP", "gen": "9期", "status": "现役"},
    {"id": "清良", "en": "Kiyora", "branch": "VRP", "gen": "9期", "status": "毕业/解约"},
    {"id": "卡欧斯", "en": "Chaos", "branch": "VRP", "gen": "9期", "status": "毕业/解约"},
    # ==================== VRP 7期 ====================
    {"id": "桃濑雪绘", "en": "Yukie", "branch": "VRP", "gen": "7期", "status": "现役"},
    {"id": "沙夜", "en": "Saya", "branch": "VRP", "gen": "7期", "status": "现役"},
    {"id": "夜之中星也", "en": "Seiya", "branch": "VRP", "gen": "7期", "status": "毕业/解约"},
    # ==================== VRP 8期 ====================
    {"id": "花留", "en": "Karu", "branch": "VRP", "gen": "8期", "status": "毕业/解约"},
    {"id": "紫纪", "en": "Shiki", "branch": "VRP", "gen": "8期", "status": "毕业/解约"},
    {"id": "帕克丝", "en": "Pax", "branch": "VRP", "gen": "8期", "status": "毕业/解约"},
    {"id": "萨麦尔", "en": "Samael", "branch": "VRP", "gen": "8期", "status": "毕业/解约"},
    # ==================== VRP 6期 ====================
    {"id": "阿萨", "en": "Aza", "branch": "VRP", "gen": "6期", "status": "现役"},
    {"id": "罗伊", "en": "Roi", "branch": "VRP", "gen": "6期", "status": "毕业/解约"},
    {"id": "八木迪之", "en": "Yagi", "branch": "VRP", "gen": "6期", "status": "现役"},
    {"id": "度人", "en": "Tabibito", "branch": "VRP", "gen": "6期", "status": "现役"},
    # ==================== VRP 2期 ====================
    {"id": "七海", "en": "Nana7mi", "branch": "VRP", "gen": "2期", "status": "现役"},
    {"id": "光一", "en": "Kouichi", "branch": "VRP", "gen": "2期", "status": "现役"},
    # ==================== VRP 1期 ====================
    {"id": "艾因", "en": "Eine", "branch": "VRP", "gen": "1期", "status": "现役"},
    {"id": "琉绮", "en": "Ruki", "branch": "VRP", "gen": "1期", "status": "毕业/解约"},
    # ==================== VRP 5期 ====================
    {"id": "弥希", "en": "Miki", "branch": "VRP", "gen": "5期", "status": "毕业/解约"},
    {"id": "真绯瑠", "en": "Mahiru", "branch": "VRP", "gen": "5期", "status": "现役"},
    {"id": "星弥", "en": "Hoshimi", "branch": "VRP", "gen": "5期", "status": "毕业/解约"},
    # ==================== VRP 3期 ====================
    {"id": "无理", "en": "Muri", "branch": "VRP", "gen": "3期", "status": "毕业/解约"},
    # ==================== VRP 4期 ====================
    {"id": "有加", "en": "Plus", "branch": "VRP", "gen": "4期", "status": "毕业/解约"},
    # ==================== Link Link ====================
    {"id": "阿梓", "en": "Azusa", "branch": "Link", "gen": "Link", "status": "现役"},
    {"id": "明前奶绿", "en": "Mingqian Nailv", "branch": "Link", "gen": "Link", "status": "现役"},
    {"id": "小可学妹", "en": "Kero", "branch": "Link", "gen": "Link", "status": "现役"},
    # ==================== Link Link(四禧丸子) ====================
    {"id": "沐霂", "en": "Queenie", "branch": "Link", "gen": "Link(四禧丸子)", "status": "现役"},
    {"id": "梨安", "en": "Lian", "branch": "Link", "gen": "Link(四禧丸子)", "status": "现役"},
    {"id": "恬豆", "en": "Bekki", "branch": "Link", "gen": "Link(四禧丸子)", "status": "现役"},
    {"id": "又一", "en": "Yoyi", "branch": "Link", "gen": "Link(四禧丸子)", "status": "现役"},
    # ==================== Link Link ====================
    {"id": "安堂稻荷", "en": "Andou Inari", "branch": "Link", "gen": "Link", "status": "现役"},
    {"id": "宫园凛", "en": "Miyazono Rin", "branch": "Link", "gen": "Link", "status": "现役"},
    {"id": "诺莺", "en": "Nox", "branch": "Link", "gen": "Link", "status": "现役"},
    {"id": "糯依", "en": "Noi", "branch": "Link", "gen": "Link", "status": "毕业/解约"},
    {"id": "蜜球兔", "en": "Mitsusa", "branch": "Link", "gen": "Link", "status": "毕业/解约"},
    # ==================== Star Star ====================
    {"id": "菜菜子", "en": "Nanako", "branch": "Star", "gen": "Star", "status": "现役"},
    {"id": "祖娅纳惜", "en": "Aria", "branch": "Star", "gen": "Star", "status": "毕业/解约"},
    {"id": "泠鸢yousa", "en": "Yousa", "branch": "Star", "gen": "Star", "status": "毕业/解约"},
]


# Official Bilibili UIDs (mid) for all 112 VirtuaReal members
VR_BILIBILI_MIDS = {
    # VRP 29期
    "白石真": 2060951902,
    "凛凛奈": 2104338047,
    "灯久": 2089290293,
    "池野原": 1353427874,
    # VRP 28期
    "小松绿": 1891335475,
    "枝堇": 1150976664,
    "灯羽啾": 2138961136,
    "四时小路": 1512246445,
    # VRP 27期
    "灰泽满": 1298779265,
    "十六萤": 1149064559,
    "克罗雅": 2091418780,
    "莉蔻": 1536601294,
    # VRP 26期
    "犬绒": 1125641408,
    "柚雨": 1096820127,
    "能能": 1439370289,
    # VRP 25期
    "三理": 2030198123,
    "命依": 1985811151,
    "沐毛": 1848752274,
    "妮慕": 1085959883,
    # VRP 24期
    "泽音": 1203217682,
    # VRP 23期
    "花礼": 1048135385,
    "水鸟川桃代": 2040984069,
    "点酥": 1323355750,
    # VRP 22期
    "阿命": 1526446007,
    "鬼间": 1570525137,
    # VRP 21期
    "米汀": 2124647716,
    "帕可": 1978590132,
    "雪烛": 2039332008,
    "向阳": 1694351351,
    # VRP 20期
    "兔川弥月": 1789460279,
    "入福步": 1297910179,
    "离枝": 2080519347,
    "蜜言": 1609795310,
    "漆羽": 2057377595,
    "晴一": 1616183604,
    # VRP 19期
    "雨纪": 1932862336,
    "哎小呜": 1567394869,
    "未知夜": 1296515170,
    "初濑": 1711724633,
    # VRP 18期
    "栞栞": 1609526545,
    "伊舞": 1542516095,
    "欧珀": 1827139579,
    # VRP 17期
    "岁己": 1954091502,
    "莱恩": 1116072703,
    "江乱": 1739085910,
    # VRP 16期
    "雾深": 1484169431,
    "希维": 1405589619,
    "狩砂": 690608714,
    "希侑": 1155425566,
    # VRP 15期
    "尤格": 690608709,
    "暴食": 690608710,
    "克克": 690608711,
    "友夏": 690608712,
    # VRP 14期
    "瑞娅": 690608698,
    "库伽": 690608695,
    "恋诗夜": 690608690,
    "未羽": 690608692,
    "夜宫": 690608689,
    # VRP 13期
    "轴伊": 61639371,
    "桃星": 690608704,
    "吉吉": 690608688,
    "绮楼": 690608696,
    # VRP 12期
    "勾檀": 690608693,
    "九十九": 690608702,
    "犬童": 690608701,
    "蕾米": 690608687,
    # VRP 11期
    "千幽": 690608691,
    "伊深": 690608694,
    "田野柴": 690608706,
    "茉里": 690608686,
    # VRP 10期
    "勺": 666726801,
    "悠亚": 666726799,
    "星宸": 666726800,
    "瑞芙": 666726802,
    # VRP 9期
    "若月千春": 558070433,
    "清良": 558070436,
    "卡欧斯": 628292881,
    # VRP 7期
    "桃濑雪绘": 56748733,
    "沙夜": 490331391,
    "夜之中星也": 319810877,
    # VRP 8期
    "花留": 370687588,
    "紫纪": 370687372,
    "帕克丝": 370688671,
    "萨麦尔": 370689210,
    # VRP 6期
    "阿萨": 480680646,
    "罗伊": 480745939,
    "八木迪之": 480675481,
    "度人": 474369808,
    # VRP 2期
    "七海": 434334701,
    "光一": 434401868,
    # VRP 1期
    "艾因": 421267475,
    "琉绮": 420249427,
    # VRP 5期
    "弥希": 477317922,
    "真绯瑠": 477306079,
    "星弥": 477342747,
    # VRP 3期
    "无理": 455916618,
    # VRP 4期
    "有加": 472845978,
    # Link Link
    "阿梓": 7706705,
    "明前奶绿": 2132180406,
    "小可学妹": 14387072,
    # Link Link(四禧丸子)
    "沐霂": 1878154667,
    "梨安": 1900141897,
    "恬豆": 1660392980,
    "又一": 1217754423,
    # Link Link
    "安堂稻荷": 392505232,
    "宫园凛": 12485637,
    "诺莺": 529249,
    "糯依": 176836079,
    "蜜球兔": 1750561,
    # Star Star
    "菜菜子": 595407557,
    "祖娅纳惜": 3046429,
    "泠鸢yousa": 282994,
}
