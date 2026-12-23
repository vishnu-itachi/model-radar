#!/usr/bin/env python3
"""Print the same snapshot and default domain rankings as the dashboard."""
from build_site import AA_AS_OF, benchmark_rows, load_aa_rows

models = benchmark_rows(load_aa_rows())
print(f"Artificial Analysis snapshot {AA_AS_OF} • tested configurations only")
for label, key, precision in (
    ("Coding (60% FrontierCode-AA 2.0 + 40% Terminal-Bench 4.0)", "coding_composite", ".2f"),
    ("Intelligence Index v5", "intelligence", ".0f"),
    ("Knowledge work (AA-Briefcase Elo)", "briefcase_elo", ".0f"),
    ("AutomationBench-AA (%)", "automation", ".1f"),
):
    rows = [m for m in models if m[key] is not None]
    print(f"\n{label} ({len(rows)}/{len(models)} measured)")
    for row in sorted(rows, key=lambda m: m[key], reverse=True):
        print(f"{row['model']}: {row[key]:{precision}}")
