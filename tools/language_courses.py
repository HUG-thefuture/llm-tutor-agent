"""Build the introductory courses. Only repository-authored programs are used."""
import json
from pathlib import Path
from textwrap import indent

SOURCE = Path(__file__).resolve().parents[1] / "data" / "language_syntax.json"


def program(spec, body, expr, helper=""):
    """Put each lesson in a fresh, runnable file, including imports and entry point."""
    lines = [body, spec["print"].replace("@", expr)]
    main = indent("\n".join(filter(None, lines)), " " * spec["indent"])
    return spec["wrapper"].replace("#fn", helper).replace("#body", main).strip()


def sample(title, concept, trace, pitfall, question, choices, answer, reason,
           example, value, code, output, why, task, hint, edit, expected):
    return dict(title=title, concept=concept, trace=trace, pitfall=pitfall,
                question=question, choices=choices, answer=answer, reason=reason,
                example=example, value=str(value), code=code, output=str(output),
                why=why, task=task, hint=hint, edit=edit, expected=str(expected))


def basics(spec):
    def show(body, expr, helper=""):
        return program(spec, body, expr, helper)

    price, branch, array, loop, function = spec["notes"]
    checkout = show(spec["variables"], spec["product"])
    order = checkout.replace("qty" + spec["assign"] + "3", "qty" + spec["assign"] + "5")
    yield sample(
        "变量与表达式", "买 3 本单价 8 元的笔记本，怎样让程序计算总价？变量给数据起名，表达式把数据组合成一个新值。"
        "把单价和数量分别命名为 price 和 qty，换一张订单只需改数据。\n" + price,
        "把 8 存为单价，3 存为数量。读出两个数做乘法，得到 24。最后一行输出结果，两个原值仍然不变。",
        "数字和带引号的文本可能有不同的运算规则。计算金额时先确认输入的类型和单位。",
        "如果每本优惠 2 元，应该先算什么？", ["单价减 2，再乘数量", "总价减 2", "数量减 2"], 0,
        "每本都优惠，所以每个单位都要少算 2 元。总价减 2 只使用了一次优惠。",
        checkout, 24, order, 40, "数量变成 5，单价仍是 8。相乘得到 40。",
        "现在改成整笔订单只减 2 元。保留原单价和数量，输出实付金额。", "先求乘积，再从整个乘积中减去 2。",
        order.replace(spec["product"], "(" + spec["product"] + ") - 2"), 38)

    decision = show(spec["branch"], spec["flag"])
    boundary = decision.replace("58", "60")
    yield sample(
        "条件与分支", "学校规定 60 分及以上记为通过。比较表达式会产生真假结果，程序据此选择执行路径。"
        "先把通过标记设为 0，条件成立时再改为 1。\n" + branch,
        "score 取 58。比较 58 ≥ 60 得到假，因此跳过赋值，输出最初的 0。",
        "大于和大于等于只在临界值处表现不同。至少用 59、60、61 各测一次。",
        "要把恰好 60 分也算作通过，该选哪个条件？", ["score > 60", "score >= 60", "score < 60"], 1,
        "等号把分界点包含进来。大于只接受超过分界点的分数。",
        decision, 0, boundary, 1, "60 等于门槛，满足大于等于，标记由 0 改为 1。",
        "把规则改成严格超过 60 分才通过。输入保持 60。", "只改比较运算符。", boundary.replace(">=", ">"), 0)

    sequence = show(spec["array"], spec["middle"])
    changed = sequence.replace("7", "8")
    yield sample(
        "序列与下标", "要记录连续三天的销量，可以把它们按顺序放进一个容器。下标是位置编号，"
        "用下标读取元素时，要先弄清编号从哪里开始。\n" + array,
        "三天的数据依次是 4、7、9。目标是第二天，定位到中间元素后直接输出 7。",
        "第几个元素和元素的值是两回事。访问前确认容器长度，越界可能报错，甚至导致未定义行为。",
        "要找最后一天的销量，首先需要知道什么？", ["最大销量", "所有销量的和", "元素个数和起始下标"], 2,
        "最后一个下标等于起始下标加上元素个数再减 1。最大值出现的位置与日期无关。",
        sequence, 7, changed, 8, "中间位置的值换成了 8，下标不变。",
        "输出第一天和第三天的销量之和，用下标读取两项。", "从第一个下标向后移动两个位置就是第三项。",
        changed.replace(spec["middle"], spec["ends"]), 13)

    total = show(spec["loop"], spec["total"])
    longer = total.replace("4", "5")
    op = "+= " if "+= " in longer else "+ "
    term = spec["term"]
    squared = longer.replace(op + term, op + term + " * " + term)
    yield sample(
        "循环与累加", "遍历就是依次访问一组元素。累加器保存已经处理过的部分结果，每一轮都用旧总数和当前值算出新总数。\n" + loop,
        "开始时总数是 0。读到 2 后变成 2，再加 3 得 5，最后加 4 得 9。循环结束才输出一次。",
        "如果在循环体内把总数重设为 0，前几轮的结果都会丢失。先想想空序列应该得到什么。",
        "读完 2、3，还没有读 4 时，累加器是多少？", ["3", "5", "9"], 1,
        "此时只处理了两个元素。累加器记录它们的和，既包含上一轮，又不会提前读入下一项。",
        total, 9, longer, 10, "按顺序累加得到 2、5、10。注意最后一项变成了 5。",
        "把总和改为平方和。每一项先乘自身，再累加。", "只改变每轮加入的值。不要在循环结束后对总和求平方。",
        squared, 38)

    double = show("", spec["call"], spec["function"])
    another = double.replace("(6)", "(9)").replace("twice 6", "twice 9")
    yield sample(
        "函数与返回值", "把翻倍规则封装成函数，调用者只需提供一个数。定义中的参数是占位名，调用时传入的具体值叫实参。"
        "分清函数怎样接收输入、产生结果，以及调用者怎样使用它。\n" + function,
        "先找到调用处的 6，把它代入函数体。6 乘 2 得 12，结果交给调用处显示。",
        "在函数内部打印和把结果交还给调用者有区别。要继续计算时，先确定调用者实际能拿到什么。",
        "想用同一条翻倍规则处理不同数字，应该改变哪里？", ["每次重写乘法", "给每个数建一个函数", "调用时传入的实参"], 2,
        "函数体描述通用规则，实参提供这次计算的数据。复用的前提是函数体没有写死输入。",
        double, 12, another, 18, "调用传入 9，函数计算 9 × 2。函数定义本身不会额外输出一次。",
        "把函数改为求平方，定义和调用处统一改名为 square。仍然传入 9。",
        "用形参乘形参，调用时只传一次 9。",
        another.replace("twice", "square").replace(spec["double"], spec["square"]), 81)


def sqlite_basics():
    order = "WITH cart(price, qty) AS (VALUES (8, 3))\nSELECT price * qty AS amount FROM cart;"
    five = order.replace("3", "5")
    yield sample(
        "查询与表达式", "SQLite 中的 SELECT 可以对每行计算表达式。WITH 给一段查询起临时名字，VALUES 提供数据。"
        "这里 cart 有 price 和 qty 两列，AS amount 给结果列起别名。",
        "从 cart 读取唯一一行，取出 8 和 3 相乘。结果表只有一列 amount、一行数据 24。",
        "列别名只改变结果的显示名称。SELECT 不会把计算结果写回原表。",
        "哪个子句指定读取哪张表？", ["AS", "FROM", "SELECT"], 1, "FROM 指出数据来源，SELECT 决定输出哪些列或表达式。",
        order, 24, five, 40, "单价仍是 8，数量变为 5，amount 为 40。",
        "整单减 2 元，保留结果列名。", "在 AS 前改计算表达式。", five.replace("qty AS", "qty - 2 AS"), 38)

    case = "WITH scores(x) AS (VALUES (58))\nSELECT CASE WHEN x >= 60 THEN 1 ELSE 0 END FROM scores;"
    edge = case.replace("58", "60")
    yield sample(
        "CASE 条件表达式", "CASE 为每行计算一个值。WHEN 后写判断，条件为真就取 THEN 后的值，否则取 ELSE 的值。END 标记表达式结束。",
        "当前行 x 是 58，未达到门槛，选择 ELSE 的 0。原来的一行仍然保留。",
        "省略 ELSE 且没有条件成立时，结果为 NULL。如果想输出 0，就要明确写出来。",
        "CASE 中多个 WHEN 同时成立，选择哪一项？", ["第一项成立的分支", "最后一项", "所有分支相加"], 0,
        "CASE 按书写顺序判断，找到第一个成立的条件就取对应结果。",
        case, 0, edge, 1, "60 也满足大于等于，取 THEN 的 1。",
        "改为严格大于 60 才取 1。", "保留 ELSE，只改比较。", edge.replace(">=", ">"), 0)

    data = "WITH sales(x) AS (VALUES (4), (9), (7))\n"
    top = data + "SELECT x FROM sales ORDER BY x DESC LIMIT 1;"
    new = top.replace("(9)", "(5)")
    yield sample(
        "排序与取行", "数据表没有默认的可靠顺序。ORDER BY 指定排序键，DESC 从大到小，ASC 从小到大。LIMIT 决定最多保留多少行。",
        "销量按降序变成 9、7、4。LIMIT 1 只留下第一行，因此最高销量为 9。",
        "只写 LIMIT 1 不能保证取到最大值。若并列时还要取其他列，应再指定稳定的次级排序键。",
        "显式取最小值时用哪种顺序？", ["DESC", "任意顺序", "ASC"], 2, "升序时最小值排在第一行。",
        top, 9, new, 7, "数据改成 4、5、7 后，降序首行是 7。",
        "改为返回最小销量。", "保留 LIMIT 1，调换排序方向。", new.replace("DESC", "ASC"), 4)

    total = data + "SELECT SUM(x) FROM sales WHERE x >= 7;"
    changed = total.replace("(7)", "(6)")
    yield sample(
        "行过滤与聚合", "WHERE 先逐行判断是否保留。SUM 把留下的数值合并成总和。没有 GROUP BY 时，整批输入形成一组。",
        "先排除 4，留下 9 和 7，再相加得到 16。可以先把 SUM(x) 换成 x 查看中间结果。",
        "WHERE 作用于聚合之前的行，不能在这里用本层 SUM 的结果过滤分组。",
        "没有行匹配时 SQLite 的 SUM(x) 是多少？", ["0", "NULL", "1"], 1, "SUM 没有可相加的值时返回 NULL，可以用 COALESCE 给出默认值。",
        total, 16, changed, 9, "只有 9 满足条件，所以一行求和仍然得到 9。",
        "保持门槛，改为返回满足条件的行数。", "COUNT(*) 统计保留下来的行。", changed.replace("SUM(x)", "COUNT(*)"), 1)

    groups = ("WITH sales(team, x) AS (VALUES ('A', 4), ('B', 9), ('A', 7))\n"
              "SELECT SUM(x) FROM sales GROUP BY team\nHAVING SUM(x) >= 10;")
    larger = groups.replace("7)", "8)")
    yield sample(
        "分组与 HAVING", "GROUP BY 把键相同的行收在一起，每组分别计算聚合值。HAVING 在聚合后选择要显示的组。",
        "A 组两行合计 11，B 组一行合计 9。门槛为 10，只有 A 组留下，输出 11。",
        "本题恰好只剩一组。日常报表最好同时 SELECT team，才能辨别每个合计属于谁。",
        "要筛选合计超过 10 的团队，应把条件放在哪里？", ["HAVING", "WHERE", "ORDER BY"], 0,
        "合计在分组后才产生，HAVING 此时可以使用 SUM。",
        groups, 11, larger, 12, "A 组合计为 4 + 8，B 组仍然低于门槛。",
        "反过来仅显示总和低于 10 的团队合计。", "在 HAVING 中使用严格小于。", larger.replace(">=", "<"), 9)


# Worked input, worked output, walkthrough, misconception, quiz and rewrite target.
FEATURES = {
    "python": ('"code"', '"abc"', "cba", "从 c 倒退到 b，再到 a。切片返回一个新字符串。",
               "反向遍历需要负步长，步长不能为 0。", "要从头隔一项读一个字符，步长是多少？", "2", "1", "-1", "word[::-1]"),
    "javascript": ("1, 2, 3", "2, 4", "4-8", "先映射为 4 和 8，再把两个结果用连字符连接。",
                   "join 返回字符串，后续不能继续当作数组调用 map。", "哪个调用会返回一个新数组？", "map", "join", "console.log", "x => x * 2"),
    "typescript": ("points: 0", "points: 3", "3", "读取已存在的 points，数值 3 被直接返回。",
                   "用 || 会把有效的 0 也换掉。", "哪个值会触发 ?? 的默认值？", "undefined", "0", "空字符串", "score({ points: 0 })"),
    "java": ("1, 4", "0, 2", "sp", "从下标 0 开始，取 0 和 1 两个位置，停在下标 2 前。",
             "把末端也算进去会多取一个字符。", "合法区间 substring(a, b) 的长度是？", "b - a", "b - a + 1", "a + b", "substring(1, 4)"),
    "c": ("*(p + 1)", "*p", "20", "取下标 1 的地址存进 p，随后解引用，读到 20。",
          "只能读取数组范围内的元素，尾后指针不能解引用。", "p 的类型是 int *，p + 1 跨过多大空间？", "一个 int", "一个数组", "固定 1 字节", "*(p + 1)"),
    "cpp": ("*= 3", "*= 2", "8", "x 依次代表两个原始元素，翻倍后容器为 4、8。",
            "去掉 & 会创建副本，写入副本不会改变元素。", "要直接修改原元素，循环变量选哪一个？", "int& x", "int x", "const int& x", "for (int& x : xs)"),
    "csharp": ("= null", '= "hi"', "2", "name 有实际字符串，读取长度得到 2，无需备用值。",
               "空字符串有值，长度为 0。null 表示没有这个字符串。", "哪个输入会用到备用长度？", "null", '""', '" "', "string? name = null;"),
    "go": ("part[0] = 9", "part[0] = 7", "7", "part 从原切片下标 1 开始。写 part[0] 等价于更新 xs[1]。",
           "复制切片描述信息不会复制底层数据。", "part := xs[1:] 后哪个元素与 part[0] 共享位置？", "xs[1]", "xs[0]", "xs[2]", "part := xs[1:]"),
    "rust": ("get(2)", "get(0)", "5", "第一个位置有效，得到 Some，提取出 5。",
             "直接用方括号索引越界不会走默认分支。", "get 查询不到元素时返回什么？", "None", "Some(0)", "空数组", "get(2)"),
    "kotlin": ('"Kotlin"', '"Hi"', "2", "安全调用读到 Hi 的长度 2，跳过右侧备用值。",
               "空字符串长度为 0，但安全调用仍会执行。", "哪个输入能让 name?.length 得到 null？", "null", '""', '"0"', 'val name: String? = "Kotlin"'),
    "swift": ('"42a"', '"8"', "9", "字符串能解析成整数 8，解包后加 1 得到 9。",
              "强制解包失败会中止程序。先决定无效输入的处理方式。", "Int 无法解析字符串时返回什么？", "nil", "0", "原字符串", 'let text = "42a"'),
    "php": ("=> 0", "=> 3", "3", "按 visits 取出 3，不需要右侧默认值。",
            "用真假判断会误判 0，先区分存在但为零和缺失。", "哪个值会触发 ?? 的默认值？", "null", "0", "false", '$user["visits"] ?? 5'),
    "ruby": ('"red", "blue"', '"cat", "dog"', "CAT/DOG", "每次将单词转大写，收集结果后用斜杠连接。",
             "map 需要块给出要保存的结果，只打印会得到 nil。", "哪个方法负责拼成一个字符串？", "join", "map", "upcase", "w.upcase"),
    "sql": ("(NULL)", "(8)", "3", "三行都有值，COUNT(x) 会把 0 也计入。",
            "比较缺失值应使用 IS NULL。写 x = NULL 无法筛出缺失行。", "哪种写法会统计所有行？", "COUNT(*)", "COUNT(x)", "SUM(x)", "COUNT(x)"),
    "bash": ('"coffee"', '"coffee" "milk"', "3", "引号保留 green tea 中的空格，另外两个饮品各占一个元素。",
             "展开含空格的内容时忘记加双引号可能导致再次分词。", "取数组元素数量该用哪一种？", "${#items[@]}", "${items[0]}", "${#items[0]}", '"${#items[@]}"'),
    "r": ("2, NA, 8", "4, NA, 8", "6", "移除 NA 后，分母只算两个有效值，12 除以 2 得到 6。",
          "把缺失值补成 0 会改变均值的分母。", "mean 中哪个参数会移除缺失项？", "na.rm = TRUE", "na.rm = FALSE", "trim = 0", "mean(x, na.rm = TRUE)"),
}


def feature(d):
    old, new, value, trace, trap, question, correct, b, c, target = FEATURES[d["id"]]
    position = len(d["id"]) % 3
    choices = [b, c]
    choices.insert(position, correct)
    return sample(d["feature"], d["why"], trace, trap, question, choices, position,
                  trace + trap, d["code"].replace(old, new), value, d["code"], d["output"],
                  d["why"], d["task"], trap, d["code"].replace(target, d["edit"]), d["expected"])


def positive(d):
    code = d["example"].replace("7", "10")
    edit = code.replace("> 0", "< 0").replace("positive?", "negative?")
    return sample(
        "筛选与求和", "把统计拆成两个动作。筛选决定哪些数字参与计算，求和再把这些数字合并成一个结果。"
        "即使程序只遍历一次，思考时也可以先列出符合条件的元素。\n" + d["explain"],
        "4 被保留，−2 和 0 被跳过，7 被保留。两个正数之和是 11。",
        "把大于改成大于等于时，总和可能一样，但选中的元素个数会变化。调试时也检查中间结果。",
        "只对正数求和，遇到负数怎么办？", ["加上绝对值", "跳过，继续读取", "停止整个统计"], 1,
        "负数不参与求和，它后面仍可能有要保留的数字。",
        d["example"], 11, code, 14, "符合条件的是 4 和 10。", "只累加负数，保留负号。",
        "让条件只接受比零小的数，求和方式保持原样。", edit, -2)


def project(d):
    language = d["id"]
    template = d["example"].replace("sumPositive", "passingTotal")
    data = {"sql": "(4), (-2), (0), (7)", "bash": "4 -2 0 7"}.get(language, "4, -2, 0, 7")
    scores = {"sql": "(48), (60), (85), (52)", "bash": "48 60 85 52"}.get(language, "48, 60, 85, 52")
    name = {"c": "xs[i]", "kotlin": "it", "swift": "$0", "php": "$x"}.get(language, "x")
    old = "x.positive?" if language == "ruby" else name + " > 0"
    test = name + " >= 60"
    join = {"python": " and ", "sql": " AND ", "r": " & "}.get(language, " && ")
    example = template.replace(data, scores).replace(old, test)
    code = example.replace("52", "105")
    edit = code.replace(test, test + join + name + " <= 100")
    return sample(
        "结课项目 · 成绩统计", "为老师做一份及格分数汇总。每条记录是一名学生的整数成绩，合法范围为 0 到 100。"
        "先假设录入都正确，完成最低分筛选。再引入异常数据，检查现有规则能否排除它。"
        "\n写程序前先做一张小表，把每个分数、是否及格、累计总分写成三列。最后一行应该与程序的输出一致。",
        "48 被排除，累计为 0。60 刚好及格，累计为 60。85 加入后得到 145。52 未及格，最终仍是 145。",
        "只判断下限会把录入错误的高分也算进去。测试数据要包含 59、60、100、101 四个边界。",
        "怎样同时保证及格和分数合法？", ["至少 60 或至多 100", "超过 60 且低于 100", "至少 60 且至多 100"], 2,
        "两个条件必须同时满足，并且两个端点都有效。使用或会让所有整数通过。",
        example, 145, code, 250, "当前代码只检查下限，误把 105 也加入，得到 60 + 85 + 105。下一步要修复这个问题。",
        "修复统计程序，只累计 60 到 100 之间的成绩，包含端点。不要改输入或写死结果。"
        "\n验收时再用两组数据自测。59、60、100、101 应得到 160。负数、0、59、101 应得到 0。"
        "\n进阶挑战：改为统计有效及格人数，以上两组应分别得到 2 和 0。",
        "在原判断后用 " + join.strip() + " 连接第二个条件，确保当前分数不超过 100。"
        "要统计人数时，每条合格记录只贡献 1。", edit, 145)


def build_courses(guides):
    syntax = json.loads(SOURCE.read_text(encoding="utf8"))
    for d in guides:
        foundation = sqlite_basics() if d["id"] == "sql" else basics(syntax[d["id"]])
        units = [*foundation, positive(d), feature(d), project(d)]
        # Preserve the original language exercise's draft ID.
        for key, unit in zip(("values", "branch", "sequence", "total", "reuse",
                              "filter", d["id"], "report"), units, strict=True):
            unit["id"] = key
        d["units"] = units
