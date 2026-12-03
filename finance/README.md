# finance/

Money as plain files: draft invoices and an expense list. The operator prepares them; you send and pay yourself,
in your own bookkeeping or banking tool. Currency and VAT come from Settings > Money in the app
(`founder-ai-os.json`).

| What | Where | Format |
|---|---|---|
| Draft invoices | `invoices/<YYYY>-<nnn>-<client>.md` | front matter `status: draft`, client, date, lines, VAT, total |
| Expenses | `expenses.csv` | `date,supplier,description,amount,vat,category,receipt` |

Base skill: `skills/invoice-draft/`. An agent pack can add fuller skills (VAT returns, reports, reminders).

Never from here: sending an invoice, paying, or changing anything in a bank or bookkeeping tool. Everything in
this folder except this README and `skills/` stays out of git.
