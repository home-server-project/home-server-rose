# Third-party notices

Home Server Rose is licensed under Apache-2.0. Software installed into the image retains its own
upstream license.

## Universal Blue uCore

The Realtek USB Ethernet udev rule in
`system_files/etc/udev/rules.d/50-usb-realtek-net.rules` is adapted from the Universal Blue uCore
project:

https://github.com/ublue-os/ucore

uCore is distributed under Apache-2.0. The rule has been carried over because it is useful generic
home-server hardware enablement; comments were adjusted for this project.

## Home Server Packages

UPSide and VirtUI Manager are consumed as verified RPM artifacts from:

https://github.com/home-server-project/packages

That repository owns their upstream source tracking, package builds, validation, licenses, and
published package artifacts. Home Server Rose resolves the stable package artifacts to exact digests
for each image build. VirtUI Manager is included only in Home Server Rose HCI.

Upstream projects:

- UPSide: https://github.com/deviationist/cockpit-upside
- VirtUI Manager: https://github.com/aginies/virtui-manager

## uBlue Brew and Homebrew

Home Server Rose consumes the uBlue Brew bootc integration from:

https://github.com/ublue-os/brew

Each image build resolves the current uBlue Brew image to an exact digest and verifies it with
uBlue's signing key before composition. The integration supplies the Homebrew bootstrap payload,
systemd units, and shell integration for image-based systems.

Homebrew itself is maintained upstream at:

https://github.com/Homebrew/brew

## mergerfs

https://github.com/trapexit/mergerfs

The image follows the latest stable upstream EL10 RPM by default and verifies the upstream-published
SHA-256 digest. A version pin is used only as a temporary regression workaround.

## Online installer

The ISO workflow and installer adapt the [JustVoxel installer](https://github.com/home-server-project/justvoxel/tree/b9b6eda63c0afe979cbb763b0652d51d995ac101/installer)
from Home Server Project. Rose changes the branding, image selection, account setup and tests.
The [Home Server Project logo](https://github.com/home-server-project/.github/blob/main/logo/main-logo-dark.png)
is included as `installer/logo.png`.

The installer builds a modified [Anaconda WebUI](https://github.com/rhinstaller/anaconda-webui/tree/a8745f07a18f303375351f3ba577d73108f5163d)
with [Cockpit helpers](https://github.com/cockpit-project/cockpit/tree/92e0108df1034207bcf7852c7747707d7da044ac/pkg/lib).
The WebUI modifications and network page retain LGPL-2.1-or-later licensing.
See the [installer sources and build instructions](installer/README.md#build-and-test).
