---
name: invoice-draft
description: Basic finance skill of Founder AI OS. Prepares one draft invoice as a file in finance/invoices/, from a project, a lead that was won or a request, with amounts taken from a source. Never sends. Also adds an expense line to finance/expenses.csv. An agent pack can replace this skill with a fuller version.
---

# invoice-draft (basic)

## Input

A request such as "invoice Larkspur for the November work", a project in `projects/projects.json`, a won lead in
`sales/leads.json`, or an expense (receipt path or a line of text).

## Steps

1. Read `finance/README.md` for the format and `founder-ai-os.json` > `money` for currency, country and VAT rate.
   No money settings yet: ask for them, or tell the founder to set them in Settings > Money.
2. **Amounts only from a source**: an agreed price in a proposal, a project, the brain (`brain/`), or the request
   itself. No source for an amount: stop and ask. Never estimate.
3. Next number: the highest `<YYYY>-<nnn>` in `finance/invoices/` plus one.
4. Write `finance/invoices/<YYYY>-<nnn>-<client-slug>.md` with front matter `status: draft`, `client`, `date`,
   `due` (date plus the term the founder uses, otherwise ask), then a table of lines, the subtotal, VAT and total,
   and the source of every amount.
5. Expense: add one line to `finance/expenses.csv` (create it with the header row when missing).
6. Report the path and the total. The draft waits for the founder: finish the task with
   `--external "send invoice <number> to <client>"`.

## Never

Send an invoice, mark one paid, invent an amount, a VAT number or an address.
