# SE Semesterersättning

An offline-first Swedish vacation pay (*semesterlön*) and final payout (*semesterersättning*) calculator built around Sweden's Annual Leave Act (*Semesterlagen 1977:480*).

## Features

- **25 Statutory Days & Pro-Rata Earned Days**: Uses UTC calendar arithmetic (`Date.UTC`) across Swedish earning years (`1 April – 31 March`) with non-qualifying absence adjustments.
- **Sammaregeln (§ 16 a)**: Calculates the `0.43%` monthly salary supplement per paid day, `4.6%` daily salary / unpaid-day deduction, and optional `0.5%` daily variable pay supplement.
- **Procentregeln (§ 16 b)**: Calculates `12%` holiday pay on vacation-qualifying gross wages (scaling `0.48%` per day for contractual entitlements above 25 days).
- **Final Payout (*Semesterersättning*, §§ 28–30)**: Computes unused paid + saved days payout on termination, including optional 5-year advance vacation debt (*förskottssemester*) offset and redundancy/illness exemption.
- **Side-by-Side Comparison & A4 Print Summary**: Compares Sammaregeln vs. Procentregeln on equalized wage bases and formats a clean A4 summary sheet via `@media print`.
- **100% Local & Bilingual (`sv` / `en`)**: Integer *öre* precision (`1 SEK = 100 öre`), zero server uploads, works offline and as a single portable HTML file.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/se-semester-pay/`. Local previews, offline launches, and downloaded HTML files skip counting, and no personal salary data ever leaves your device.

## Development

Use Node.js 22.15+ or 24+ and Git from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Disclaimer

For local calculation and estimation only — not formal legal or tax advice. Legal basis: Swedish Annual Leave Act (*Semesterlagen 1977:480*, Riksdagen / Arbetsmiljöverket).

## Author and license

Written under the pen name **TaiOne**. [MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
