# Security Policy

## Supported versions

GridForge is a local Photoshop panel. It has no server component and does not
send document data anywhere. Security fixes are provided for the latest release.

| Version | Supported |
| --- | --- |
| 1.x | Yes |
| < 1.0 | No |

## Reporting a vulnerability

Please **do not open a public issue** for security-sensitive reports.

1. Open the repository's **Security** tab.
2. Choose **Report a vulnerability** to start a private advisory.
3. Include the plugin version, Photoshop version and operating system, plus
   reproduction steps or a proof of concept.

If private reporting is unavailable, contact the maintainer through the contact
method on their GitHub profile.

You can expect an acknowledgement within a few days. Once a fix is available,
the advisory and a patched release will be published together.

## Scope

Relevant reports include:

- Code execution or path traversal triggered by plugin input or files
- Unsafe parsing of untrusted values
- Package integrity problems in released `.ccx` files

Out of scope:

- Bugs that require the user to load modified plugin files manually
- Issues in Photoshop, UXP or Creative Cloud themselves
- Visual or rendering bugs (use a normal issue)

## Release integrity

Release packages are built from tagged source by the GitHub Actions release
workflow. Each release includes a `SHA256SUMS.txt` file so downloads can be
verified:

```powershell
Get-FileHash .\GridForge-1.2.0.ccx -Algorithm SHA256
```

```bash
shasum -a 256 GridForge-1.2.0.ccx
```
