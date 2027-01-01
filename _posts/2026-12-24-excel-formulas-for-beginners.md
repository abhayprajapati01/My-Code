---
title: "10 Excel formulas that cover most office work (with examples to copy)"
description: "SUMIF, XLOOKUP, IF, TRIM and more. Ten Excel formulas for beginners with examples you can copy, plus fixes for common errors like #N/A."
tags: [excel, office, productivity, jobs, how-to, excel-formulas, xlookup, google-sheets]
seo_title: "10 basic Excel formulas for beginners, with examples"
keywords: ["excel formulas for beginners", "basic excel formulas", "excel formulas with examples", "xlookup formula", "sumif formula in excel"]
last_modified_at: 2026-12-27
image: /assets/blog/excel-formulas-for-beginners-cover.jpg
image_alt: "Man working on a laptop"
faq:
  - q: "Can I learn Excel in a week?"
    a: "These ten, yes. Practise on your own expenses, not on a sample file."
  - q: "Is Google Sheets enough?"
    a: "For learning, yes. It's free."
published: false
---

You don't need 400 functions. These ten handle most of what an office will ask from you, and they work in **Google Sheets** too.

Imagine names in column A, department in B and salary in C, in rows 2 to 100.

## The basics

| Need | Formula |
|---|---|
| Total | `=SUM(C2:C100)` |
| Average | `=AVERAGE(C2:C100)` |
| Count filled cells | `=COUNTA(A2:A100)` |

## Add or count with a condition

**4. SUMIF.** Total salary in Sales:
`=SUMIF(B2:B100,"Sales",C2:C100)`

**5. COUNTIF.** How many people are in Sales:
`=COUNTIF(B2:B100,"Sales")`

## Make decisions

**6. IF.** Label each person:
`=IF(C2>=50000,"Senior","Junior")`

**7. IFERROR.** Show a dash instead of an error:
`=IFERROR(C2/D2,"-")`

## Find things

**8. XLOOKUP.** Find Riya's salary:
`=XLOOKUP("Riya",A2:A100,C2:C100,"Not found")`

XLOOKUP needs Excel 2021 or Microsoft 365. On older versions, use `=VLOOKUP("Riya",A2:C100,3,FALSE)`. Always write **FALSE**, or you may get a wrong match.

## Clean up messy data

**9. TRIM.** Remove extra spaces:
`=TRIM(A2)`

**10. TEXTJOIN.** Combine cells:
`=TEXTJOIN(" ",TRUE,A2,B2)`

## What the errors mean

| Error | Meaning |
|---|---|
| `#N/A` | Lookup found nothing. Check for extra spaces |
| `#DIV/0!` | You're dividing by zero or a blank |
| `#REF!` | A cell the formula used was deleted |
| `#NAME?` | The function is misspelled, or text has no quotes |
| `#####` | The column is too narrow |

## The dollar sign

`$C$2` stays fixed when you copy a formula down, while `C2` moves. Press **F4** while typing to add the dollars. This one habit prevents most copy-down mistakes.

## Learn next

**Pivot tables.** Select your data, then Insert → PivotTable. In two minutes you'll have a summary that would take ten formulas.

## FAQ

**Can I learn Excel in a week?**
These ten, yes. Practise on your own expenses, not on a sample file.

**Is Google Sheets enough?**
For learning, yes. It's free.

---

*Official reference: [Excel functions by category](https://support.microsoft.com/en-us/office/excel-functions-by-category-5f91f4e9-7b42-46d2-9bd1-63f26a86c0eb).*

*Cover photo: [......Wikimania 2025 — Day 15](<https://commons.wikimedia.org/wiki/File:......Wikimania_2025_%E2%80%94_Day_15.jpg>) by نعيم قربوسي, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0), via Wikimedia Commons. Cropped.*
