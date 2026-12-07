---
paths:
  - "web/src/**"
  - "web/e2e/**"
  - "contracts/**"
---
# Errors (generated from policies/errors/POLICY.md – do not edit)

- GR-ERR-001 MUST: An `except` / `catch` block is never empty: it re-raises, logs or handles the error in code.

  ```python
  # Incorrect
  try:
      sync_orders()
  except Exception:
      pass
  # Correct
  try:
      sync_orders()
  except Exception:
      logger.exception("orders_sync_failed")
      raise
  ```

- GR-ERR-002 MUST: An error raised while handling another keeps the original as its cause.

  ```python
  # Incorrect
  except KeyError:
      raise FormulaNotFound(formula_id)
  # Correct
  except KeyError as e:
      raise FormulaNotFound(formula_id) from e
  ```
