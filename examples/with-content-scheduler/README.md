# Content Scheduler Example

This example turns a high-end fashion asset library into a deterministic six-month content calendar.
It mirrors a common social-media planning workflow: mix looks, lighting setups, camera movements, and
photo batches while preventing consecutive posts from reusing the same look or lighting style.

## What it generates

- 70 old-money-inspired looks
- 4 studio lighting styles
- 15 handheld movement patterns
- 24 weeks of posts
- 3 Reels/TikTok posts and 1 IG carousel per week
- A CSV report at `dist/old-money-brand-6-month-schedule.csv`

## Usage

```bash
pnpm install
pnpm --filter voltagent-example-with-content-scheduler dev
```

To type-check and compile the example:

```bash
pnpm --filter voltagent-example-with-content-scheduler build
```
