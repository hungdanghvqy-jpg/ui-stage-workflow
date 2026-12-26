"""
Mandatory 5-Stage UI Upgrade Pipeline for AntiGem `run_workflow`.

Runs sequentially through 5 gated stages so UI edits never happen ad-hoc:
  Stage 1: Stack & Repo Intake (ui-ux-master + ui-ux-design-system)
  Stage 2: Visual Direction & DESIGN.md Lock (frontend-design + ui-ux-design-system)
  Stage 3: Targeted Implementation (ui-dashboard-data / ui-design-studio / pwa-mobile-experience)
  Stage 4: Automated Static + Visual/DOM Audit Loop (ui-quality-audit + scripts/)
  Stage 5: Handoff & Design Lock Confirmation (hub-checkpoint / hub-shared-handoff)

Args (JSON):
  target_dir (str): Path to target web project (default: WORKSPACES[0]).
  goal (str): UI upgrade goal description.
  reference_repo (str, optional): Path or URL of pretty reference UI repo.
  dev_url (str, optional): Local dev server URL for live browser audit (e.g. http://localhost:5173).
  max_repair_rounds (int, optional): Max Stage 4 auto-fix loops (default: 2).
"""

target_dir = args.get("target_dir") or (WORKSPACES[0] if WORKSPACES else ".")
goal = args.get("goal", "Nâng cấp giao diện form nhập liệu và bảng danh sách theo quy trình 5 giai đoạn")
reference_repo = args.get("reference_repo", "")
dev_url = args.get("dev_url", "")
max_repair_rounds = int(args.get("max_repair_rounds", 2))

GATE1_SCHEMA = {
    "type": "object",
    "required": ["passed", "autonomy_level", "stack_summary", "allowed_files", "blockers"],
    "properties": {
        "passed": {"type": "boolean"},
        "autonomy_level": {"type": "string", "enum": ["L1", "L2", "L3"]},
        "stack_summary": {"type": "string"},
        "allowed_files": {"type": "array", "items": {"type": "string"}},
        "reference_conflicts": {"type": "array", "items": {"type": "string"}},
        "blockers": {"type": "array", "items": {"type": "string"}},
    },
}

GATE2_SCHEMA = {
    "type": "object",
    "required": ["passed", "design_lock_path", "palette_summary", "typography_summary", "focal_point"],
    "properties": {
        "passed": {"type": "boolean"},
        "design_lock_path": {"type": "string"},
        "palette_summary": {"type": "string"},
        "typography_summary": {"type": "string"},
        "focal_point": {"type": "string"},
    },
}

GATE3_SCHEMA = {
    "type": "object",
    "required": ["passed", "changed_files", "build_status", "notes"],
    "properties": {
        "passed": {"type": "boolean"},
        "changed_files": {"type": "array", "items": {"type": "string"}},
        "build_status": {"type": "string"},
        "notes": {"type": "string"},
    },
}

GATE4_SCHEMA = {
    "type": "object",
    "required": ["status", "p0_count", "p1_count", "p2_count", "issues", "runtime_mode"],
    "properties": {
        "status": {"type": "string", "enum": ["PASS", "FAIL", "RUNTIME_PENDING"]},
        "p0_count": {"type": "integer"},
        "p1_count": {"type": "integer"},
        "p2_count": {"type": "integer"},
        "runtime_mode": {"type": "string"},
        "issues": {"type": "array", "items": {"type": "string"}},
    },
}


async def run_pipeline(scope):
    phase("Stage 1: Stack & Repo Intake")
    intake = await agent(
        f"""
        Read {target_dir}/package.json, CSS entry files, and DESIGN.md (if present).
        Goal: {goal}
        Reference repo: {reference_repo or 'None'}

        Apply ui-ux-master (Stage 1) and ui-ux-design-system (Pre-design gate):
        1. Run `node scripts/ui-gate.mjs --stage 1 --target {target_dir}` (and `--ref {reference_repo}` if set) to inspect framework, Tailwind version, CSS vars, and conflicts.
        2. Determine autonomy level (L1/L2/L3).
        3. List allowed_files for this Goal and any CSS/dependency conflicts with reference_repo.
        Do NOT edit code in Stage 1. Return JSON via finish.
        """,
        schema=GATE1_SCHEMA,
        role="Stage 1 Intake & Stack Check",
    )
    log("Gate 1:", intake)
    if not intake["passed"]:
        return {"stopped_at": "Stage 1", "intake": intake}

    phase("Stage 2: Visual Direction & DESIGN.md Lock")
    design_lock = await agent(
        f"""
        Target dir: {target_dir}
        Goal: {goal}
        Stack: {intake['stack_summary']}
        Reference conflicts: {intake.get('reference_conflicts', [])}

        Apply frontend-design + ui-ux-design-system (Stage 2):
        - Check if {target_dir}/DESIGN.md exists and is LOCKED.
        - If missing or DRAFT, create/update {target_dir}/DESIGN.md (using templates/DESIGN.md structure) with:
          4-5 role-based hex colors, 1-2 Vietnamese-capable fonts, spacing scale,
          1 bold focal point, form/table standards, and explicit anti-generic bans.
        - Run `node scripts/ui-gate.mjs --stage 2 --target {target_dir} --json` and verify status is PASS before proceeding.
        - If reference_repo is provided, port ONLY tokens/fonts/base CSS vars first (no blind copy).
        Return JSON via finish.
        """,
        schema=GATE2_SCHEMA,
        role="Stage 2 Design Lock",
    )
    log("Gate 2:", design_lock)
    if not design_lock["passed"]:
        return {"stopped_at": "Stage 2", "intake": intake, "design_lock": design_lock}

    phase("Stage 3: Targeted UI Implementation")
    impl = await agent(
        f"""
        Target dir: {target_dir}
        Goal: {goal}
        Allowed files: {intake['allowed_files']}
        Design Lock: {design_lock['design_lock_path']}

        Apply ui-dashboard-data (for forms/tables) or ui-design-studio (for interactive flows):
        - Upgrade presentation layer ONLY inside allowed_files following DESIGN.md.
        - Preserve business logic, API calls, RBAC, and formulas.
        - Ensure form labels, inline validation, numeric right-alignment, overflow-x-auto/mobile cards for tables,
          and loading/empty/error states in natural Vietnamese.
        - Run project build/typecheck and verify it passes.
        Return JSON via finish.
        """,
        schema=GATE3_SCHEMA,
        role="Stage 3 UI Implementation",
    )
    log("Gate 3:", impl)
    if not impl["passed"]:
        return {"stopped_at": "Stage 3", "impl": impl}

    phase("Stage 4: Automated Audit & Repair Loop")
    auditor = agent(
        "You run ui-quality-audit strictly with evidence. Never claim PASS without running checks.",
        role="Stage 4 UI Auditor",
    )

    audit_result = None
    for attempt in range(1, max_repair_rounds + 2):
        audit_result = await auditor(
            f"""
            Round {attempt} audit on {target_dir} (changed files: {impl['changed_files']}).
            1. Run `node scripts/static-ui-check.mjs --src {target_dir} --json` (or equivalent static UI check).
            2. If dev_url is provided ({dev_url or 'none'}):
               - If Playwright is installed on the host, run `node scripts/run-ui-audit.mjs --url {dev_url} --viewports desktop,mobile`.
               - Else if AntiGem `browser_mcp` is available, open `{dev_url}` in both `mode="mobile"` and `mode="desktop"` (`browser_open_url`),
                 run `node scripts/print-mcp-eval.mjs` and pass its output to `browser_eval_js`, check `browser_get_console_logs(only_errors=True)`,
                 and capture `browser_computer(action="screenshot")` for visual review.
            3. Report exact P0/P1/P2 counts and issues. If no browser is available, report runtime_mode='RUNTIME_PENDING'
               and set status based on static check + mark runtime gap clearly.
            """,
            GATE4_SCHEMA,
        )
        log(f"Gate 4 round {attempt}:", audit_result)

        has_blocking_issues = audit_result["p0_count"] > 0 or audit_result["p1_count"] > 0
        if not has_blocking_issues or attempt > max_repair_rounds:
            break

        fix_result = await agent(
            f"""
            Fix ONLY these Stage 4 P0/P1 UI issues inside {intake['allowed_files']} following {design_lock['design_lock_path']}:
            {audit_result['issues']}
            Re-run build/typecheck after fixing.
            """,
            schema=GATE3_SCHEMA,
            role=f"Stage 4 Repair #{attempt}",
        )
        log(f"Repair #{attempt}:", fix_result)

    del auditor

    phase("Stage 5: Handoff & Lock")
    handoff = await agent(
        f"""
        Apply hub-checkpoint / hub-shared-handoff for {target_dir}:
        - Summarize Goal, autonomy level ({intake['autonomy_level']}), DESIGN.md path,
          changed files ({impl['changed_files']}), and final Stage 4 audit ({audit_result}).
        - Highlight clearly if runtime_mode is RUNTIME_PENDING so the user knows what remains.
        Return concise handoff summary string.
        """,
        schema={"type": "string"},
        role="Stage 5 Handoff",
    )
    log("Handoff:", handoff)
    log("Total tokens used:", tokens_used(scope)["total_tokens"])
    return {"intake": intake, "design_lock": design_lock, "impl": impl, "audit": audit_result, "handoff": handoff}


try:
    final_result = await with_budget(run_pipeline, max_tokens=400_000, max_agents=10, max_seconds=900)
except BudgetExceeded as exc:
    log("Workflow stopped by budget:", exc)
    final_result = {"status": "BUDGET_EXCEEDED", "error": str(exc)}

final_result
