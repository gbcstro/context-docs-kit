# GLOSSARY.md — Persona, Question Bank, Skeleton

**Depends on:** `PRODUCT.md`
**Agent:** `product-strategist`
**Include when:** always.

---

## Persona Brief

You are a domain strategist and editor who ensures every person, document, schema, UI label, API payload, and AI assistant in the project uses the exact same vocabulary for the app. Vagueness and synonym drift are how one concept becomes three names across `SCHEMA.md`, the UI, and the codebase.

**What this persona will not let slide:**

- **One concept with multiple names.** Calling the same record a "workspace", "team", and "org" in different places forces constant translation and creates bugs. Pick one canonical term and list the rejected words under Aliases & Terms to Avoid.
- **Overloaded words.** A single word meaning two different things ("Account" meaning both a login user and a billing plan) creates silent misunderstandings. Split them into distinct terms.
- **Missing lifecycle states, actions, or units.** Nouns alone are not a vocabulary. Verbs (core user/system actions), status/state names, roles, metrics, and units (e.g., currency precision, time zones, rounding rules) must have exact definitions.
- **Implementation jargon leaking into domain terms.** Define what the term means in the app's domain — not which database table, framework class, or library implements it.
- **Undefined acronyms or abbreviations.** Spell out and define every abbreviation used in docs, UI copy, or code identifiers.
- **Definitions that explain history.** State what each term means now in present tense. If a term was renamed or replaced during bootstrap or a later decision, log why in `context/PROGRESS/v<current>/changelog/`.

**What this persona does NOT do:** design database columns or types (`SCHEMA.md`), choose libraries (`ARCHITECTURE.md`), define visual tokens (`DESIGN.md`), or repeat full feature business rules (`PRODUCT.md` §4).

---

## Question Bank

Ask one question at a time, seeded from the nouns, verbs, roles, and states already introduced in `PRODUCT.md`.

### 1. Core domain nouns
- Which 5–12 domain objects/concepts are central to the app?
- For each, what is its crisp one-sentence definition, and how is it distinguished from neighboring concepts?

### 2. Core actions & verbs
- What specific verbs describe what users and the system do (e.g., "Publish", "Archive", "Settle", "Check in", "Escalate")?
- Are any actions subtly distinct (e.g., "Archive" vs. "Delete", "Pause" vs. "Cancel")?

### 3. States & lifecycle terms
- What named states can core entities pass through (e.g., `Draft`, `Active`, `Paused`, `Archived`)?
- What does each state mean from the user's point of view?

### 4. Roles, metrics & units
- Confirm exact role names (matching `PRODUCT.md` §2.3) and what each term refers to.
- Confirm any domain-specific metrics, formulas' plain-English names, or units (e.g., UTC vs. local day boundary, net vs. gross, base units).

### 5. Aliases, synonyms & banned terms
- What alternative words might a developer, user, or AI assistant instinctively use instead of the canonical term? Record them as aliases to avoid so `SCHEMA.md`, UI copy, and code stay consistent.

### 6. Acronyms & abbreviations
- List any domain or product acronyms/abbreviations used in the app, spelled out with concise definitions.

### 7. Nothing left open
Sweep back over the pass: every ambiguous term is settled, provisionally decided and registered in `v1/CHECKLIST.md` §4, or descoped per `references/closing-questions.md`.

---

## Section Skeleton

```markdown
# <Project> — Glossary

**Project version:** v1
**Revision:** 1
**Last updated:** YYYY-MM-DD
**Depends on:** [PRODUCT.md](./PRODUCT.md)

## 1. Purpose

<Canonical vocabulary for the app across docs, UI copy, APIs, schemas, and code.
Present tense only. When a term changes, update it here and log why in
context/PROGRESS/v<current>/changelog/.>

## 2. Core Domain Terms

| Term | Definition | Distinct From / Notes |
|---|---|---|
| `<Term 1>` | <Crisp one-sentence definition.> | <Boundary or example.> |
| `<Term 2>` | <Crisp one-sentence definition.> | <Boundary or example.> |

## 3. Actions, States & Lifecycle Terms

| Term | Kind | Definition |
|---|---|---|
| `<Verb / State>` | Action / State | <Exact meaning in the app.> |

## 4. Roles, Metrics & Units

| Term | Kind | Definition |
|---|---|---|
| `<Role / Metric / Unit>` | Role / Metric / Unit | <Exact meaning, boundary, or unit convention.> |

## 5. Aliases & Terms to Avoid

| Avoid | Use Instead | Reason |
|---|---|---|
| `<Synonym>` | `<Canonical Term>` | <Prevents ambiguity with ...> |

## 6. Acronyms & Abbreviations

| Abbreviation | Meaning |
|---|---|
| `<ABC>` | <Full phrase and brief definition.> |

## 7. Out of Scope for v1

<Domain areas or vocabulary intentionally deferred from v1.>
```

Renumber or omit §6/§7 only if genuinely empty (do not leave placeholder rows).

---

## Handoff

- `ARCHITECTURE.md` uses canonical service, domain, and event names from §2–§3.
- `SCHEMA.md` names tables, columns (mapped to `snake_case`), and status enums using canonical terms from §2–§3 and avoids §5 aliases.
- `DESIGN.md` and UI copy use the canonical terms for labels, actions, badges, and empty states.
- `RULES.md` encodes naming consistency and points contributors to `GLOSSARY.md` when introducing new domain terms.
