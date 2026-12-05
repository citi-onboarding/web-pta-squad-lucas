## Context

The API can return `nextAction: "wait"` with `SEND_ERROR` while a recovery request owns the order. A reload clears the local mutation state.

## Goals / Non-Goals

**Goals:** Keep progress visible until the active recovery reports its outcome.

**Non-Goals:** Add automatic POSTs, change how access failures end polling or change the backend status model.

## Decisions

Use the server's wait action to control polling and show progress, including when the browser did not start the active request. Inferring progress from the persisted status or the local mutation alone misses work already in progress when a page mounts.

## Risks / Trade-offs

Polling also runs during an active recovery. It uses the existing interval and stops when the wait action ends or access is refused.

## Migration Plan

Deploy the web with the S2-06 backend API. The correction uses the existing payload and the existing application rollback.
