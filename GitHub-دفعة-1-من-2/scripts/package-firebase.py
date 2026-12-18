"""Build one source ZIP ready for the Firebase App Hosting console uploader."""

from pathlib import Path
import sys
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
ROOT_FILES = (
    ".env.example", ".gitignore", ".nvmrc", "README.md", "apphosting.yaml",
    "drizzle.config.ts", "eslint.config.mjs", "firebase.json", "firestore.indexes.json",
    "firestore.rules", "next.config.ts", "package.json", "package-lock.json",
    "postcss.config.mjs", "tsconfig.json",
)
TREES = ("src", "public", "scripts", ".github/workflows")
SKIP_DIRS = {"node_modules", ".next", "release", "backups", "__pycache__", "secrets", "credentials"}
PRIVATE_WORDS = ("serviceaccount", "service-account", "adminsdk", "credential", "gha-creds-", "firestore-export")
PRIVATE_EXTENSIONS = {".pem", ".key", ".p12", ".pfx", ".log", ".dump", ".sql", ".zip", ".tgz"}


def safe_tree_file(path: Path) -> bool:
    relative = path.relative_to(ROOT)
    parents = list(path.parents)[: len(relative.parts) - 1]
    name = path.name.lower()
    return (
        path.is_file()
        and not path.is_symlink()
        and not any(parent.is_symlink() for parent in parents)
        and not any(part.lower() in SKIP_DIRS for part in relative.parts)
        and not name.startswith(".")
        and not any(word in name for word in PRIVATE_WORDS)
        and path.suffix.lower() not in PRIVATE_EXTENSIONS
    )


def main():
    destination = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "release/yalla-firebase.zip").resolve()
    files = [ROOT / name for name in ROOT_FILES]
    for file in files:
        if not file.is_file() or file.is_symlink():
            raise SystemExit(f"Missing deployment file: {file.name}")
    for directory in TREES:
        files.extend(path for path in (ROOT / directory).rglob("*") if safe_tree_file(path))
    destination.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(destination, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for path in sorted(files):
            archive.write(path, path.relative_to(ROOT).as_posix())
    print(f"Created {destination.name}: {len(files)} files, {destination.stat().st_size:,} bytes; project root is /")


if __name__ == "__main__":
    main()
