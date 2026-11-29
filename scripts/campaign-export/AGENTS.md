# Campaign exports for other platforms

`export.ts` writes a library campaign as a Foundry VTT module, a Markdown pack or its maps in the
Universal VTT format (docs/adr/0076-campaign-export.md). The exporters live in
`apps/server/src/campaigns/export/`; this command and the library's download route share them.
Output goes to `exports/` (git ignores it). Never commit an export: it is generated from the library.
