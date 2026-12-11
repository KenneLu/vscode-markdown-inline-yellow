#!/usr/bin/env python3
"""Zero-dependency VSIX packager for vscode-markdown-inline-yellow.

Builds a reproducible VS Code VSIX 2.0 archive + SHA256 checksum using only
the Python standard library (no npm/vsce installation required).
"""

from __future__ import annotations

import argparse
import hashlib
import json
import pathlib
import sys
import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape
import zipfile

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent

# Deterministic zip timestamp for byte-reproducible VSIX builds (2026-01-01 00:00:00)
FIXED_ZIP_DATE = (2026, 1, 1, 0, 0, 0)

# Files bundled inside extension/ inside the VSIX archive
PACKAGE_FILES = (
    "package.json",
    "extension.js",
    "README.md",
    "README.zh-CN.md",
    "CHANGELOG.md",
    "LICENSE",
)

CONTENT_TYPES_XML = """<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
	<Default Extension=".json" ContentType="application/json"/>
	<Default Extension=".vsixmanifest" ContentType="text/xml"/>
	<Default Extension=".js" ContentType="application/javascript"/>
	<Default Extension=".md" ContentType="text/markdown"/>
	<Default Extension=".txt" ContentType="text/plain"/>
</Types>
"""


def build_vsix_manifest(pkg: dict) -> str:
    publisher = escape(pkg["publisher"])
    ext_id = escape(pkg["name"])
    version = escape(pkg["version"])
    display_name = escape(pkg["displayName"])
    description = escape(pkg["description"])
    tags = escape(",".join(pkg.get("keywords", [])))
    categories = escape(",".join(pkg.get("categories", ["Other"])))
    engine = escape(pkg["engines"]["vscode"])
    repo_url = escape(pkg.get("repository", {}).get("url", ""))
    homepage = escape(pkg.get("homepage", ""))
    bugs_url = escape(pkg.get("bugs", {}).get("url", ""))

    return f"""<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
	<Metadata>
		<Identity Language="en-US" Id="{ext_id}" Version="{version}" Publisher="{publisher}" />
		<DisplayName>{display_name}</DisplayName>
		<Description xml:space="preserve">{description}</Description>
		<Tags>{tags}</Tags>
		<Categories>{categories}</Categories>
		<GalleryFlags>Public</GalleryFlags>
		<Properties>
			<Property Id="Microsoft.VisualStudio.Code.Engine" Value="{engine}" />
			<Property Id="Microsoft.VisualStudio.Code.ExtensionDependencies" Value="" />
			<Property Id="Microsoft.VisualStudio.Code.ExtensionPack" Value="" />
			<Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="workspace" />
			<Property Id="Microsoft.VisualStudio.Code.LocalizedLanguages" Value="" />
			<Property Id="Microsoft.VisualStudio.Services.Links.Source" Value="{repo_url}" />
			<Property Id="Microsoft.VisualStudio.Services.Links.Getstarted" Value="{repo_url}" />
			<Property Id="Microsoft.VisualStudio.Services.Links.Support" Value="{bugs_url}" />
			<Property Id="Microsoft.VisualStudio.Services.Links.Learn" Value="{homepage}" />
			<Property Id="Microsoft.VisualStudio.Services.GitHubFlavoredMarkdown" Value="true" />
		</Properties>
	</Metadata>
	<Installation>
		<InstallationTarget Id="Microsoft.VisualStudio.Code"/>
	</Installation>
	<Dependencies/>
	<Assets>
		<Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true" />
		<Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true" />
		<Asset Type="Microsoft.VisualStudio.Services.Content.Changelog" Path="extension/CHANGELOG.md" Addressable="true" />
		<Asset Type="Microsoft.VisualStudio.Services.Content.License" Path="extension/LICENSE" Addressable="true" />
	</Assets>
</PackageManifest>
"""


def write_zip_bytes(zf: zipfile.ZipFile, arcname: str, data: bytes) -> None:
    info = zipfile.ZipInfo(filename=arcname, date_time=FIXED_ZIP_DATE)
    info.compress_type = zipfile.ZIP_DEFLATED
    info.external_attr = 0o644 << 16
    zf.writestr(info, data)


def verify_vsix(vsix_path: pathlib.Path, expected_version: str) -> None:
    with zipfile.ZipFile(vsix_path, "r") as zf:
        bad = zf.testzip()
        if bad is not None:
            raise RuntimeError(f"Corrupt ZIP entry: {bad}")
        names = set(zf.namelist())
        required = {
            "[Content_Types].xml",
            "extension.vsixmanifest",
            *(f"extension/{f}" for f in PACKAGE_FILES),
        }
        missing = sorted(required - names)
        if missing:
            raise RuntimeError(f"Missing files in VSIX: {missing}")

        ET.fromstring(zf.read("[Content_Types].xml"))
        manifest_root = ET.fromstring(zf.read("extension.vsixmanifest"))
        ns = {"v": "http://schemas.microsoft.com/developer/vsx-schema/2011"}
        identity = manifest_root.find("v:Metadata/v:Identity", ns)
        if identity is None or identity.attrib.get("Version") != expected_version:
            raise RuntimeError("VSIX manifest Identity version mismatch")

        pkg_in_zip = json.loads(zf.read("extension/package.json").decode("utf-8"))
        if pkg_in_zip.get("version") != expected_version:
            raise RuntimeError("Bundled package.json version mismatch")


def main() -> int:
    parser = argparse.ArgumentParser(description="Build VSIX package from source.")
    parser.add_argument(
        "--out-dir",
        type=pathlib.Path,
        default=REPO_ROOT / "dist",
        help="Output directory for .vsix and .sha256 (default: dist/)",
    )
    parser.add_argument(
        "--verify",
        action="store_true",
        help="Verify generated VSIX structure and XML manifests after build.",
    )
    args = parser.parse_args()

    pkg_path = REPO_ROOT / "package.json"
    pkg = json.loads(pkg_path.read_text(encoding="utf-8"))

    for rel in PACKAGE_FILES:
        if not (REPO_ROOT / rel).is_file():
            print(f"ERROR: required file missing: {rel}", file=sys.stderr)
            return 1

    out_dir: pathlib.Path = args.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)
    vsix_name = f"{pkg['publisher']}.{pkg['name']}-{pkg['version']}.vsix"
    vsix_path = out_dir / vsix_name

    manifest_xml = build_vsix_manifest(pkg)
    with zipfile.ZipFile(vsix_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        write_zip_bytes(zf, "[Content_Types].xml", CONTENT_TYPES_XML.encode("utf-8"))
        write_zip_bytes(zf, "extension.vsixmanifest", manifest_xml.encode("utf-8"))
        for rel in PACKAGE_FILES:
            raw = (REPO_ROOT / rel).read_bytes()
            write_zip_bytes(zf, f"extension/{rel}", raw)

    if args.verify:
        verify_vsix(vsix_path, pkg["version"])

    sha256 = hashlib.sha256(vsix_path.read_bytes()).hexdigest()
    sha_path = out_dir / f"{vsix_name}.sha256"
    sha_path.write_text(f"{sha256}  {vsix_name}\n", encoding="utf-8")

    print(f"Built:  {vsix_path} ({vsix_path.stat().st_size} bytes)")
    print(f"SHA256: {sha256}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
