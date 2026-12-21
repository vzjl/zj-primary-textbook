#!/usr/bin/env python3
"""
拾阶内容工坊 · SymPy 数学正确性自动验算器（文科可选自动跳过）
用法: python verify-math.py <path/to/pack.json>

读取 pack.json 中每道变式题的 mathCheck.checks（expr 与 expected），
使用 SymPy 做精确符号/有理数化简比对，防止 AI 编题时算错数或写错符号。
当 meta.subjectType == "humanities" 或未配置任何 mathCheck 断言时，安全跳过并返回退出码 0。
"""
import json
import sys
from pathlib import Path


def main():
    if len(sys.argv) < 2:
        print("用法: python verify-math.py <path/to/pack.json>", file=sys.stderr)
        sys.exit(1)

    pack_path = Path(sys.argv[1]).resolve()
    if not pack_path.exists():
        print(f"❌ 文件不存在: {pack_path}", file=sys.stderr)
        sys.exit(1)

    pack = json.loads(pack_path.read_text(encoding="utf-8-sig"))
    subject_type = pack.get("meta", {}).get("subjectType", "general")

    # 统计 mathCheck 总数；文科或无断言时无需安装 sympy 也能优雅跳过
    all_checks = []
    for lesson in pack.get("lessons", []):
        lid = lesson.get("id", "?")
        for v in lesson.get("quiz", {}).get("variants", []):
            vid = v.get("id", "?")
            for idx, chk in enumerate(v.get("mathCheck", {}).get("checks", [])):
                all_checks.append((lid, vid, idx, chk))

    if subject_type == "humanities" and len(all_checks) == 0:
        print("ℹ️  检测到文科课程包（subjectType=humanities），已按规范自动跳过 SymPy 数学验算。")
        sys.exit(0)

    if len(all_checks) == 0:
        print("ℹ️  当前课程包未配置 mathCheck 断言，已跳过 SymPy 验算（数理学科建议为计算题补充 mathCheck）。")
        sys.exit(0)

    try:
        import sympy as sp
        from sympy.parsing.sympy_parser import (
            parse_expr,
            standard_transformations,
            implicit_multiplication_application,
        )
    except ImportError:
        print("❌ 存在 mathCheck 断言但未检测到 sympy，请先安装: pip install sympy", file=sys.stderr)
        sys.exit(2)

    transforms = standard_transformations + (implicit_multiplication_application,)
    safe_locals = {
        "x": sp.Symbol("x", real=True),
        "y": sp.Symbol("y", real=True),
        "a": sp.Symbol("a", real=True),
        "b": sp.Symbol("b", real=True),
        "c": sp.Symbol("c", real=True),
        "t": sp.Symbol("t", real=True),
        "m": sp.Symbol("m", real=True),
        "k": sp.Symbol("k", real=True),
        "pi": sp.pi,
        "E": sp.E,
        "sqrt": sp.sqrt,
        "Abs": sp.Abs,
        "Rational": sp.Rational,
        "sin": sp.sin,
        "cos": sp.cos,
        "tan": sp.tan,
        "log": sp.log,
        "exp": sp.exp,
        "Eq": sp.Eq,
        "solve": sp.solve,
        "diff": sp.diff,
        "expand": sp.expand,
        "factor": sp.factor,
        "simplify": sp.simplify,
        "Min": sp.Min,
        "Max": sp.Max,
    }

    def eval_sym(text: str):
        return parse_expr(text, local_dict=safe_locals, transformations=transforms)

    def is_equal(lhs, rhs) -> bool:
        if lhs == rhs:
            return True
        try:
            if isinstance(lhs, (list, tuple)) and isinstance(rhs, (list, tuple)):
                return len(lhs) == len(rhs) and all(is_equal(u, v) for u, v in zip(lhs, rhs))
            if isinstance(lhs, set) and isinstance(rhs, set):
                return lhs == rhs
            return sp.simplify(lhs - rhs) == 0
        except Exception:
            return str(lhs) == str(rhs)

    failures = []
    for lid, vid, idx, chk in all_checks:
        expr_str = chk["expr"]
        exp_str = chk["expected"]
        note = chk.get("note", "")
        try:
            lhs = eval_sym(expr_str)
            rhs = eval_sym(exp_str)
            if not is_equal(lhs, rhs):
                failures.append(
                    f"{lid}/{vid}#{idx} ({note}): expr=`{expr_str}` => {lhs} != expected `{exp_str}` ({rhs})"
                )
        except Exception as exc:
            failures.append(
                f"{lid}/{vid}#{idx} ({note}): 解析/计算异常 ({exc}) — expr=`{expr_str}`, expected=`{exp_str}`"
            )

    print(f"🧮 SymPy 自动验算完成: 共校验 {len(all_checks)} 个数学断言")
    if failures:
        print(f"❌ 发现 {len(failures)} 处数学验算不通过:", file=sys.stderr)
        for f in failures:
            print(f"  - {f}", file=sys.stderr)
        sys.exit(1)

    print("✅ 全部数学公式、顶点、判别式与最值断言 100% 通过 SymPy 符号验算！")


if __name__ == "__main__":
    main()
