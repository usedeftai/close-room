"""Built-in skills available to all reconciliation agents.

Each entry has:
  skill_key         — stable identifier used at runtime to locate the skill
  skill_label       — human-readable name shown in the UI
  skill_description — brief description shown in the skill picker
  prompt_injection  — instruction text appended to the agent system prompt at runtime
"""
from typing import Final

BUILTIN_SKILLS: Final[list[dict]] = [
    {
        "skill_key": "variance_analysis",
        "skill_label": "Variance Analysis",
        "skill_description": (
            "Identify and explain material variances between current-period and prior-period "
            "account balances. Highlight amounts above the configured threshold."
        ),
        "prompt_injection": (
            "When analysing this account, always compute the period-over-period variance and "
            "flag any amount exceeding the materiality threshold. Explain the most likely "
            "root cause and suggest whether an adjusting entry is needed."
        ),
    },
    {
        "skill_key": "intercompany_reconciliation",
        "skill_label": "Intercompany Reconciliation",
        "skill_description": (
            "Match intercompany balances between entities and flag timing differences or "
            "misposted transactions."
        ),
        "prompt_injection": (
            "For intercompany accounts, cross-reference the corresponding payable/receivable "
            "in the counterpart entity. Identify any timing differences and determine whether "
            "they will self-correct next period or require an eliminating entry."
        ),
    },
    {
        "skill_key": "accruals_review",
        "skill_label": "Accruals Review",
        "skill_description": (
            "Validate that accrued liabilities are appropriately estimated and supported by "
            "invoices, contracts, or recurring run-rate calculations."
        ),
        "prompt_injection": (
            "For accrual accounts, verify that the current balance is supported by either an "
            "approved invoice, a contract amount, or a documented run-rate estimate. Note any "
            "accruals older than 90 days that have not reversed."
        ),
    },
    {
        "skill_key": "prepaid_amortisation",
        "skill_label": "Prepaid Amortisation",
        "skill_description": (
            "Confirm that prepaid expenses are amortising on schedule and the remaining balance "
            "matches the expected unamortised amount."
        ),
        "prompt_injection": (
            "For prepaid accounts, recalculate the expected unamortised balance based on the "
            "original prepayment, start date, and term. Flag any difference between the "
            "recalculated and recorded balance."
        ),
    },
    {
        "skill_key": "bank_reconciliation",
        "skill_label": "Bank Reconciliation",
        "skill_description": (
            "Match GL cash balance to bank statement, identify outstanding cheques, deposits "
            "in transit, and bank fees not yet recorded."
        ),
        "prompt_injection": (
            "For cash accounts, systematically identify: (1) outstanding cheques — GL debits "
            "not yet cleared the bank; (2) deposits in transit — bank credits not yet in GL; "
            "(3) bank charges not recorded in GL. Propose journal entries for unrecorded items."
        ),
    },
    {
        "skill_key": "journal_entry_review",
        "skill_label": "Journal Entry Review",
        "skill_description": (
            "Review manual journal entries posted to the account for completeness, appropriate "
            "authorisation, and proper supporting documentation."
        ),
        "prompt_injection": (
            "For each manual journal entry in this account: verify it has a description, check "
            "that debits equal credits, flag entries posted after period-end, and note any "
            "entries lacking supporting documentation references."
        ),
    },
]
