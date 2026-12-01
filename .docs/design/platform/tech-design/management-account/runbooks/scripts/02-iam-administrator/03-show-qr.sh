#!/usr/bin/env bash
# management-account/runbooks/02-iam-administrator.md — step 3.
# Reads the authenticator seed on stdin, writes a QR code, and opens it.
# Example: pbpaste | bash 03-show-qr.sh

set -euo pipefail

seed="$(tr -d '[:space:]' | sed 's/.*[Ss]eed://')"
if [[ ! "$seed" =~ ^[A-Z2-7]+$ ]]; then
  printf 'Paste only the authenticator seed, or the whole "Authenticator seed:" line.\n' >&2
  exit 1
fi

account_id="$(aws sts get-caller-identity --query Account --output text)"
png_path="${TMPDIR:-/tmp}/setup-admin-mfa.png"
uri="otpauth://totp/AWS:setup-admin@${account_id}?secret=${seed}&issuer=AWS&algorithm=SHA1&digits=6&period=30"

swift - "$uri" "$png_path" <<'SWIFT'
import CoreImage
import AppKit
import Foundation

let uri = CommandLine.arguments[1]
let pngPath = CommandLine.arguments[2]
guard let filter = CIFilter(name: "CIQRCodeGenerator") else {
    fputs("QR generator is unavailable\n", stderr)
    exit(1)
}
filter.setValue(Data(uri.utf8), forKey: "inputMessage")
filter.setValue("M", forKey: "inputCorrectionLevel")
guard let image = filter.outputImage else { exit(1) }
let scaled = image.transformed(by: CGAffineTransform(scaleX: 12, y: 12))
let context = CIContext()
guard let cg = context.createCGImage(scaled, from: scaled.extent) else { exit(1) }
let rep = NSBitmapImageRep(cgImage: cg)
guard let png = rep.representation(using: .png, properties: [:]) else { exit(1) }
try png.write(to: URL(fileURLWithPath: pngPath))
SWIFT

if [[ "$(uname -s)" == "Darwin" ]]; then
  open "$png_path"
fi

printf 'Scan the QR code at %s, then delete that file.\n' "$png_path"
