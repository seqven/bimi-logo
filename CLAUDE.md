# CLAUDE.md

## Project Overview

This repository contains a single BIMI (Brand Indicators for Message Identification) logo file for the **Sequitur** brand (`seqven`). BIMI is an email authentication standard that allows organizations to display a verified logo in supporting email clients (e.g., Gmail, Apple Mail, Yahoo Mail).

The logo must conform to the **SVG Tiny 1.2 PS** (Portable/Secure) profile — a restricted subset of SVG required by the BIMI specification.

## Repository Structure

```
bimi-logo/
└── seqven-bimi-tiny.svg   # The BIMI logo (SVG Tiny 1.2 PS format)
```

There is no build system, test framework, package manager, or CI/CD pipeline. This is a static asset repository.

## The SVG File

**File:** `seqven-bimi-tiny.svg`

| Property     | Value                     |
|--------------|---------------------------|
| SVG version  | 1.2                       |
| Base profile | `tiny-ps` (Tiny 1.2 PS)   |
| Dimensions   | 550 × 550 px (viewBox)    |
| Colors       | `#FFFFFF`, `#437483`, `#BCCF02` |
| Structure    | Three `<path>` elements   |

The graphic is a purely declarative SVG — no scripting, no external references, no embedded raster images.

## BIMI SVG Requirements

When editing the SVG, all changes **must** preserve compliance with the BIMI SVG Tiny 1.2 PS profile. Key constraints:

- **`version="1.2"` and `baseProfile="tiny-ps"`** must remain on the root `<svg>` element.
- **No JavaScript** — the `<script>` element is forbidden.
- **No external references** — `xlink:href` or `href` pointing to external URIs is forbidden.
- **No raster images** — `<image>` elements are not permitted.
- **No filters, masks, or clipping paths** (or only those allowed by Tiny PS).
- **Square aspect ratio is strongly recommended** — the current viewBox `0 0 550 550` satisfies this.
- **`standalone="yes"`** must be present in the XML declaration.
- The file should remain self-contained and valid XML.

Refer to the [BIMI SVG Tiny PS specification](https://bimigroup.org/svg-tiny-ps-bi/) for the full list of allowed/disallowed SVG features before making changes.

## Validation

After any change to the SVG file, validate BIMI compliance using one of:

- **BIMI Group Inspector:** https://bimigroup.org/bimi-generator/ (paste SVG source or URL)
- **Online SVG Tiny validators** that support the `tiny-ps` profile
- Manual review against the BIMI SVG Tiny PS specification

There are no automated tests or linting scripts in this repository.

## Git Workflow

This repository uses a single main branch (`main` / `master`). Changes are committed directly.

```bash
# Stage and commit a change
git add seqven-bimi-tiny.svg
git commit -m "Update BIMI logo: <description of change>"
git push -u origin <branch-name>
```

Commit messages should briefly describe what changed visually or structurally in the SVG.

## Common Tasks

### Updating the logo colors
Edit the `fill` attributes on the `<path>` elements inside `seqven-bimi-tiny.svg`. Use hex color codes. Ensure the white background path (`fill="#FFFFFF"`) is preserved as the first path (it acts as the canvas background for non-transparent email clients).

### Updating the logo shape
Modify the `d` attribute of the relevant `<path>` element. Keep paths as absolute coordinates for consistency with the existing style.

### Resizing
Do not change the `viewBox`. The `width="100%"` attribute allows the logo to scale naturally in email clients. Changing the viewBox dimensions may break BIMI rendering.

### Adding new elements
Only add SVG elements permitted by the Tiny PS profile. Avoid `<filter>`, `<mask>`, `<clipPath>`, `<script>`, `<foreignObject>`, and `<image>`.
